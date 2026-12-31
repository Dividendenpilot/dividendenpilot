#!/usr/bin/env python3
"""Offline consistency check for local migrations against a dated remote ledger snapshot.

This never connects to Supabase, executes SQL, marks migrations applied, or replaces
the required live Supabase CLI preflight.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path
from typing import Any

FILENAME_PATTERN = re.compile(r"^(?P<version>\d{14})_(?P<name>[a-z0-9][a-z0-9_]*)\.sql$")


def validate_migration_ledger(migrations_dir: Path, ledger: dict[str, Any]) -> dict[str, Any]:
    remote = ledger.get("remote_migrations")
    expected_pending = ledger.get("expected_pending")
    if not isinstance(remote, list) or not isinstance(expected_pending, list):
        raise ValueError("Ledger snapshot must contain remote_migrations and expected_pending arrays.")

    remote_by_version: dict[str, str] = {}
    for entry in remote:
        if not isinstance(entry, dict):
            raise ValueError("Each remote migration entry must be an object.")
        version, name = entry.get("version"), entry.get("name")
        if not isinstance(version, str) or not re.fullmatch(r"\d{14}", version):
            raise ValueError(f"Invalid remote migration version: {version!r}")
        if not isinstance(name, str) or not re.fullmatch(r"[a-z0-9][a-z0-9_]*", name):
            raise ValueError(f"Invalid remote migration name for {version}: {name!r}")
        if version in remote_by_version:
            raise ValueError(f"Duplicate remote migration version: {version}")
        remote_by_version[version] = name

    if not migrations_dir.is_dir():
        raise ValueError(f"Migration directory does not exist: {migrations_dir}")

    local_by_version: dict[str, str] = {}
    local_by_digest: dict[str, str] = {}
    duplicate_contents: list[tuple[str, str]] = []
    for path in sorted(migrations_dir.glob("*.sql")):
        match = FILENAME_PATTERN.fullmatch(path.name)
        if not match:
            raise ValueError(f"Invalid local migration filename: {path.name}")
        version, name = match.group("version"), match.group("name")
        if version in local_by_version:
            raise ValueError(f"Duplicate local migration version {version}: {path.name}")
        local_by_version[version] = name
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        previous_path = local_by_digest.get(digest)
        if previous_path is not None:
            duplicate_contents.append((previous_path, path.name))
        else:
            local_by_digest[digest] = path.name

    if duplicate_contents:
        pairs = "; ".join(f"{first} == {second}" for first, second in duplicate_contents)
        raise ValueError("Byte-identical SQL migration files detected: " + pairs)

    if not local_by_version:
        raise ValueError("No local SQL migration files found.")

    missing_local = sorted(set(remote_by_version) - set(local_by_version))
    if missing_local:
        raise ValueError("Remote migrations missing locally: " + ", ".join(missing_local))

    name_mismatches = [
        f"{version}: remote={remote_by_version[version]}, local={local_by_version[version]}"
        for version in sorted(remote_by_version)
        if remote_by_version[version] != local_by_version[version]
    ]
    if name_mismatches:
        raise ValueError("Remote/local migration names differ: " + "; ".join(name_mismatches))

    pending = [
        {"version": version, "name": name}
        for version, name in sorted(local_by_version.items())
        if version not in remote_by_version
    ]

    expected_by_version: dict[str, str] = {}
    for entry in expected_pending:
        if not isinstance(entry, dict):
            raise ValueError("Each expected_pending entry must be an object.")
        version, name = entry.get("version"), entry.get("name")
        if not isinstance(version, str) or not re.fullmatch(r"\d{14}", version):
            raise ValueError(f"Invalid expected pending version: {version!r}")
        if not isinstance(name, str):
            raise ValueError(f"Invalid expected pending name for {version}")
        if version in expected_by_version:
            raise ValueError(f"Duplicate expected pending version: {version}")
        expected_by_version[version] = name

    pending_by_version = {entry["version"]: entry["name"] for entry in pending}
    if pending_by_version != expected_by_version:
        missing = sorted(set(expected_by_version) - set(pending_by_version))
        unexpected = sorted(set(pending_by_version) - set(expected_by_version))
        wrong_names = sorted(
            version for version in set(pending_by_version) & set(expected_by_version)
            if pending_by_version[version] != expected_by_version[version]
        )
        details = []
        if missing:
            details.append("expected pending files absent locally: " + ", ".join(missing))
        if unexpected:
            details.append("unexpected local-only files: " + ", ".join(unexpected))
        if wrong_names:
            details.append("pending migration names differ: " + ", ".join(wrong_names))
        raise ValueError("Pending migration set differs from approved snapshot: " + "; ".join(details))

    for field, actual in (
        ("remote_count", len(remote_by_version)),
        ("local_count", len(local_by_version)),
        ("pending_count", len(pending)),
    ):
        recorded = ledger.get(field)
        if recorded is not None and recorded != actual:
            raise ValueError(f"Snapshot {field}={recorded}, but current set has {actual}.")

    return {
        "snapshot_date": ledger.get("snapshot_date", "unknown"),
        "remote_count": len(remote_by_version),
        "local_count": len(local_by_version),
        "pending_count": len(pending),
        "pending": pending,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    root = Path(__file__).resolve().parents[1]
    parser.add_argument(
        "--ledger",
        type=Path,
        default=root / "supabase" / "fixtures" / "migration-ledger-2026-12-31.json",
        help="Dated JSON snapshot from the read-only remote Supabase migration ledger.",
    )
    parser.add_argument(
        "--migrations-dir",
        type=Path,
        default=root / "supabase" / "migrations",
        help="Directory containing local timestamped SQL migrations.",
    )
    args = parser.parse_args()
    try:
        ledger = json.loads(args.ledger.read_text(encoding="utf-8"))
        summary = validate_migration_ledger(args.migrations_dir, ledger)
    except (OSError, json.JSONDecodeError, ValueError) as error:
        print(f"FAILED: {error}", file=sys.stderr)
        return 1

    print(
        "PASS: local migration set matches the dated remote ledger snapshot "
        f"({summary['snapshot_date']}): "
        f"{summary['remote_count']} applied, {summary['local_count']} local, "
        f"{summary['pending_count']} pending."
    )
    for entry in summary["pending"]:
        print(f"PENDING {entry['version']} {entry['name']}")
    print(
        "Scope: offline version/name reconciliation only. A live Supabase CLI "
        "migration list and db push dry-run are still required before deployment."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
