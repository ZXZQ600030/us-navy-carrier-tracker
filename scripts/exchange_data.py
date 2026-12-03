"""Validate a Work exchange package or stage an administrator-reviewed database snapshot."""
import argparse
from copy import deepcopy
from datetime import date, datetime
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from zipfile import BadZipFile
from urllib.parse import urlsplit

from archive_ops import (ACTIVITY_TYPES, ROOT, canonical_url, day, fingerprint, read_json,
                         utc_now, utc_text, validate_database, write_json)

FILES = ("profiles.json", "public-history.json", "updates.json", "archive-status.json")
SHEETS = {"profileUpdates": "舰艇档案", "historyRecords": "历史记录", "rosterUpdates": "名录"}
FIELDS = {"hull", "nameZh", "nameEn", "class", "commissioned", "homePort", "serviceStatus"}
BILINGUAL_FIELDS = {"homePort", "serviceStatus"}
SAFE_LOGIN = r"[A-Za-z0-9][A-Za-z0-9-]{0,38}"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def text(value):
    require(isinstance(value, str) and 0 < len(value.strip()) <= 2048, "required non-empty text (max 2048 characters)")
    return value.strip()


def hull(value):
    require(re.fullmatch(r"CVN-[1-9][0-9]{1,2}", text(value)) is not None, "expected CVN hull identifier")
    return value


def https(value):
    value = text(value)
    require(not any(char.isspace() for char in value), "source URL contains whitespace")
    canonical_url(value)
    return value


def bilingual(zh, en):
    return {"zh": text(zh), "en": text(en)}


def parse_excel(path, schema):
    try:
        from openpyxl import load_workbook
    except ImportError as error:
        raise ValueError("Excel input requires openpyxl 3.1.5. JSON input uses the Python standard library.") from error
    workbook = load_workbook(path, read_only=True, data_only=False, keep_links=False)
    try:
        require(set(workbook.sheetnames) == {*SHEETS.values(), "版本", "填写说明"}, "unexpected Excel sheets")
        version = list(workbook["版本"].values)
        require(version in [[("schemaVersion",), (2,)], [("schemaVersion",), ("2",)]], "expected Excel schemaVersion 2")
        packet = {"schemaVersion": 2}
        for section, sheet in SHEETS.items():
            rows = iter(workbook[sheet].iter_rows())
            headings = tuple(cell.value for cell in next(rows, ()))
            require(headings == tuple(schema[section][0]), f"{sheet} columns do not match the template")
            packet[section] = []
            for cells in rows:
                require(all(cell.data_type not in ("f", "e") for cell in cells), f"{sheet} must contain values, not formulas or errors")
                values = [cell.value for cell in cells]
                for index, value in enumerate(values):
                    if isinstance(value, datetime):
                        require(value.time() == datetime.min.time(), f"{sheet} date cells cannot contain a time")
                        values[index] = value.date().isoformat()
                    elif isinstance(value, date):
                        values[index] = value.isoformat()
                packet[section].append(dict(zip(headings, values)))
        return packet
    finally:
        workbook.close()


def unique_json_keys(pairs):
    values = dict(pairs)
    require(len(values) == len(pairs), "duplicate JSON key")
    return values


def load_exchange(path):
    schema = read_json(ROOT / "templates/data-import.json")
    require(path.suffix.lower() in (".json", ".xlsx"), "expected a .json or .xlsx exchange file")
    packet = (parse_excel(path, schema) if path.suffix.lower() == ".xlsx" else
              json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=unique_json_keys))
    require(isinstance(packet, dict) and set(packet) == set(schema) and type(packet["schemaVersion"]) is int
            and packet["schemaVersion"] == 2, "expected the version 2 exchange envelope")
    for section in SHEETS:
        rows = packet[section]
        require(isinstance(rows, list), f"{section} must be an array")
        normalized = []
        for row in rows:
            require(isinstance(row, dict) and set(row) == set(schema[section][0]), f"{section} has invalid columns")
            require(all(value is None or isinstance(value, str) for value in row.values()),
                    f"{section} values must be text or null")
            row = {key: (value.strip() or None) if isinstance(value, str) else value for key, value in row.items()}
            if all(value is None for key, value in row.items() if key != "reviewState") and row["reviewState"] in (None, "pending"):
                continue
            require(row["reviewState"] == "pending", "Work packages must use reviewState=pending")
            normalized.append(row)
        packet[section] = normalized
    require(sum(len(packet[section]) for section in SHEETS) > 0, "exchange package contains no records")
    require(len(packet["rosterUpdates"]) <= 1, "at most one dated roster is allowed")
    return packet


def evidence(row, source_date, now):
    checked = day(row["checkedOn"])
    require(checked <= now and (source_date is None or day(source_date) <= checked), "source/checkedOn dates are out of order")
    return {"checkedOn": checked.isoformat(), "evidenceNote": text(row["evidenceNote"])}


def import_profiles(archive, rows, roster_rows, now, reviewer):
    ships = {ship["id"]: ship for ship in archive["ships"]}
    seen = set()
    for row in rows:
        identity, field = hull(row["hull"]), row["field"]
        require(field in FIELDS and (identity, field) not in seen, "unknown or duplicate profile field")
        seen.add((identity, field))
        if field in BILINGUAL_FIELDS:
            require(row["value"] is None, "bilingual fields use valueZh and valueEn")
            value = bilingual(row["valueZh"], row["valueEn"])
        else:
            require(row["valueZh"] is None and row["valueEn"] is None, "scalar fields use value")
            value = text(row["value"])
        if field == "hull":
            require(value == identity, "hull is the immutable profile key")
        if field == "class":
            require(value in {"nimitz", "ford"}, "unknown class code")
        if field == "commissioned":
            require(day(value) <= now, "commissioning date is in the future")
        source_date, url = row["sourceDate"], https(row["sourceUrl"])
        proof = evidence(row, source_date, now)
        details = ships.setdefault(identity, {"id": identity, "fields": {}})["fields"]
        old = details.get(field, {})
        same = old.get("value") == value
        if old.get("state") == "verified" and old.get("asOf"):
            if field in BILINGUAL_FIELDS and not same:
                require(source_date and source_date > old["asOf"], "changing time-sensitive verified fields requires newer dated evidence")
            if same and source_date and source_date < old["asOf"]:
                source_date = old["asOf"]
        old_urls = old.get("sourceUrls", []) if same and old.get("state") == "verified" else []
        if old_urls and url in old_urls and (source_date is None or source_date == old.get("asOf")):
            continue
        details[field] = {"value": value, "state": "verified", "verifiedAt": now.isoformat(),
                          "attemptedAt": proof["checkedOn"], "sourceUrls": list(dict.fromkeys([url, *old_urls])),
                          "asOf": source_date or (old.get("asOf") if same else None),
                          "evidenceNote": proof["evidenceNote"], "reviewer": reviewer}
    for ship in ships.values():
        details = ship["fields"]
        require(details.get("hull", {}).get("state") == "verified", "a new profile requires sourced hull evidence")
        for field in sorted(FIELDS - details.keys()):
            details[field] = {"value": None, "state": "pending", "verifiedAt": None,
                              "attemptedAt": now.isoformat(), "sourceUrls": [], "asOf": None}
    archive["ships"] = sorted(ships.values(), key=lambda ship: int(ship["id"].split("-")[1]))
    if roster_rows:
        row = roster_rows[0]
        proof = evidence(row, row["asOf"], now)
        day(row["asOf"])
        hulls = [hull(part.strip()) for part in text(row["hulls"]).split(",")]
        require(len(set(hulls)) == len(hulls) and all(item in ships for item in hulls), "roster hulls must be unique and have profiles")
        url = https(row["sourceUrl"])
        description = bilingual(row["sourceDescriptionZh"], row["sourceDescriptionEn"])
        old = archive["verifiedRoster"]
        require(row["asOf"] >= old["asOf"], "dated roster cannot move backward")
        require(row["asOf"] != old["asOf"] or set(hulls) == set(old["hulls"]), "a same-date roster cannot change the hulls")
        if (row["asOf"], set(hulls), url, description) != (old["asOf"], set(old["hulls"]), old["sourceUrl"], old["sourceDescription"]):
            archive["verifiedRoster"] = {"asOf": row["asOf"], "verifiedAt": now.isoformat(), "hulls": hulls,
                                         "sourceUrl": url, "sourceDescription": description,
                                         "evidenceNote": proof["evidenceNote"], "reviewer": reviewer}
    return ships


def import_history(history, rows, ships, sources, regions, now, reviewer):
    urls = {canonical_url(record["originalUrl"]): record for record in history["records"]}
    for row in rows:
        url = https(row["originalUrl"])
        key = canonical_url(url)
        hosts = sources.get(row["sourceId"], set())
        require(urlsplit(key).hostname in hosts, "originalUrl host must match the declared sourceId")
        identity = hull(row["hull"]) if row["hull"] else None
        require(identity is None or identity in ships, "historical hull has no profile")
        proof = evidence(row, row["reportDate"], now)
        optional = {}
        if row["activityType"]:
            require(row["activityType"] in ACTIVITY_TYPES, "unknown activityType")
            optional["activityType"] = row["activityType"]
        if row["mapRegionId"]:
            require(identity and row["mapRegionId"] in regions, "mapped history requires a hull and a catalogue region")
            optional["mapRegionId"] = row["mapRegionId"]
        if any(row[k] is not None for k in ("affiliationZh", "affiliationEn", "affiliationUrl")):
            optional["administrativeAffiliation"] = {
                **bilingual(row["affiliationZh"], row["affiliationEn"]), "sourceUrl": https(row["affiliationUrl"])}
        record = {
            "hull": identity, "title": bilingual(row["titleZh"], row["titleEn"]),
            "region": bilingual(row["regionZh"], row["regionEn"]), "eventDate": row["eventDate"],
            "reportDate": row["reportDate"], "sourceId": row["sourceId"], "originalUrl": url,
        }
        if row["eventEndDate"] is not None:
            record["eventEndDate"] = row["eventEndDate"]
        verification = {"state": "verified", "verifiedAt": now.isoformat(), **proof, "reviewer": reviewer}
        existing = urls.get(key)
        if existing is not None:
            match = all(existing.get(k) == record.get(k) for k in (*record, "eventEndDate") if k != "originalUrl")
            require(match and all(k not in existing or existing[k] == v for k, v in optional.items()),
                    "existing historical URL conflicts with this record")
            additions = {key: value for key, value in optional.items() if key not in existing}
            if additions:
                require(not existing["id"].startswith("archive-"), "a fingerprinted archive record cannot be edited by the Work importer")
                existing.update(additions, verification=verification)
            continue
        record.update(id="work-" + fingerprint(key)[:20], verification=verification, **optional)
        urls[key] = record
        history["records"].append(record)
    validate_database(history, now, sources.keys(), map_regions=regions)


def read_database(root):
    return {name: read_json(root / "data" / name) for name in FILES}


def checksums(root):
    return {name: sha256((root / "data" / name).read_bytes()).hexdigest()
            for name in (*FILES, "sources.json", "history-regions.json")}


def source_catalog(root):
    return {entry["id"]: {urlsplit(url).hostname for url in (entry["url"], *(e["url"] for e in entry["endpoints"]))}
            for entry in read_json(root / "data/sources.json")["sources"]}


def merge_database(original, packet, now, reviewer, root=ROOT):
    digest = fingerprint(packet)
    if (root / "archive" / "work-imports" / f"{digest}.json").is_file():
        return original
    result = deepcopy(original)
    ships = import_profiles(result["profiles.json"], packet["profileUpdates"], packet["rosterUpdates"], now, reviewer)
    import_history(result["public-history.json"], packet["historyRecords"], ships, source_catalog(root),
                   read_json(root / "data/history-regions.json"), now, reviewer)
    hulls = sorted({row["hull"] for section in ("profileUpdates", "historyRecords")
                    for row in packet[section] if row["hull"]})
    status = result["archive-status.json"]
    if original != result or status.get("latestWorkBatch", {}).get("hulls") != hulls:
        status["latestWorkBatch"] = {"digest": digest, "hulls": hulls}
    return result


def git(root, *args):
    return subprocess.check_output(["git", *args], cwd=root, text=True, stderr=subprocess.PIPE)


def rollback(root, ref, original, now):
    require(re.fullmatch(r"[0-9a-f]{40}", ref) is not None, "provide a full ancestral Git SHA")
    git(root, "merge-base", "--is-ancestor", ref, "HEAD")
    result = deepcopy(original)
    for name in ("profiles.json", "public-history.json"):
        result[name] = json.loads(git(root, "show", f"{ref}:data/{name}"))
    previous_status = json.loads(git(root, "show", f"{ref}:data/archive-status.json"))
    status = result["archive-status.json"]
    if "latestWorkBatch" in previous_status:
        status["latestWorkBatch"] = previous_status["latestWorkBatch"]
    else:
        status.pop("latestWorkBatch", None)
    profile = result["profiles.json"]
    require(profile["schemaVersion"] == 1 and set(profile["verifiedRoster"]["hulls"]) <= {
        ship["id"] for ship in profile["ships"] if set(ship["fields"]) == FIELDS}, "rollback target has an incompatible profile schema")
    validate_database(result["public-history.json"], now, source_catalog(root).keys(),
                      map_regions=read_json(root / "data/history-regions.json"))
    return result


def stage_output(output, original, result, base, reference, reviewer, at, mode):
    changed = [name for name in FILES if original[name] != result[name]]
    require(changed, "no changes to stage")
    zh, en = ("导入已审核的研究资料", "Imported reviewed research data") if mode == "import" else (
        "回退舰艇档案与历史资料", "Restored carrier profiles and history")
    entry = {"id": f"work-{mode}-{reference[:16]}-{at.date()}", "date": at.date().isoformat(),
             "type": "data", "state": "completed", "sourceIds": [],
             "summary": bilingual(zh, en)}
    entries = result["updates.json"]["entries"]
    result["updates.json"]["entries"] = [entry, *(row for row in entries if row["id"] != entry["id"])]
    result["archive-status.json"]["databaseUpdatedAt"] = utc_text(at)
    manifest = {"schemaVersion": 2, "action": mode, "reference": reference, "reviewer": reviewer,
                "baseDataSha256": base, "changed": changed}
    require(not output.exists(), "output directory already exists")
    output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output.parent) as temp:
        staged = Path(temp) / "snapshot"
        for name in FILES:
            write_json(staged / "data" / name, result[name])
        manifest["stagedDataSha256"] = {name: sha256((staged / "data" / name).read_bytes()).hexdigest() for name in FILES}
        write_json(staged / "manifest.json", manifest)
        staged.rename(output)


def check_stage(root, stage):
    manifest = read_json(stage / "manifest.json")
    require(manifest["baseDataSha256"] == checksums(root), "database changed since staging; recreate the snapshot")
    expected = {name: sha256((stage / "data" / name).read_bytes()).hexdigest() for name in FILES}
    require(expected == manifest["stagedDataSha256"], "staged files were modified")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["validate", "import", "rollback", "check-stage"])
    parser.add_argument("input", help="exchange file, rollback commit SHA, or staged directory")
    parser.add_argument("--output", type=Path)
    parser.add_argument("--reviewer")
    parser.add_argument("--approve", help="exact SHA-256 printed by validate for the reviewed package")
    args = parser.parse_args()
    try:
        if args.command == "check-stage":
            check_stage(ROOT, Path(args.input))
            print("Stage matches the current database and has intact files.")
            return
        at = utc_now()
        base = checksums(ROOT)
        original = read_database(ROOT)
        reviewer = args.reviewer or ""
        if args.command != "validate":
            require(args.output and re.fullmatch(SAFE_LOGIN, reviewer), "provide --output and a reviewer login without an email address")
            require(not args.output.resolve().is_relative_to((ROOT / "data").resolve()), "stage outside the live data directory")
        if args.command == "rollback":
            result = rollback(ROOT, args.input, original, at.date())
            reference = args.input
            if result == original:
                print("The selected version matches the active database.")
                return
        else:
            packet = load_exchange(Path(args.input))
            reference = fingerprint(packet)
            result = merge_database(original, packet, at.date(), reviewer or "validation-only")
            if args.command == "validate":
                changed = [name for name in FILES if original[name] != result[name]]
                print(f"Valid exchange. Approval SHA-256: {reference}")
                print("Prospective files:", ", ".join(changed) if changed else "no changes")
                return
            require(args.approve == reference, "approval digest must match the reviewed package")
        require(base == checksums(ROOT), "database changed during staging; rerun on the latest version")
        stage_output(args.output, original, result, base, reference, reviewer, at, args.command)
        print(f"Reviewed snapshot staged in {args.output}")
    except (ValueError, TypeError, KeyError, OSError, BadZipFile, subprocess.CalledProcessError) as error:
        parser.exit(2, f"Exchange rejected: {error}\n")


if __name__ == "__main__":
    main()
