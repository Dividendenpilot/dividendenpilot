from __future__ import annotations

import importlib.util
import tempfile
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).with_name("validate_migration_ledger.py")
SPEC = importlib.util.spec_from_file_location("validate_migration_ledger", MODULE_PATH)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class ValidateMigrationLedgerTests(unittest.TestCase):
    def make_dir(self, files: dict[str, str]) -> Path:
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        for name, content in files.items():
            (root / name).write_text(content, encoding="utf-8")
        return root

    def snapshot(self, remote=None, expected=None):
        remote = remote if remote is not None else [
            {"version": "20261222141955", "name": "add_sec_facts_job_orchestration"}
        ]
        expected = expected if expected is not None else [
            {"version": "20261225120000", "name": "bank_metric_quarter_dedup"}
        ]
        return {
            "snapshot_date": "2026-12-31",
            "remote_count": len(remote),
            "local_count": len(remote) + len(expected),
            "pending_count": len(expected),
            "remote_migrations": remote,
            "expected_pending": expected,
        }

    def test_valid_remote_and_pending_set(self):
        migrations = self.make_dir({
            "20261222141955_add_sec_facts_job_orchestration.sql": "select 1;",
            "20261225120000_bank_metric_quarter_dedup.sql": "select 1;",
        })
        result = MODULE.validate_migration_ledger(migrations, self.snapshot())
        self.assertEqual(result["remote_count"], 1)
        self.assertEqual(result["local_count"], 2)
        self.assertEqual(result["pending_count"], 1)

    def test_missing_remote_migration_source_is_rejected(self):
        migrations = self.make_dir({
            "20261225120000_bank_metric_quarter_dedup.sql": "select 1;",
        })
        with self.assertRaisesRegex(ValueError, "missing locally"):
            MODULE.validate_migration_ledger(migrations, self.snapshot())

    def test_remote_and_local_names_must_match(self):
        migrations = self.make_dir({
            "20261222141955_wrong_remote_name.sql": "select 1;",
            "20261225120000_bank_metric_quarter_dedup.sql": "select 1;",
        })
        with self.assertRaisesRegex(ValueError, "names differ"):
            MODULE.validate_migration_ledger(migrations, self.snapshot())

    def test_duplicate_local_version_is_rejected(self):
        migrations = self.make_dir({
            "20261222141955_add_sec_facts_job_orchestration.sql": "select 1;",
            "20261222141955_second_name.sql": "select 1;",
            "20261225120000_bank_metric_quarter_dedup.sql": "select 1;",
        })
        with self.assertRaisesRegex(ValueError, "Duplicate local migration version"):
            MODULE.validate_migration_ledger(migrations, self.snapshot())

    def test_unexpected_or_missing_pending_file_is_rejected(self):
        migrations = self.make_dir({
            "20261222141955_add_sec_facts_job_orchestration.sql": "select 1;",
            "20261225130000_scope_public_security_search_to_verified_mvp.sql": "select 1;",
        })
        with self.assertRaisesRegex(ValueError, "Pending migration set differs"):
            MODULE.validate_migration_ledger(migrations, self.snapshot())

    def test_duplicate_remote_version_is_rejected(self):
        migrations = self.make_dir({
            "20261222141955_add_sec_facts_job_orchestration.sql": "select 1;",
            "20261225120000_bank_metric_quarter_dedup.sql": "select 1;",
        })
        remote = [
            {"version": "20261222141955", "name": "add_sec_facts_job_orchestration"},
            {"version": "20261222141955", "name": "add_sec_facts_job_orchestration"},
        ]
        with self.assertRaisesRegex(ValueError, "Duplicate remote migration version"):
            MODULE.validate_migration_ledger(migrations, self.snapshot(remote=remote))


    def test_byte_identical_sql_under_different_versions_is_rejected(self):
        migrations = self.make_dir({
            "20261222141955_add_sec_facts_job_orchestration.sql": "select 2;",
            "20261225120000_bank_metric_quarter_dedup.sql": "select 1;",
            "20261225130000_scope_public_security_search_to_verified_mvp.sql": "select 1;",
        })
        expected = [
            {"version": "20261225120000", "name": "bank_metric_quarter_dedup"},
            {"version": "20261225130000", "name": "scope_public_security_search_to_verified_mvp"},
        ]
        with self.assertRaisesRegex(ValueError, "Byte-identical SQL migration files detected"):
            MODULE.validate_migration_ledger(migrations, self.snapshot(expected=expected))


if __name__ == "__main__":
    unittest.main()
