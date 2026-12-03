from pathlib import Path
from shutil import copytree
from tempfile import TemporaryDirectory
from unittest.mock import patch
import json
import subprocess
import unittest

from test_exchange import AT, NOW, exchange, history_row, packet, research_row
from work_candidates import plan, prepare


class WorkCandidateTest(unittest.TestCase):
    def setUp(self):
        temporary = TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name) / "repo"
        self.output = Path(temporary.name) / "output"
        self.output.mkdir()
        copytree(exchange.ROOT / "data", self.root / "data")
        self.git("init", "-q")
        self.git("config", "user.name", "Fixture")
        self.git("config", "user.email", "1+fixture@users.noreply.github.com")
        self.base = self.commit("Initial database")
        self.old = exchange.read_database(self.root)
        self.hashes = exchange.checksums(self.root)

    def git(self, *args):
        return exchange.git(self.root, *args).strip()

    def commit(self, title):
        self.git("add", "--all")
        self.git("commit", "-qm", title)
        return self.git("rev-parse", "HEAD")

    def candidate(self, row=None, extra=False, raw=None):
        path = self.root / "candidates/work/regression.json"
        if raw is None:
            exchange.write_json(path, {**packet(), "historyRecords": [history_row() if row is None else row]})
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(raw)
        if extra:
            (self.root / "unreviewed.js").write_text("// test fixture")
        candidate = self.commit("Candidate")
        self.git("checkout", "--quiet", "--detach", self.base)
        return candidate

    def test_review_stages_atomic_snapshot_and_supports_rollback(self):
        candidate = self.candidate()
        report, *_ = plan(self.root, candidate, AT, "validation-only")
        self.assertEqual(report["status"], "ready")
        self.assertEqual(report["newHistory"][0]["hull"], "CVN-73")
        self.assertEqual(report["mapHulls"], ["CVN-73"])
        self.assertIn("CVN-68", report["previousMapHulls"])
        with self.assertRaisesRegex(ValueError, "digest differs"):
            prepare(self.root, candidate, self.base, "0" * 64, "review-test", AT, self.output)
        with patch("work_candidates.write_json", side_effect=OSError("audit write interrupted")):
            with self.assertRaises(OSError):
                prepare(self.root, candidate, self.base, report["digest"], "review-test", AT, self.output)
        self.assertEqual(exchange.checksums(self.root), self.hashes)
        self.assertFalse((self.output / "reviewed").exists())
        prepare(self.root, candidate, self.base, report["digest"], "review-test", AT, self.output)
        stage = self.output / "reviewed"
        exchange.check_stage(self.root, stage)
        audit_path = stage / "audit" / f"{report['digest']}.json"
        audit = exchange.read_json(audit_path)
        self.assertEqual(audit["reviewer"], "review-test")
        self.assertEqual(audit["packet"]["historyRecords"][0]["reviewState"], "pending")
        copytree(stage / "data", self.root / "data", dirs_exist_ok=True)
        release = self.commit("Reviewed update")
        current = exchange.read_database(self.root)
        self.assertEqual(len(current["public-history.json"]["records"]),
                         len(self.old["public-history.json"]["records"]) + 1)
        self.assertEqual(current["archive-status.json"]["latestWorkBatch"]["hulls"], ["CVN-73"])
        self.assertEqual(exchange.rollback(self.root, self.base, current, NOW)["public-history.json"],
                         self.old["public-history.json"])
        with self.assertRaisesRegex(ValueError, "base changed"):
            prepare(self.root, candidate, self.base, report["digest"], "review-test", AT, self.output)

        self.base = release
        replay = self.candidate()
        repeat, *_ = plan(self.root, replay, AT, "validation-only")
        self.assertEqual(repeat["status"], "no-change")
        ledger = self.root / "archive/work-imports" / audit_path.name
        exchange.write_json(ledger, audit)
        restored = exchange.rollback(self.root, audit["baseSha"], current, NOW)
        self.assertEqual(restored["archive-status.json"]["latestWorkBatch"],
                         self.old["archive-status.json"]["latestWorkBatch"])
        exchange.write_json(self.root / "data/public-history.json", restored["public-history.json"])
        exchange.write_json(self.root / "data/archive-status.json", restored["archive-status.json"])
        self.base = self.commit("Restore earlier data, retain review audit")
        after_rollback, *_ = plan(self.root, self.candidate(), AT, "validation-only")
        self.assertEqual(after_rollback["status"], "no-change")

    def test_rejects_unrelated_files_and_non_descendants(self):
        extra = self.candidate(extra=True)
        with self.assertRaisesRegex(ValueError, "exactly one"):
            plan(self.root, extra, AT, "validation-only")
        (self.root / "intervening.md").write_text("fixture")
        self.commit("Trusted branch advanced")
        with self.assertRaises(subprocess.CalledProcessError):
            plan(self.root, extra, AT, "validation-only")

    def test_scope_only_change_requires_review_without_rewriting_facts(self):
        ship = next(ship for ship in self.old["profiles.json"]["ships"] if ship["id"] == "CVN-68")
        field = ship["fields"]["commissioned"]
        source = {**packet(), "profileUpdates": [research_row("profileUpdates", hull=ship["id"], field="commissioned",
            value=field["value"], sourceDate=field["asOf"], sourceUrl=field["sourceUrls"][0])]}
        candidate = self.candidate(raw=json.dumps(source))
        report, _, after, _ = plan(self.root, candidate, AT, "validation-only")
        self.assertEqual(report["status"], "ready")
        self.assertEqual(report["mapHulls"], ["CVN-68"])
        self.assertEqual(after["profiles.json"], self.old["profiles.json"])
        self.assertEqual(after["public-history.json"], self.old["public-history.json"])

    def test_malformed_or_too_recent_candidate_keeps_database_unchanged(self):
        for row, raw, error in [
            (None, '{"schemaVersion": 2, "schemaVersion": 2}', "duplicate JSON key"),
            (history_row(mapRegionId=False), None, "text or null"),
            (history_row(reportDate=NOW.isoformat()), None, "meet the delay"),
            (history_row(originalUrl="https://example.org/invalid"), None, "declared sourceId"),
        ]:
            with self.subTest(error=error):
                with self.assertRaisesRegex(ValueError, error):
                    plan(self.root, self.candidate(row=row, raw=raw), AT, "validation-only")
                self.assertEqual(exchange.checksums(self.root), self.hashes)
