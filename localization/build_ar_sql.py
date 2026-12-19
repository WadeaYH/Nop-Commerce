"""Builds import-ar.sql: copies every English resource to the Arabic language,
using the Arabic translation from ar_*.txt where one exists.

Usage: python build_ar_sql.py <arabic language id>
Then:  sqlcmd -S localhost -E -d PixelKeys -C -f 65001 -i import-ar.sql
"""
import glob
import json
import os
import re
import sys

here = os.path.dirname(os.path.abspath(__file__))
lang_id = int(sys.argv[1]) if len(sys.argv) > 1 else 2

en = json.load(open(os.path.join(here, "en.clean.json"), encoding="utf-8"))

ar = {}
for path in sorted(glob.glob(os.path.join(here, "ar_*.txt"))):
    for line in open(path, encoding="utf-8"):
        line = line.rstrip("\n")
        if not line.strip():
            continue
        idx, text = line.split("\t", 1)
        ar[int(idx)] = text

placeholder = re.compile(r"\{\d+(:[^}]*)?\}|%curr%|%total%")
problems = []
pairs = {}
for idx, text in ar.items():
    name, value = en[idx]["n"], en[idx]["v"]
    if sorted(placeholder.findall(value)) != sorted(placeholder.findall(text)) or \
       sorted(m.group(0) for m in placeholder.finditer(value)) != sorted(m.group(0) for m in placeholder.finditer(text)):
        problems.append((idx, name, value, text))
    pairs[name] = text.replace("\\n", "\n")

if problems:
    for p in problems:
        print("PLACEHOLDER MISMATCH", *p, sep=" | ")
    sys.exit(1)


def q(s):
    return "N'" + s.replace("'", "''") + "'"


out = [
    "SET NOCOUNT ON;",
    "SET XACT_ABORT ON;",
    "BEGIN TRAN;",
    f"DELETE FROM LocaleStringResource WHERE LanguageId={lang_id};",
    f"INSERT INTO LocaleStringResource (LanguageId, ResourceName, ResourceValue) "
    f"SELECT {lang_id}, ResourceName, ResourceValue FROM LocaleStringResource WHERE LanguageId=1;",
    "CREATE TABLE #ar (ResourceName nvarchar(200) COLLATE DATABASE_DEFAULT, ResourceValue nvarchar(max));",
]
items = list(pairs.items())
for i in range(0, len(items), 500):
    chunk = items[i:i + 500]
    out.append("INSERT INTO #ar VALUES " + ",\n".join(f"({q(n)},{q(v)})" for n, v in chunk) + ";")
out += [
    f"UPDATE r SET ResourceValue=a.ResourceValue FROM LocaleStringResource r JOIN #ar a ON a.ResourceName=r.ResourceName WHERE r.LanguageId={lang_id};",
    "SELECT @@ROWCOUNT AS translated;",
    "COMMIT;",
    f"SELECT COUNT(*) AS total_arabic FROM LocaleStringResource WHERE LanguageId={lang_id};",
]
open(os.path.join(here, "import-ar.sql"), "w", encoding="utf-8").write("\n".join(out))
print(f"translations: {len(pairs)}  english strings: {len(en)}  -> import-ar.sql written")
