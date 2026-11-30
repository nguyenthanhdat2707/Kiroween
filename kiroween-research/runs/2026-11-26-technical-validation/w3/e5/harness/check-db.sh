#!/bin/sh
# E5 (runs INSIDE run-isolated.sh): report errors, objects and row counts of a converted DB. usage: check-db.sh <db>
cd db
DB="$1"
echo "== stderr of baseline load (first 20 lines, count):"; wc -l < baseline.sqlite.err; head -20 baseline.sqlite.err
echo "== awk stderr:"; head -5 baseline.awk.err
echo "== objects:"; sqlite3 "$DB" "select type, name from sqlite_master where type in ('table','view') order by type, name"
echo "== row counts:"
for t in $(sqlite3 "$DB" "select name from sqlite_master where type='table' order by name"); do echo "$t $(sqlite3 "$DB" "select count(*) from \"$t\"")"; done
echo "== views query test:"
for v in $(sqlite3 "$DB" "select name from sqlite_master where type='view' order by name"); do echo "$v: $(sqlite3 "$DB" "select count(*) from \"$v\"" 2>&1 | head -1)"; done
echo "== sqlite page_count/page_size/freelist:"; sqlite3 "$DB" "pragma page_size; pragma page_count; pragma freelist_count"
echo "== index list:"; sqlite3 "$DB" "select count(*) from sqlite_master where type='index'"
