from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from shutil import copytree
import importlib.util
import json
import subprocess
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import exchange_data as exchange


NOW = max(date(2026, 12, 2), date.today())
AT = datetime.combine(NOW, datetime.min.time(), timezone.utc)
TEMPLATE = exchange.read_json(exchange.ROOT / "templates/data-import.json")
URL = "https://www.dvidshub.net/news/123456/exchange-regression"


def packet():
    return {"schemaVersion": 2, "profileUpdates": [], "historyRecords": [], "rosterUpdates": []}


def research_row(section, **values):
    return {**TEMPLATE[section][0], **values, "checkedOn": NOW.isoformat(), "evidenceNote": "Regression fixture only."}


def history_row(**extra):
    return research_row("historyRecords", **{
        "hull": "CVN-73", "titleZh": "历史测试", "titleEn": "Historical regression fixture",
        "regionZh": "西太平洋", "regionEn": "Western Pacific", "eventDate": "2020-01-08",
        "eventEndDate": "2020-01-09", "reportDate": "2020-01-10", "sourceId": "dvids", "originalUrl": URL,
        "activityType": "exercise", "mapRegionId": "western-pacific", **extra
    })


class ExchangeTest(unittest.TestCase):
    def setUp(self):
        self.original = exchange.read_database(exchange.ROOT)

    def test_incremental_profiles_and_history_and_duplicate_are_idempotent(self):
        source = packet()
        source["historyRecords"].append(history_row(
            affiliationZh="测试隶属", affiliationEn="Test organization", affiliationUrl=URL))
        source["profileUpdates"].append(research_row(
            "profileUpdates", hull="CVN-73", field="nameZh", value="测试译名", sourceUrl=URL))
        merged = exchange.merge_database(self.original, source, NOW, "review-test")
        self.assertEqual(len(merged["public-history.json"]["records"]), len(self.original["public-history.json"]["records"]) + 1)
        published = merged["public-history.json"]["records"][-1]
        self.assertEqual(published["administrativeAffiliation"]["sourceUrl"], URL)
        self.assertEqual(published["verification"]["reviewer"], "review-test")
        self.assertEqual(merged, exchange.merge_database(merged, source, NOW, "review-test"))
        source["historyRecords"][0]["eventDate"] = "2020-01-01"
        with self.assertRaisesRegex(ValueError, "conflicts"):
            exchange.merge_database(merged, source, NOW, "review-test")

    def test_rejects_late_or_untrusted_history_and_newer_profile_required(self):
        for updates in [
            {"reportDate": (NOW - timedelta(days=5)).isoformat()}, {"originalUrl": "https://www.navy.mil/report"},
            {"mapRegionId": "made-up-region"}, {"eventEndDate": "2019-01-09"},
            {"affiliationZh": "历史测试"}, {"hull": "CVN-999"},
        ]:
            with self.subTest(updates=updates):
                source = {**packet(), "historyRecords": [history_row(**updates)]}
                with self.assertRaises(ValueError):
                    exchange.merge_database(self.original, source, NOW, "review-test")
        source = {**packet(), "profileUpdates": [research_row("profileUpdates", hull="CVN-68",
            field="homePort", valueZh="测试母港", valueEn="Test home port", sourceUrl=URL, sourceDate="2025-01-01")]}
        with self.assertRaisesRegex(ValueError, "newer dated evidence"):
            exchange.merge_database(self.original, source, NOW, "review-test")

    def test_new_hull_and_dated_roster_do_not_assert_current_roster(self):
        source = packet()
        source["profileUpdates"].append(research_row("profileUpdates", hull="CVN-999", field="hull",
                                                     value="CVN-999", sourceUrl=URL, sourceDate="2026-06-01"))
        source["rosterUpdates"].append(research_row("rosterUpdates", asOf=NOW.isoformat(), hulls="CVN-68,CVN-999",
                                                   sourceUrl=URL, sourceDescriptionZh="测试", sourceDescriptionEn="Test"))
        merged = exchange.merge_database(self.original, source, NOW, "review-test")["profiles.json"]
        self.assertEqual(merged["ships"][-1]["fields"]["homePort"]["state"], "pending")
        self.assertEqual(merged["verifiedRoster"]["hulls"], ["CVN-68", "CVN-999"])
        self.assertEqual(merged["currentRoster"], self.original["profiles.json"]["currentRoster"])

    def test_unknown_keys_and_claims_of_approval_are_rejected(self):
        with TemporaryDirectory() as temporary:
            path = Path(temporary) / "package.json"
            for updated in [
                {**history_row(), "reviewState": "verified"},
                {**history_row(), "coordinates": [0, 0]},
            ]:
                exchange.write_json(path, {**packet(), "historyRecords": [updated]})
                with self.assertRaises(ValueError):
                    exchange.load_exchange(path)

    @unittest.skipUnless(importlib.util.find_spec("openpyxl"), "optional Excel dependency")
    def test_excel_and_json_normalize_to_same_approval_digest(self):
        from openpyxl import load_workbook
        with TemporaryDirectory() as temporary:
            paths = [Path(temporary) / name for name in ("package.xlsx", "package.json")]
            row = history_row()
            workbook = load_workbook(exchange.ROOT / "templates/data-import.xlsx")
            for column, name in enumerate(TEMPLATE["historyRecords"][0], start=1):
                workbook["历史记录"].cell(2, column).value = row[name]
            workbook["历史记录"]["F2"] = datetime(2020, 1, 8)
            workbook.save(paths[0])
            exchange.write_json(paths[1], {**packet(), "historyRecords": [row]})
            self.assertEqual(*(exchange.fingerprint(exchange.load_exchange(path)) for path in paths))
            workbook["历史记录"]["A2"] = '=HYPERLINK("https://example.org","CVN-73")'
            workbook.save(paths[0])
            with self.assertRaisesRegex(ValueError, "formulas"):
                exchange.load_exchange(paths[0])

    def test_failed_stage_leaves_working_data_untouched_and_detects_drift(self):
        with TemporaryDirectory() as temporary:
            root = Path(temporary)
            copytree(exchange.ROOT / "data", root / "data")
            hashes = exchange.checksums(root)
            source = {**packet(), "historyRecords": [history_row()]}
            output = root / "new-version"
            result = exchange.merge_database(self.original, source, NOW, "review-test")
            write_json = exchange.write_json

            def interrupted(path, value):
                if path.name == "public-history.json":
                    raise OSError("fixture interruption")
                write_json(path, value)

            with patch.object(exchange, "write_json", side_effect=interrupted):
                with self.assertRaises(OSError):
                    exchange.stage_output(output, self.original, result, hashes, "0" * 64, "review-test", AT, "import")
            self.assertFalse(output.exists())
            self.assertEqual(exchange.checksums(root), hashes)
            exchange.stage_output(output, self.original, result, hashes, "0" * 64, "review-test", AT, "import")
            exchange.check_stage(root, output)
            (root / "data/updates.json").write_text("{}")
            with self.assertRaisesRegex(ValueError, "changed since staging"):
                exchange.check_stage(root, output)

    def test_rollback_loads_compatible_ancestor_without_changing_checkout(self):
        ref = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=exchange.ROOT, text=True).strip()
        hashes = exchange.checksums(exchange.ROOT)
        updated = exchange.merge_database(self.original, {**packet(), "historyRecords": [history_row()]}, NOW, "review-test")
        self.assertNotEqual(updated, self.original)
        restored = exchange.rollback(exchange.ROOT, ref, updated, NOW)
        for name in ("profiles.json", "public-history.json"):
            self.assertEqual(restored[name], self.original[name])
        committed_status = json.loads(exchange.git(exchange.ROOT, "show", f"{ref}:data/archive-status.json"))
        self.assertEqual(restored["archive-status.json"].get("latestWorkBatch"), committed_status.get("latestWorkBatch"))
        self.assertEqual(hashes, exchange.checksums(exchange.ROOT))
