"""Fetch historical source metadata, prepare review packets, and stage approved data."""
import argparse
from datetime import date, datetime, timedelta, timezone
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from urllib.error import HTTPError
from urllib.parse import urlsplit, urlunsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from html import unescape
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
LIMIT = 3_500_000
PROVIDERS = {
    "dvids": ("www.dvidshub.net", r"/(?:news|video)/\d+/[a-z0-9-]+", "https://www.dvidshub.net/rss/news"),
    "usni": ("news.usni.org", r"/\d{4}/\d{2}/\d{2}/[a-z0-9-]+", "https://news.usni.org/feed"),
}
REGIONS = {
    "western-pacific": {"zh": "西太平洋", "en": "Western Pacific"},
    "central-pacific": {"zh": "中太平洋", "en": "Central Pacific"},
    "eastern-pacific": {"zh": "东太平洋", "en": "Eastern Pacific"},
    "western-atlantic": {"zh": "北大西洋西部", "en": "Western North Atlantic"},
    "mediterranean": {"zh": "地中海", "en": "Mediterranean Sea"},
    "indian-ocean": {"zh": "印度洋", "en": "Indian Ocean"},
}
RECORD_KEYS = {"id", "hull", "title", "region", "eventDate", "eventEndDate", "reportDate",
               "sourceId", "originalUrl", "verification", "activityType", "mapRegionId", "administrativeAffiliation"}

ACTIVITY_TYPES = {"deployment", "maintenance", "overhaul", "exercise", "ceremony", "portVisit", "transition"}


def read_json(path):
    with path.open(encoding="utf-8") as stream:
        return json.load(stream)


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temp.replace(path)


def utc_now():
    return datetime.now(timezone.utc)


def utc_text(at):
    return at.isoformat(timespec="seconds").replace("+00:00", "Z")


def day(value):
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        raise ValueError("expected ISO date YYYY-MM-DD")
    return date.fromisoformat(value)


def eligible(record, cutoff):
    start = day(record["eventDate"])
    end = day(record.get("eventEndDate", record["eventDate"]))
    report = day(record["reportDate"])
    return start <= end <= report <= cutoff


def canonical_url(value):
    url = urlsplit(value)
    if (url.scheme != "https" or not url.hostname or url.username or url.password
            or url.port is not None or url.netloc != url.hostname):
        raise ValueError("expected an HTTPS source URL without credentials or a custom port")
    return urlunsplit(("https", url.hostname, url.path.rstrip("/") or "/", "", ""))


def provider_url(source, value):
    hostname, path_rule, _ = PROVIDERS[source]
    url = canonical_url(value)
    parts = urlsplit(url)
    if parts.hostname != hostname or not re.fullmatch(path_rule, parts.path):
        raise ValueError("article URL does not match the selected provider")
    return url


class SameHostRedirect(HTTPRedirectHandler):
    def redirect_request(self, request, response, code, message, headers, redirect):
        target = urlsplit(redirect)
        if (target.scheme != "https" or target.netloc != urlsplit(request.full_url).netloc):
            raise ValueError("redirect left the approved HTTPS host")
        return super().redirect_request(request, response, code, message, headers, redirect)


def fetch(url):
    request = Request(url, headers={"User-Agent": "CarrierArchiveReview/1.0 (research reference checks)"})
    with build_opener(SameHostRedirect()).open(request, timeout=14) as response:
        payload = response.read(LIMIT + 1)
    if len(payload) > LIMIT:
        raise ValueError("response exceeds the archive size limit")
    return payload


def article_metadata(source, payload):
    html = payload.decode("utf-8", errors="replace")
    meta = re.search(r'<meta\b[^>]*\bproperty=["\']og:title["\'][^>]*\bcontent=["\']([^"\']+)', html, re.I)
    title = unescape(meta[1].strip()) if meta else ""
    if source == "dvids":
        published = re.search(r'Date Posted:\s*</td>\s*<td[^>]*>\s*(\d{2}\.\d{2}\.\d{4})', html)
        reported = datetime.strptime(published[1], "%m.%d.%Y").date().isoformat() if published else None
    else:
        published = re.search(r'<meta\b[^>]*(?:property|name)=["\']article:published_time["\'][^>]*\bcontent=["\'](\d{4}-\d{2}-\d{2})', html, re.I)
        reported = published[1] if published else None
    if not reported or not title or len(title) > 400:
        raise ValueError("could not verify the article title and published date")
    return {"titleEn": title, "reportDate": reported}


def normalize_candidate(entry, metadata, cutoff):
    source = entry["sourceId"]
    url = provider_url(source, entry["originalUrl"])
    region = REGIONS[entry["regionId"]]
    hull = entry.get("hull")
    title = entry["titleZh"].strip()
    if (hull and not re.fullmatch(r"CVN-\d{2}", hull)) or not 1 <= len(title) <= 150:
        raise ValueError("invalid hull number or Chinese title")
    key = sha256(url.encode()).hexdigest()[:16]
    record = {
        "id": f"archive-{key}", "hull": hull, "sourceId": source, "originalUrl": url,
        "title": {"zh": title, "en": metadata["titleEn"]}, "region": region,
        "eventDate": entry["eventDate"], "reportDate": metadata["reportDate"],
        "verification": {"state": "pending", "verifiedAt": None},
    }
    if "eventEndDate" in entry:
        record["eventEndDate"] = entry["eventEndDate"]
    if not eligible(record, cutoff):
        raise ValueError("record does not meet the historical date and delay rules")
    return record


def fingerprint(record):
    normalized = json.dumps(record, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return sha256(normalized.encode()).hexdigest()


def rss_item_count(payload):
    root = ElementTree.fromstring(payload)
    if root.tag != "rss" or root.find("channel") is None:
        raise ValueError("unexpected RSS response")
    return len(root.findall("./channel/item"))


def source_error(error):
    if isinstance(error, HTTPError):
        return f"HTTP {error.code}"
    if isinstance(error, ValueError):
        return str(error)
    return type(error).__name__


def collect(queue, official, cutoff, get=None):
    get = fetch if get is None else get
    existing = {canonical_url(record["originalUrl"]) for record in official["records"]}
    blocked = set()
    candidates, events = [], []
    for source, (_, _, feed) in PROVIDERS.items():
        try:
            events.append({"source": source, "action": "RSS", "result": "ok",
                           "itemCount": rss_item_count(get(feed))})
        except (OSError, ValueError, ElementTree.ParseError) as error:
            blocked.add(source)
            events.append({"source": source, "action": "RSS", "result": "error", "detail": source_error(error)})

    for entry in queue["records"]:
        source = entry["sourceId"]
        if source in blocked:
            continue
        try:
            url = provider_url(source, entry["originalUrl"])
            if day(entry.get("eventEndDate", entry["eventDate"])) > cutoff:
                events.append({"source": source, "action": "article", "result": "deferred"})
                continue
            if url in existing:
                events.append({"source": source, "action": "article", "result": "duplicate"})
                continue
            metadata = article_metadata(source, get(url))
            if day(metadata["reportDate"]) > cutoff:
                events.append({"source": source, "action": "article", "result": "deferred"})
                continue
            candidate = normalize_candidate(entry, metadata, cutoff)
        except (OSError, ValueError, KeyError) as error:
            blocked.add(source)
            events.append({"source": source, "action": "article", "result": "error", "detail": source_error(error)})
            continue
        existing.add(url)
        candidates.append({"digest": fingerprint(candidate), "record": candidate})
        events.append({"source": source, "action": "article", "result": "pending-review"})
    return candidates, events


def validate_database(database, now, source_ids, map_regions=None):
    if database["schemaVersion"] != 1 or database["minimumDelayDays"] < 90:
        raise ValueError("unsupported schema or insufficient publication delay")
    cutoff = now - timedelta(days=database["minimumDelayDays"])
    ids, urls = set(), set()
    if map_regions is None:
        map_regions = read_json(ROOT / "data" / "history-regions.json")
    for record in database["records"]:
        if set(record) - RECORD_KEYS or record["sourceId"] not in source_ids:
            raise ValueError("unexpected history fields or unknown source")
        if ("activityType" in record and record["activityType"] not in ACTIVITY_TYPES
                or "mapRegionId" in record and record["mapRegionId"] not in map_regions):
            raise ValueError("unexpected historical activity type or map region")
        if any(not isinstance(record[key].get(lang), str) or not record[key][lang].strip()
               for key in ("title", "region") for lang in ("zh", "en")):
            raise ValueError("historical records require bilingual titles and broad regions")
        affiliation = record.get("administrativeAffiliation")
        if affiliation is not None:
            if set(affiliation) != {"zh", "en", "sourceUrl"} or any(
                    not isinstance(affiliation[lang], str) or not affiliation[lang].strip() for lang in ("zh", "en")):
                raise ValueError("administrative affiliation requires bilingual text and a source")
            canonical_url(affiliation["sourceUrl"])
        url = canonical_url(record["originalUrl"])
        if record["id"] in ids or url in urls:
            raise ValueError("duplicate public record id or URL")
        ids.add(record["id"])
        urls.add(url)
        proof = record["verification"]
        if (proof["state"] != "verified" or not eligible(record, cutoff)
                or not day(record["reportDate"]) <= day(proof["verifiedAt"]) <= now):
            raise ValueError("public history must be approved and meet the delay")
        if record["id"].startswith("archive-"):
            if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9-]{0,38}(?:\[bot\])?", proof.get("reviewer", "")):
                raise ValueError("cloud archive entry requires an explicit reviewer")
            pending = {**record, "verification": {"state": "pending", "verifiedAt": None}}
            if proof.get("reviewDigest") != fingerprint(pending):
                raise ValueError("cloud archive entry changed after review")
    return database


def approve(database, candidates, digest, reviewer, now, source_ids):
    if not re.fullmatch(r"[0-9a-f]{64}", digest):
        raise ValueError("enter the full candidate digest")
    if not reviewer:
        raise ValueError("approval requires an identified reviewer")
    match = next((entry for entry in candidates if entry["digest"] == digest), None)
    if match is None or fingerprint(match["record"]) != digest:
        raise ValueError("candidate digest is no longer available; review a new candidate packet")
    record = {**match["record"], "verification": {
        "state": "verified", "verifiedAt": now.isoformat(),
        "reviewer": reviewer, "reviewDigest": digest,
    }}
    return validate_database({**database, "records": [*database["records"], record]}, now, source_ids)


def review_request(packet):
    if not isinstance(packet, dict) or packet.get("schemaVersion") != 1:
        raise ValueError("unsupported review request")
    intent = packet.get("intent")
    if intent not in ("approve", "rollback"):
        raise ValueError("review request has an unsupported action")
    key, length = ("digest", 64) if intent == "approve" else ("ref", 40)
    value = packet.get(key)
    if (set(packet) != {"schemaVersion", "intent", key} or not isinstance(value, str)
            or not re.fullmatch(rf"[0-9a-f]{{{length}}}", value)):
        raise ValueError("review request identifier is invalid")
    return intent, value


def previously_approved(database, digest):
    return any(record["verification"].get("reviewDigest") == digest for record in database["records"])


def rollback_version(database, ref, now, source_ids, root=ROOT):
    if not re.fullmatch(r"[0-9a-f]{40}", ref):
        raise ValueError("rollback requires a full 40-character Git commit SHA")
    subprocess.run(["git", "merge-base", "--is-ancestor", ref, "HEAD"], cwd=root, check=True, capture_output=True)
    content = subprocess.check_output(["git", "show", f"{ref}:data/public-history.json"], cwd=root)
    previous = json.loads(content)
    return validate_database({**database, "records": previous["records"]}, now, source_ids)


def cloud_run(at, mode):
    server = os.getenv("GITHUB_SERVER_URL")
    repository = os.getenv("GITHUB_REPOSITORY")
    run_id = os.getenv("GITHUB_RUN_ID")
    if server != "https://github.com" or not repository or not run_id or not run_id.isdecimal():
        return None
    return {"finishedAt": utc_text(at),
            "mode": mode, "url": f"{server}/{repository}/actions/runs/{run_id}"}


def stage(output, timestamp, mode, previous_state, history=None, reference=None):
    state = dict(previous_state)
    run = cloud_run(timestamp, mode)
    if run:
        state["lastSuccessfulRun"] = run
    if history is not None:
        state["databaseUpdatedAt"] = utc_text(timestamp)
        log = read_json(DATA / "updates.json")
        zh, en = (
            ("已审核导入一条历史公开记录。", "One historical public record was approved for import.")
            if mode == "approve" else
            ("从指定 Git 版本恢复历史资料。", "Historical records restored from the selected Git version.")
        )
        entry = {"id": f"archive-{mode}-{reference[:16]}-{timestamp.date()}",
                 "date": timestamp.date().isoformat(), "type": "data", "state": "completed", "sourceIds": [],
                 "summary": {"zh": f"{zh} {reference}", "en": f"{en} {reference}"}}
        log["entries"] = [entry, *(item for item in log["entries"] if item["id"] != entry["id"])]
        # Publish the directory only after all three files are ready.
        output.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=output) as temporary:
            staged = Path(temporary) / "reviewed"
            write_json(staged / "data/public-history.json", history)
            write_json(staged / "data/updates.json", log)
            write_json(staged / "data/archive-status.json", state)
            staged.rename(output / "reviewed")
    elif run:
        write_json(output / "status/data/archive-status.json", state)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["collect", "approve", "rollback", "request", "validate"])
    parser.add_argument("--output", type=Path)
    parser.add_argument("--digest", default="")
    parser.add_argument("--reviewer", default="")
    parser.add_argument("--ref", default="")
    parser.add_argument("--review-file", type=Path)
    args = parser.parse_args()
    now = utc_now()
    database = read_json(DATA / "public-history.json")
    source_ids = {source["id"] for source in read_json(DATA / "sources.json")["sources"]}
    validate_database(database, now.date(), source_ids)
    if args.mode == "validate":
        print(f"Validated {len(database['records'])} public records.")
        return 0
    if args.output is None or args.output.resolve().is_relative_to(ROOT):
        parser.error("--output must be outside the checkout")
    previous_state = read_json(DATA / "archive-status.json")
    output = args.output
    summary = {
        "mode": args.mode, "candidateCount": 0, "events": [], "result": "failed",
        "baseCommit": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip(),
        "baseHistoryDigest": fingerprint(database),
    }
    try:
        mode = args.mode
        reference = args.digest if mode == "approve" else args.ref
        if mode == "request":
            if args.review_file is None or args.review_file.stat().st_size > 4096:
                raise ValueError("review request file is missing or oversized")
            mode, reference = review_request(read_json(args.review_file))
            summary["mode"] = mode
        if mode == "rollback":
            restored = rollback_version(database, reference, now.date(), source_ids)
            stage(output, utc_now(), mode, previous_state, restored, reference)
        elif mode == "approve" and previously_approved(database, reference):
            summary["events"] = [{"action": "approve", "result": "already-imported"}]
            stage(output, utc_now(), mode, previous_state)
        else:
            cutoff = now.date() - timedelta(days=database["minimumDelayDays"])
            candidates, events = collect(read_json(ROOT / "archive/queue.json"), database, cutoff)
            summary.update(candidateCount=len(candidates), events=events)
            if any(event["result"] == "error" for event in events):
                raise ValueError("source check failed; the existing database and success timestamp were retained")
            if mode == "approve":
                approved = approve(database, candidates, reference, args.reviewer, now.date(), source_ids)
                stage(output, utc_now(), mode, previous_state, approved, reference)
            else:
                write_json(output / "candidates.json", {"schemaVersion": 1, "candidates": candidates})
                stage(output, utc_now(), mode, previous_state)
        summary["result"] = "success"
    except (KeyError, OSError, TypeError, ValueError, subprocess.CalledProcessError) as error:
        summary["error"] = source_error(error)
    write_json(output / "run.json", summary)
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0 if summary["result"] == "success" else 1


if __name__ == "__main__":
    raise SystemExit(main())
