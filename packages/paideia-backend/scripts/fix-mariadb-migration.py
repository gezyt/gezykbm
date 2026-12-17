#!/usr/bin/env python3
"""Perbaiki migrasi hasil generate payload-db-mysql untuk MariaDB.

MariaDB menolak ON DELETE SET NULL pada kolom NOT NULL (errno 150),
sedangkan PostgreSQL menerimanya. Adapter memberi SET NULL untuk
semua relationship, termasuk yang wajib (mis. created_by).

Aturan perbaikan:
- FK yang memang dimaksudkan CASCADE oleh afterSchemaInit lama
  (course_sections.course_id, activity_module_grants.activity_module_id,
  course_activity_module_links.course_id) -> CASCADE.
- FK SET NULL lain pada kolom NOT NULL -> RESTRICT, supaya baris
  induk tidak bisa dihapus selama masih dirujuk.

Jalankan setelah `bun run migrate:create <nama>`:
    python3 scripts/fix-mariadb-migration.py src/migrations/<file>.ts
"""

import re
import sys

CASCADE_FKS = {
    ("course_sections", "course_id"),
    ("activity_module_grants", "activity_module_id"),
    ("course_activity_module_links", "course_id"),
}


def not_null_columns(sql: str) -> dict[str, set[str]]:
    """Petakan nama tabel -> kolom NOT NULL dari CREATE TABLE."""
    result: dict[str, set[str]] = {}
    for match in re.finditer(
        r"CREATE TABLE \\`([a-z_0-9]+)\\` \((.*?)\n  \);", sql, re.S
    ):
        table, body = match.groups()
        cols = set()
        for col in re.finditer(r"\\`([a-z_0-9]+)\\` [^,\n]*NOT NULL", body):
            cols.add(col.group(1))
        result[table] = cols
    return result


def fix(path: str) -> None:
    with open(path) as fh:
        sql = fh.read()
    not_null = not_null_columns(sql)
    changed = {"cascade": 0, "restrict": 0}

    def replace(match: re.Match) -> str:
        table, column = match.group(1), match.group(2)
        if (table, column) in CASCADE_FKS:
            changed["cascade"] += 1
            return match.group(0).replace("ON DELETE set null", "ON DELETE cascade")
        if column in not_null.get(table, set()):
            changed["restrict"] += 1
            return match.group(0).replace("ON DELETE set null", "ON DELETE restrict")
        return match.group(0)

    sql = re.sub(
        r"ALTER TABLE \\`([a-z_0-9]+)\\` ADD CONSTRAINT \\`[^`]+\\` "
        r"FOREIGN KEY \(\\`([a-z_0-9]+)\\`\) REFERENCES \\`[a-z_0-9]+\\`"
        r"\(\\`id\\`\) ON DELETE set null ON UPDATE",
        replace,
        sql,
    )
    with open(path, "w") as fh:
        fh.write(sql)
    print(f"{path}: {changed['cascade']} FK -> CASCADE, "
          f"{changed['restrict']} FK -> RESTRICT")


if __name__ == "__main__":
    for arg in sys.argv[1:]:
        fix(arg)
