#!/usr/bin/env python3
"""Static PostgreSQL 17 syntax and migration filename validation.

This deliberately does not claim to validate object dependencies or PL/pgSQL
function bodies. Dollar-quoted function bodies are SQL string literals to the
PostgreSQL statement parser; complete execution requires a clean schema baseline.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

from pglast import parse_sql


ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS_DIR = ROOT / "supabase" / "migrations"
FILENAME_PATTERN = re.compile(r"^(?P<version>\d{14})_[a-z0-9][a-z0-9_]*\.sql$")


def main() -> int:
    files = sorted(MIGRATIONS_DIR.glob("*.sql"))
    if not files:
        print(f"No SQL migration files found in {MIGRATIONS_DIR}", file=sys.stderr)
        return 1

    seen_versions: dict[str, Path] = {}
    failures: list[str] = []
    parsed_statements = 0

    for path in files:
        match = FILENAME_PATTERN.fullmatch(path.name)
        if not match:
            failures.append(f"{path.relative_to(ROOT)}: invalid migration filename")
            continue

        version = match.group("version")
        previous = seen_versions.get(version)
        if previous is not None:
            failures.append(
                f"Duplicate migration version {version}: "
                f"{previous.name} and {path.name}"
            )
            continue
        seen_versions[version] = path

        try:
            sql = path.read_text(encoding="utf-8")
        except UnicodeDecodeError as error:
            failures.append(f"{path.name}: file is not valid UTF-8 ({error})")
            continue

        if not sql.strip():
            failures.append(f"{path.name}: migration file is empty")
            continue

        try:
            statements = parse_sql(sql)
        except Exception as error:  # pglast ParseError includes source location
            failures.append(f"{path.name}: PostgreSQL syntax error: {error}")
            continue

        if not statements:
            failures.append(f"{path.name}: no SQL statements were parsed")
            continue

        parsed_statements += len(statements)

    if failures:
        print("\n".join(failures), file=sys.stderr)
        print(
            f"FAILED: {len(failures)} issue(s) across {len(files)} migration file(s)",
            file=sys.stderr,
        )
        return 1

    print(
        f"PASS: {len(files)} PostgreSQL migration files; "
        f"{len(seen_versions)} unique versions; "
        f"{parsed_statements} top-level SQL statements parsed."
    )
    print(
        "Scope: SQL statement grammar and migration filenames only; "
        "schema dependencies and PL/pgSQL bodies require a baseline replay."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
