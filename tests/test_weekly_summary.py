from copy import deepcopy
from datetime import date
from pathlib import Path
from shutil import copytree
from tempfile import TemporaryDirectory
import subprocess
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import weekly_summary as weekly


TODAY = date(2026, 12, 3)


def issue(published="2026-08-01", *, with_area=False):
    return {"schemaVersion": 1, "issue": {
        "reportUrl": "https://news.usni.org/" + published.replace("-", "/") +
                     "/usni-news-fleet-and-marine-tracker-test-only",
        "reportDate": published, "updatedOn": published,
        "summary": {"zh": "隔离测试摘要。", "en": "Isolated test fixture."},
        "regions": [{"hull": "CVN-68", "regionId": "western-pacific", "eventDate": published}] if with_area else [],
    }}


class WeeklySummaryTest(unittest.TestCase):
    def test_rejects_recent_map_and_unexpected_fields_or_sources(self):
        valid = issue(with_area=True)
        weekly.validate_at_root(valid, weekly.ROOT, TODAY)
        weekly.validate_at_root(issue("2026-12-01"), weekly.ROOT, TODAY)
        for changed in (
            issue("2026-12-01", with_area=True),
            issue("2026-02-30"),
            {**valid, "profiles": []},
            {"schemaVersion": True, "issue": None},
            {"schemaVersion": 1, "issue": {**valid["issue"], "reportUrl": "https://example.invalid/report"}},
        ):
            with self.subTest(changed=changed):
                with self.assertRaises(ValueError):
                    weekly.validate_at_root(changed, weekly.ROOT, TODAY)
        for key, value in (("coordinates", [0, 0]), ("hull", "CVN-999"), ("eventDate", "2026-08-02")):
            changed = deepcopy(valid)
            changed["issue"]["regions"][0][key] = value
            with self.subTest(key=key):
                with self.assertRaises(ValueError):
                    weekly.validate_at_root(changed, weekly.ROOT, TODAY)

    def test_candidate_and_rollback_preserve_independent_fleet(self):
        with TemporaryDirectory() as temp:
            root = Path(temp)
            copytree(weekly.ROOT / "data", root / "data")
            command = lambda *args: weekly.git(root, *args).strip()
            command("init", "-q")
            command("config", "user.name", "Fixture")
            command("config", "user.email", "1+fixture@users.noreply.github.com")
            fleet = (root / weekly.FLEET).read_bytes()
            weekly.write_json(root / weekly.ACTIVE, issue(with_area=True))
            command("add", "data")
            command("commit", "-qm", "Initial")
            base = command("rev-parse", "HEAD")
            candidate_doc = issue("2026-12-01")
            weekly.write_json(root / "candidates/weekly/2026-12-01.json", candidate_doc)
            command("add", "candidates")
            command("commit", "-qm", "Candidate")
            candidate = command("rev-parse", "HEAD")
            (root / weekly.FLEET).write_text("{}\n")
            command("add", weekly.FLEET)
            command("commit", "-qm", "Unapproved fleet edit")
            invalid = command("rev-parse", "HEAD")
            command("checkout", "-q", "--detach", base)

            with self.assertRaisesRegex(ValueError, "exactly one JSON"):
                weekly.plan(root, invalid, TODAY)
            proposed, report = weekly.plan(root, candidate, TODAY)
            self.assertEqual((report["status"], proposed), ("ready", candidate_doc))
            self.assertEqual(weekly.read_json(root / weekly.ACTIVE), issue(with_area=True))
            weekly.write_json(root / weekly.ACTIVE, proposed)
            command("add", weekly.ACTIVE)
            command("commit", "-qm", "Reviewed issue")
            self.assertEqual(command("diff", "--name-only", base, "HEAD"), weekly.ACTIVE)
            self.assertEqual(weekly.rollback(root, base, TODAY), issue(with_area=True))
            self.assertEqual((root / weekly.FLEET).read_bytes(), fleet)
            self.assertEqual(weekly.read_json(root / weekly.ACTIVE), candidate_doc)
            with self.assertRaises(subprocess.CalledProcessError):
                weekly.rollback(root, invalid, TODAY)
