"""Validate a Git candidate and prepare an explicitly reviewed Work import."""
import argparse
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

from archive_ops import ROOT, fingerprint, read_json, utc_now, write_json
from exchange_data import (SAFE_LOGIN, check_stage, checksums, git, load_exchange, merge_database,
                           read_database, require, stage_output)

SHA = r"[a-f0-9]{40}"
DIGEST = r"[a-f0-9]{64}"
CANDIDATE = r"candidates/work/[a-z0-9][a-z0-9-]{0,79}\.json"
MAX_BYTES = 2_000_000


def git_blob(root, revision, path):
    return subprocess.check_output(["git", "show", f"{revision}:{path}"], cwd=root, stderr=subprocess.PIPE)


def read_candidate(root, base, candidate):
    require(re.fullmatch(SHA, candidate) is not None, "candidate must be a full Git SHA")
    git(root, "merge-base", "--is-ancestor", base, candidate)
    changes = git(root, "diff", "--name-status", "--no-renames", base, candidate).splitlines()
    require(len(changes) == 1 and re.fullmatch(rf"A\t{CANDIDATE}", changes[0]),
            "candidate must add exactly one V2 JSON file under candidates/work")
    path = changes[0].split("\t", 1)[1]
    object_info = git(root, "ls-tree", "-l", candidate, "--", path).split()
    require(object_info[:2] == ["100644", "blob"] and int(object_info[3]) <= MAX_BYTES,
            "candidate must be a regular JSON file of at most 2 MB")
    with TemporaryDirectory() as tmp:
        packet = Path(tmp) / "packet.json"
        packet.write_bytes(git_blob(root, candidate, path))
        return path, load_exchange(packet)


def change_summary(before, after):
    old_ships = {ship["id"]: ship["fields"] for ship in before["profiles.json"]["ships"]}
    fields = [{"hull": ship["id"], "fields": sorted(
        key for key, value in ship["fields"].items() if old_ships.get(ship["id"], {}).get(key) != value)}
        for ship in after["profiles.json"]["ships"]]
    history = {r["id"]: r for r in before["public-history.json"]["records"]}
    new_history = [r for r in after["public-history.json"]["records"] if r["id"] not in history]
    enriched = [r for r in after["public-history.json"]["records"] if r["id"] in history and r != history[r["id"]]]
    return {
        "profiles": [item for item in fields if item["fields"]],
        "newHistory": [{"id": r["id"], "hull": r["hull"], "source": r["originalUrl"]} for r in new_history],
        "enrichedHistory": [{"id": r["id"], "hull": r["hull"], "source": r["originalUrl"]} for r in enriched],
        "datedRosterChanged": before["profiles.json"]["verifiedRoster"] != after["profiles.json"]["verifiedRoster"],
        "previousMapHulls": before["archive-status.json"].get("latestWorkBatch", {}).get("hulls"),
        "mapHulls": after["archive-status.json"].get("latestWorkBatch", {}).get("hulls"),
    }


def plan(root, candidate, at, reviewer):
    base = git(root, "rev-parse", "HEAD").strip()
    path, packet = read_candidate(root, base, candidate)
    digest = fingerprint(packet)
    before = read_database(root)
    after = merge_database(before, packet, at.date(), reviewer, root)
    report = {
        "status": "ready" if before != after else "no-change",
        "baseSha": base, "candidateSha": candidate, "path": path, "digest": digest,
        **change_summary(before, after),
    }
    return report, before, after, packet


def prepare(root, candidate, approved_base, digest, reviewer, at, output):
    require(re.fullmatch(SHA, approved_base) is not None, "approval requires the reviewed base SHA")
    require(git(root, "rev-parse", "HEAD").strip() == approved_base,
            "base changed since review; regenerate the report")
    require(re.fullmatch(DIGEST, digest) is not None, "approval requires the reviewed 64-character digest")
    require(re.fullmatch(SAFE_LOGIN, reviewer) is not None, "approval requires a GitHub reviewer login")
    base = checksums(root)
    report, before, after, packet = plan(root, candidate, at, reviewer)
    require(report["digest"] == digest, "approved digest differs from the candidate")
    require(base == checksums(root), "database changed during approval")
    if report["status"] == "ready":
        stage = output / "reviewed"
        # Keep every release artifact private until the complete stage and audit are ready.
        require(not stage.exists(), "reviewed output already exists")
        with TemporaryDirectory(dir=output) as temp:
            staged = Path(temp) / "snapshot"
            stage_output(staged, before, after, base, digest, reviewer, at, "import")
            check_stage(root, staged)
            audit = {**report, "reviewer": reviewer, "reviewedAt": at.isoformat(),
                     "manifest": read_json(staged / "manifest.json"), "packet": packet}
            write_json(staged / "audit" / f"{digest}.json", audit)
            staged.rename(stage)
    return report


def summary(report, approved=False):
    if report["status"] == "rejected":
        return "## Work 候选校验失败\n\n请查看此次运行的校验错误。数据库未变更。\n"
    changed_fields = sum(len(item["fields"]) for item in report["profiles"])
    result = "重复资料或无实质变化"
    if report["status"] == "ready":
        result = "已批准并生成数据库快照" if approved else "有实质变化，等待审核"
    hulls = report["mapHulls"]
    scope = '、'.join(hulls) if hulls else ('无' if hulls == [] else '暂无获批批次')
    return (
        f"## Work 数据校验\n\n{result}\n\n- 档案字段：{changed_fields}\n"
        f"- 新增历史记录：{len(report['newHistory'])}\n- 补充历史记录：{len(report['enrichedHistory'])}\n"
        f"- 有日期名录：{'有变化' if report['datedRosterChanged'] else '无变化'}\n"
        f"- Work 地图范围：{scope}{'（有变化）' if hulls != report['previousMapHulls'] else '（无变化）'}\n"
        f"- base_sha：`{report['baseSha']}`\n- candidate_sha：`{report['candidateSha']}`\n"
        f"- packet_digest：`{report['digest']}`\n"
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["validate", "approve"])
    parser.add_argument("candidate_sha")
    parser.add_argument("--base-sha", default="")
    parser.add_argument("--digest", default="")
    parser.add_argument("--reviewer", default="")
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    require(not args.output.resolve().is_relative_to((ROOT / "data").resolve()), "output must be outside live data")
    args.output.mkdir(parents=True, exist_ok=True)
    at = utc_now()
    try:
        if args.command == "approve":
            report = prepare(ROOT, args.candidate_sha, args.base_sha, args.digest, args.reviewer, at, args.output)
        else:
            report, _, _, packet = plan(ROOT, args.candidate_sha, at, "validation-only")
            write_json(args.output / "candidate.json", packet)
    except (ValueError, TypeError, KeyError, IndexError, OSError, subprocess.CalledProcessError) as error:
        report = {"status": "rejected", "error": str(error)}
    write_json(args.output / "report.json", report)
    (args.output / "summary.md").write_text(summary(report, args.command == "approve"), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False))
    return 2 if report["status"] == "rejected" else 0


if __name__ == "__main__":
    raise SystemExit(main())
