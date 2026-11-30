#!/bin/sh
# E5 (INSIDE run-isolated.sh): final DB = baseline DB + manual views. Plus escape/encoding spot checks.
cd db
cp synergy.baseline.db synergy.db
sqlite3 synergy.db < views.sql && echo views_ok
for v in coexplist_view golist_view motiflist_view tflist_view; do echo "$v: $(sqlite3 synergy.db "select count(*) from $v" 2>&1 | head -1)"; done
echo "== CLI regexp available?"; sqlite3 synergy.db "select 'sll0001' regexp '[slr]{3}[0-9]{4}'" 2>&1 | head -1
echo "== escape spot checks (MySQL text vs SQLite):"
echo "backslashes in mysql INSERT text: $(grep '^INSERT' synergy.mysql.sql | tr -cd '\\\\' | wc -c)"
echo "rows with backslash in sqlite (motif.regex, gene.definition, go.description):"
sqlite3 synergy.db "select (select count(*) from motif where instr(regex, char(92))>0), (select count(*) from gene where instr(definition, char(92))>0), (select count(*) from go where instr(description, char(92))>0)"
echo "rows with single quote:"; sqlite3 synergy.db "select (select count(*) from gene where instr(definition, char(39))>0), (select count(*) from go where instr(description, char(39))>0)"
echo "rows with newline in text:"; sqlite3 synergy.db "select (select count(*) from gene where instr(cds, char(10))>0), (select count(*) from promoter where instr(sequence, char(10))>0)"
echo "non-ascii in gene.definition/symbol:"; sqlite3 synergy.db "select count(*) from gene where definition glob '*[^ -~]*' or symbol glob '*[^ -~]*'"
echo "typeof checks:"; sqlite3 synergy.db "select typeof(tf), count(*) from gene group by 1; select typeof(clr_complete), count(*) from corr group by 1"
ls -l synergy.db
