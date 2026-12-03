"""Validate and stage an owner-reviewed USNI weekly summary."""
import argparse
from datetime import timedelta
import json
from pathlib import Path
import re
import subprocess

from archive_ops import ROOT, day, fingerprint, read_json, utc_now, write_json
from exchange_data import git, require, unique_json_keys

ACTIVE = "data/weekly-summary.json"
FLEET = "data/base-fleet.json"
MAP_REGIONS = "data/map-regions.json"
SHA = r"[a-f0-9]{40}"
CANDIDATE = r"candidates/weekly/(\d{4}-\d{2}-\d{2})\.json"
USNI = r"https://news\.usni\.org/(\d{4})/(\d{2})/(\d{2})/usni-news-fleet-and-marine-tracker-[a-z0-9-]+/?"


def validate(data, today, hulls, regions, *, allow_empty=False):
    require(isinstance(data, dict) and set(data) == {"schemaVersion", "issue"} and
            type(data["schemaVersion"]) is int and data["schemaVersion"] == 1, "expected weekly summary schemaVersion 1")
    issue = data["issue"]
    if issue is None and allow_empty:
        return
    require(isinstance(issue, dict) and set(issue) == {"reportUrl", "reportDate", "updatedOn", "summary", "regions"},
            "invalid weekly issue fields")
    published, updated = day(issue["reportDate"]), day(issue["updatedOn"])
    require(published <= updated <= today, "expected reportDate <= updatedOn <= today")
    url = re.fullmatch(USNI, issue["reportUrl"]) if isinstance(issue["reportUrl"], str) else None
    require(url is not None and "-".join(url.groups()) == issue["reportDate"],
            "expected the official USNI Tracker URL with the same publication date")
    summary = issue["summary"]
    require(isinstance(summary, dict) and set(summary) == {"zh", "en"} and
            all(isinstance(value, str) and 0 < len(value.strip()) <= 1800 for value in summary.values()),
            "summary requires Chinese and English plain text, at most 1800 characters each")
    entries = issue["regions"]
    require(isinstance(entries, list), "regions must be an array")
    require(not entries or published <= today - timedelta(days=90), "location data requires a 90-day publication delay")
    seen = set()
    for entry in entries:
        require(isinstance(entry, dict) and set(entry) == {"hull", "regionId", "eventDate"},
                "region must contain only hull, regionId and eventDate")
        hull, region = entry["hull"], entry["regionId"]
        require(isinstance(hull, str) and hull in hulls and hull not in seen,
                "unknown or duplicate hull in regions")
        require(isinstance(region, str) and region in regions, "unsupported broad region")
        require(day(entry["eventDate"]) <= published, "map evidence date cannot follow the report")
        seen.add(hull)


def validate_at_root(data, root, today, *, allow_empty=False):
    hulls = {ship["hull"] for ship in read_json(root / FLEET)["ships"]}
    validate(data, today, hulls, read_json(root / MAP_REGIONS), allow_empty=allow_empty)


def read_candidate(root, ref, base):
    require(re.fullmatch(SHA, ref) is not None, "provide the full candidate SHA")
    git(root, "merge-base", "--is-ancestor", base, ref)
    changes = git(root, "diff", "--name-status", "--no-renames", base, ref).splitlines()
    match = re.fullmatch(rf"A\t({CANDIDATE})", changes[0]) if len(changes) == 1 else None
    require(match is not None, "candidate must add exactly one JSON file under candidates/weekly")
    path, named_date = match.groups()
    info = git(root, "ls-tree", "-l", ref, "--", path).split()
    require(info[:2] == ["100644", "blob"] and int(info[3]) <= 24_000, "candidate must be a regular file of at most 24 KB")
    return json.loads(git(root, "show", f"{ref}:{path}"), object_pairs_hook=unique_json_keys), named_date


def plan(root, ref, today):
    base = git(root, "rev-parse", "HEAD").strip()
    proposed, named_date = read_candidate(root, ref, base)
    validate_at_root(proposed, root, today)
    issue = proposed["issue"]
    require(issue["reportDate"] == named_date, "candidate filename must match reportDate")
    current = read_json(root / ACTIVE)
    active = current["issue"]
    if active:
        require(issue["reportDate"] >= active["reportDate"], "an older issue requires explicit rollback")
        if active["reportDate"] == issue["reportDate"]:
            require(issue["reportUrl"] == active["reportUrl"] and issue["updatedOn"] >= active["updatedOn"],
                    "a revision must keep the issue URL and cannot move the research date backward")
    return proposed, {
        "status": "no-change" if proposed == current else "ready",
        "baseSha": base, "candidateSha": ref, "digest": fingerprint(proposed),
        "reportDate": issue["reportDate"], "updatedOn": issue["updatedOn"], "reportUrl": issue["reportUrl"],
        "regions": len(issue["regions"]),
    }


def rollback(root, ref, today):
    require(re.fullmatch(SHA, ref) is not None, "provide the full rollback SHA")
    git(root, "merge-base", "--is-ancestor", ref, "HEAD")
    proposed = json.loads(git(root, "show", f"{ref}:{ACTIVE}"))
    validate_at_root(proposed, root, today, allow_empty=True)
    return proposed


def render_report(report):
    return "\n".join([
        "## USNI 周报候选",
        "",
        "候选可供人工复核。" if report["status"] == "ready" else "与已发布内容一致。",
        f"- 刊期：{report['reportDate']}",
        f"- 研究更新：{report['updatedOn']}",
        f"- [USNI 原始报告]({report['reportUrl']})",
        f"- 地图标注：{report['regions']}",
        f"- base_sha：`{report['baseSha']}`",
        f"- candidate_sha：`{report['candidateSha']}`",
        f"- digest：`{report['digest']}`",
        "",
    ])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["check", "validate", "approve", "rollback"])
    parser.add_argument("ref", nargs="?")
    parser.add_argument("--base", default="")
    parser.add_argument("--digest", default="")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    today = utc_now().date()
    try:
        current = read_json(ROOT / ACTIVE)
        validate_at_root(current, ROOT, today, allow_empty=True)
        if args.mode == "check":
            print("Active weekly summary validated.")
            return
        require(args.ref is not None and args.output is not None and
                not args.output.resolve().is_relative_to(ROOT.resolve()), "provide a ref and a staging directory outside the checkout")
        if args.mode == "validate":
            proposed, report = plan(ROOT, args.ref, today)
            write_json(args.output / "report.json", report)
            print(render_report(report))
            return

        require(git(ROOT, "rev-parse", "HEAD").strip() == args.base, "base changed since review")
        if args.mode == "approve":
            proposed, report = plan(ROOT, args.ref, today)
            require(report["digest"] == args.digest, "approved digest differs from the candidate")
        else:
            proposed = rollback(ROOT, args.ref, today)
        if proposed != current:
            write_json(args.output / "weekly-summary.json", proposed)
            issue = proposed["issue"]
            print(f"已暂存刊期 {issue['reportDate']}。" if issue else "已暂存无刊期的初始版本。")
        else:
            print("数据无变化。")
    except (TypeError, ValueError, OSError, subprocess.CalledProcessError) as error:
        parser.exit(2, f"Weekly update rejected: {error}\n")


if __name__ == "__main__":
    main()
