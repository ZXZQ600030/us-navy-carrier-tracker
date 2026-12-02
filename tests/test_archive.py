from datetime import date, datetime, timedelta, timezone
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from unittest import TestCase, mock
from urllib.error import HTTPError

from scripts import archive_ops as archive


NOW = date(2026, 12, 2)
CUTOFF = NOW - timedelta(days=90)
SRC = "https://www.dvidshub.net/news/123/test-record"
EMPTY = {"schemaVersion": 1, "minimumDelayDays": 90, "records": []}
ENTRY = {
    "sourceId": "dvids", "originalUrl": SRC, "hull": "CVN-68",
    "eventDate": "2022-01-01", "regionId": "western-atlantic", "titleZh": "测试记录",
}
ARTICLE = b'<meta property="og:title" content="Report &amp; dates"><td>Date Posted:</td><td>01.02.2022 12:00</td>'
RSS = b"<rss><channel><item/></channel></rss>"


class ArchiveTests(TestCase):
    def test_review_file_requires_a_single_explicit_action(self):
        self.assertEqual(archive.review_request({"schemaVersion": 1, "intent": "approve",
                                                "digest": "a" * 64}), ("approve", "a" * 64))
        self.assertEqual(archive.review_request({"schemaVersion": 1, "intent": "rollback",
                                                "ref": "b" * 40}), ("rollback", "b" * 40))
        for packet in (
            {"schemaVersion": 1, "intent": "approve", "digest": "a" * 63},
            {"schemaVersion": 1, "intent": "rollback", "ref": "HEAD"},
            {"schemaVersion": 1, "intent": "approve", "digest": "a" * 64, "reviewer": "someone"},
            {"schemaVersion": 1, "intent": []},
        ):
            with self.assertRaises(ValueError):
                archive.review_request(packet)

    def test_collection_normalizes_dates_and_deduplicates_tracking_urls(self):
        def fetch(url):
            return RSS if "/rss/" in url or url.endswith("/feed") else ARTICLE

        records, log = archive.collect({"records": [ENTRY, {**ENTRY, "originalUrl": SRC + "?ref=tracking"}]},
                                       EMPTY, CUTOFF, fetch)
        self.assertEqual([event["result"] for event in log], ["ok", "ok", "pending-review", "duplicate"])
        self.assertEqual(len(records), 1)
        record = records[0]["record"]
        self.assertEqual(record["reportDate"], "2022-01-02")
        self.assertEqual(record["title"]["en"], "Report & dates")
        self.assertEqual(record["verification"], {"state": "pending", "verifiedAt": None})
        self.assertNotIn("coordinates", record)
        self.assertEqual(archive.article_metadata("usni",
            b'<meta property="og:title" content="Old report"><meta property="article:published_time" content="2024-10-15T20:00:00Z">')["reportDate"], "2024-10-15")

    def test_new_events_never_trigger_fetch_and_recent_reports_are_deferred(self):
        get = mock.Mock(side_effect=[RSS, RSS, ARTICLE.replace(b"01.02.2022", b"12.01.2026")])
        queue = {"records": [{**ENTRY, "eventDate": "2026-10-01"}, ENTRY]}
        candidates, log = archive.collect(queue, EMPTY, CUTOFF, get)
        self.assertEqual(get.call_count, 3)
        self.assertEqual(candidates, [])
        self.assertEqual([row["result"] for row in log[-2:]], ["deferred", "deferred"])

    def test_access_denial_stops_requests_to_that_source_and_preserves_data(self):
        def fetch(url):
            if "dvidshub.net" in url:
                raise HTTPError(url, 403, "Access denied", {}, None)
            return RSS

        actual = archive.read_json(archive.DATA / "public-history.json")
        self.assertGreater(len(actual["records"]), 0)
        with TemporaryDirectory() as directory:
            output = Path(directory)
            with mock.patch.object(archive, "fetch", side_effect=fetch) as get, \
                 mock.patch("sys.argv", ["archive_ops.py", "collect", "--output", directory]), \
                 mock.patch("builtins.print"):
                self.assertEqual(archive.main(), 1)
            self.assertEqual(get.call_count, 2)
            log = archive.read_json(output / "run.json")
            self.assertEqual(log["result"], "failed")
            self.assertEqual(log["events"][0]["detail"], "HTTP 403")
            self.assertFalse((output / "status").exists())
            self.assertFalse((output / "reviewed").exists())
        self.assertEqual(archive.read_json(archive.DATA / "public-history.json"), actual)

    def test_approval_requires_a_matching_fingerprint_and_named_reviewer(self):
        pending = archive.normalize_candidate(ENTRY, archive.article_metadata("dvids", ARTICLE), CUTOFF)
        digest = archive.fingerprint(pending)
        candidates = [{"record": pending, "digest": digest}]
        approved = archive.approve(EMPTY, candidates, digest, "test-reviewer", NOW, {"dvids"})
        self.assertEqual(approved["records"][0]["verification"]["reviewDigest"], digest)
        self.assertEqual(approved["records"][0]["verification"]["reviewer"], "test-reviewer")
        self.assertEqual(EMPTY["records"], [])
        for wrong, reviewer in (("f" * 64, "test-reviewer"), (digest, "")):
            with self.assertRaises(ValueError):
                archive.approve(EMPTY, candidates, wrong, reviewer, NOW, {"dvids"})
        approved["records"][0]["title"] = {"zh": "更改后的记录", "en": "Tampered"}
        with self.assertRaisesRegex(ValueError, "changed after review"):
            archive.validate_database(approved, NOW, {"dvids"})

    def test_rejects_unapproved_records_and_unapproved_destinations(self):
        pending = archive.normalize_candidate(ENTRY, archive.article_metadata("dvids", ARTICLE), CUTOFF)
        with self.assertRaisesRegex(ValueError, "approved"):
            archive.validate_database({**EMPTY, "records": [pending]}, NOW, {"dvids"})
        for url in ("https://example.org/news/123/test-record", "http://www.dvidshub.net/news/123/test-record",
                    "https://www.dvidshub.net:123/news/123/test-record"):
            with self.assertRaises(ValueError):
                archive.provider_url("dvids", url)
        with self.assertRaises(ValueError):
            archive.SameHostRedirect().redirect_request(
                archive.Request(SRC), None, 302, "Redirect", {}, "https://example.org/blocked")

    def test_malformed_article_does_not_become_a_candidate(self):
        get = mock.Mock(side_effect=[RSS, RSS, b"<html>temporarily unavailable</html>"])
        records, steps = archive.collect({"records": [ENTRY, ENTRY]}, EMPTY, CUTOFF, get)
        self.assertEqual(records, [])
        self.assertEqual(get.call_count, 3)
        self.assertEqual(steps[-1]["result"], "error")
        self.assertIn("published date", steps[-1]["detail"])

    def test_repeat_approval_is_a_no_op_even_if_sources_are_unavailable(self):
        pending = archive.normalize_candidate(ENTRY, archive.article_metadata("dvids", ARTICLE), CUTOFF)
        digest = archive.fingerprint(pending)
        approved = archive.approve(EMPTY, [{"record": pending, "digest": digest}], digest, "reviewer", NOW, {"dvids"})
        with TemporaryDirectory() as directory:
            base = Path(directory)
            data, output = base / "data", base / "output"
            archive.write_json(data / "public-history.json", approved)
            archive.write_json(data / "sources.json", {"sources": [{"id": "dvids"}]})
            archive.write_json(data / "archive-status.json", {"databaseUpdatedAt": "2026-12-02T00:00:00Z"})
            with mock.patch.object(archive, "DATA", data), mock.patch.object(archive, "fetch") as fetch, \
                 mock.patch("sys.argv", ["archive_ops.py", "approve", "--digest", digest, "--output", str(output)]), \
                 mock.patch("builtins.print"):
                self.assertEqual(archive.main(), 0)
            fetch.assert_not_called()
            self.assertEqual(archive.read_json(data / "public-history.json"), approved)
            self.assertEqual(archive.read_json(output / "run.json")["events"][0]["result"], "already-imported")
            self.assertFalse((output / "reviewed").exists())

    def test_failed_staging_does_not_expose_a_partial_import(self):
        real_write = archive.write_json
        def fail_after_history(path, data):
            if path.name == "updates.json":
                raise OSError("simulated disk failure")
            return real_write(path, data)

        with TemporaryDirectory() as directory:
            output = Path(directory)
            with mock.patch.object(archive, "write_json", side_effect=fail_after_history), self.assertRaises(OSError):
                archive.stage(output, archive.utc_now(), "rollback", {}, EMPTY, "a" * 40)
            self.assertFalse((output / "reviewed").exists())

    def test_rollback_reads_an_ancestor_without_writing_the_checkout(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)

            def git(*arguments):
                return subprocess.check_output(["git", "-c", "user.name=Archive Test",
                    "-c", "user.email=test@example.org", *arguments], cwd=root).decode().strip()

            git("init", "-q")
            path = root / "data/public-history.json"
            archive.write_json(path, EMPTY)
            git("add", ".")
            git("commit", "-qm", "Baseline")
            ref = git("rev-parse", "HEAD")
            record = archive.normalize_candidate(ENTRY, archive.article_metadata("dvids", ARTICLE), CUTOFF)
            ready = archive.approve(EMPTY, [{"record": record, "digest": archive.fingerprint(record)}],
                                    archive.fingerprint(record), "tester", NOW, {"dvids"})
            archive.write_json(path, ready)
            git("commit", "-qam", "Add verified history")
            self.assertEqual(archive.rollback_version(ready, ref, NOW, {"dvids"}, root), EMPTY)
            self.assertEqual(archive.read_json(path), ready)
            with self.assertRaises(ValueError):
                archive.rollback_version(ready, "main", NOW, {"dvids"}, root)

    def test_cloud_status_stages_run_and_database_times_independently(self):
        current = {"schemaVersion": 1, "databaseUpdatedAt": "2026-12-02T07:00:00Z", "lastSuccessfulRun": None}
        timestamp = datetime(2026, 12, 2, 9, 30, tzinfo=timezone.utc)
        with TemporaryDirectory() as directory, mock.patch.dict("os.environ", {
            "GITHUB_SERVER_URL": "https://github.com", "GITHUB_REPOSITORY": "example/tracker", "GITHUB_RUN_ID": "123",
        }):
            output = Path(directory)
            archive.stage(output, timestamp, "collect", current)
            state = archive.read_json(output / "status/data/archive-status.json")
            self.assertEqual(state["databaseUpdatedAt"], current["databaseUpdatedAt"])
            self.assertEqual(state["lastSuccessfulRun"]["finishedAt"], "2026-12-02T09:30:00Z")
            self.assertFalse((output / "reviewed").exists())
            archive.stage(output, timestamp, "rollback", current, EMPTY, "a" * 40)
            reviewed = archive.read_json(output / "reviewed/data/archive-status.json")
            self.assertEqual(reviewed["databaseUpdatedAt"], "2026-12-02T09:30:00Z")
            self.assertEqual(archive.read_json(output / "reviewed/data/public-history.json"), EMPTY)
