#!/bin/sh
# E5 supplementary (non-scored) oracle values for G3 (INSIDE run-isolated.sh).
D=db/synergy.db
q() { sqlite3 "$D" "$1"; }
G3=$(q "select g from (select gene1_id g from corr where clr_complete>5 union all select gene2_id from corr where clr_complete>5) group by g order by count(*) desc, g asc limit 1")
echo "G3=$G3"
echo "G3_ORF=$(q "select orf_id from gene where id=$G3")"
echo "N8b=$(q "select count(*) from (select gene1_id as g from corr where (gene1_id=$G3 or gene2_id=$G3) and clr_complete > 5 and clr_complete is not null union select gene2_id from corr where (gene1_id=$G3 or gene2_id=$G3) and clr_complete > 5 and clr_complete is not null)")"
echo "S10b=$(q "select count(*) from sample_gene where gene_id=$G3")"
echo "EXP10b_FIRST=$(q "select exp from sample_gene where gene_id=$G3 order by sample_id limit 1")"
