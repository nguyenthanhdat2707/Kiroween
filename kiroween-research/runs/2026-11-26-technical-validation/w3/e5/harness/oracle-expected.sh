#!/bin/sh
# E5 oracle (INSIDE run-isolated.sh): expected values by direct SQL on db/synergy.db, independent of app code.
# Selection rules and queries as pre-registered in w3/e5/oracle-preregistered.md. Output: KEY=VALUE lines.
D=db/synergy.db
q() { sqlite3 "$D" "$1"; }
G1=$(q "select min(p.gene_id) from promoter p where exists (select 1 from promoter_motif pm where pm.promoter_id=p.id)")
G2=$(q "select max(id) from gene where refseq_id is not null and refseq_id<>'' and orf_id is not null and orf_id<>''")
M1=$(q "select name from motif where id=(select min(motif_id) from promoter_motif)")
L1=$(q "select list_name from genelist_gene where list_name like 'coexp%' group by list_name having count(*)>=2 order by list_name limit 1")
echo "G1=$G1"; echo "G2=$G2"; echo "M1=$M1"; echo "L1=$L1"
echo "G1_ORF=$(q "select orf_id from gene where id=$G1")"
echo "G1_REFSEQ=$(q "select refseq_id from gene where id=$G1")"
echo "G1_DEF=$(q "select definition from gene where id=$G1")"
echo "N2=$(q "select count(*) from promoter_motif pm join promoter p on p.id=pm.promoter_id where p.gene_id=$G1")"
echo "PROM40=$(q "select substr(sequence,1,40) from promoter where gene_id=$G1")"
echo "G2_ORF=$(q "select orf_id from gene where id=$G2")"
echo "G2_REFSEQ=$(q "select refseq_id from gene where id=$G2")"
echo "N4=$(q "select count(*) from promoter_motif pm left join motif m on m.id=pm.motif_id join promoter p on p.id=pm.promoter_id join gene g on g.id=p.gene_id where m.name='$M1'")"
echo "U4=$(q "select count(distinct g.id) from promoter_motif pm left join motif m on m.id=pm.motif_id join promoter p on p.id=pm.promoter_id join gene g on g.id=p.gene_id where m.name='$M1'")"
S=sll01
echo "T5=$(q "select count(*) from gene")"
echo "F5=$(q "select count(*) from gene g left join operon_gene og on og.gene_id=g.id where g.id like '%$S%' or g.orf_id like '%$S%' or g.refseq_id like '%$S%' or g.symbol like '%$S%' or g.definition like '%$S%' or g.category like '%$S%' or g.tf like '%$S%'")"
echo "K7=$(q "select count(distinct gene_id) from genelist_gene where list_name='$L1'")"
echo "NODES7=$(q "select count(distinct g.id) from gene g where g.id in (select gene_id from genelist_gene where list_name='$L1')")"
echo "E7=$(q "select count(*) from corr where gene1_id in (select gene_id from genelist_gene where list_name='$L1') and gene2_id in (select gene_id from genelist_gene where list_name='$L1') and clr_complete > 5 and clr_complete is not null")"
echo "N8=$(q "select count(*) from (select gene1_id as g from corr where (gene1_id=$G1 or gene2_id=$G1) and clr_complete > 5 and clr_complete is not null union select gene2_id from corr where (gene1_id=$G1 or gene2_id=$G1) and clr_complete > 5 and clr_complete is not null)")"
echo "T9=$(q "select name from genelist" | grep -cE '[[:digit:]]+_[[:digit:]]+$')"
echo "A10=$(q "select count(*) from experiment_sample es left join sample s on s.id=es.sample_id left join experiment e on e.id=es.experiment_id")"
echo "S10=$(q "select count(*) from sample_gene where gene_id=$G1")"
