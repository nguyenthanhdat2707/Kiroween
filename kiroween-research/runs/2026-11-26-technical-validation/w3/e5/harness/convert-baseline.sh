#!/bin/sh
# E5 baseline conversion (runs INSIDE run-isolated.sh): unmodified mysql2sqlite @d14d22ad -> sqlite3.
cd db
zcat synergy_db_20201214.sql.gz > synergy.mysql.sql
awk --version 2>&1 | head -1 > baseline.awkversion.txt
t0=$(date +%s.%N)
awk -f mysql2sqlite synergy.mysql.sql > synergy.baseline.sqlite.sql 2> baseline.awk.err
echo "awk_rc=$? awk_s=$(echo "$(date +%s.%N) - $t0" | bc 2>/dev/null || echo na) t0=$t0 t1=$(date +%s.%N)"
sqlite3 --version > baseline.sqliteversion.txt
t0=$(date +%s.%N)
sqlite3 synergy.baseline.db < synergy.baseline.sqlite.sql > baseline.sqlite.out 2> baseline.sqlite.err
echo "sqlite_rc=$? t0=$t0 t1=$(date +%s.%N)"
ls -l synergy.baseline.db synergy.baseline.sqlite.sql
