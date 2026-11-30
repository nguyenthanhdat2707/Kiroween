# Pre-registration — E3: K3 Candidate Search (Worker W2)

- **Date/Time:** 2026-11-26 12:01 +07:00
- **Experiment:** E3 — K3 candidate search (desk research only; no code downloaded or executed)
- **Time box:** 120 minutes

## Inclusion Criteria (all 8 required)

1. **Public source code** of the web application (not just data or static HTML export).
2. **Public data dump** (SQL dump, SQLite file, or CSV/fixture set that the app loads), downloadable without an account.
3. **Explicit licences for both** code and data (verbatim licence line + direct URL). "All rights reserved" or missing licence = excluded.
4. **Language:** PHP or Python (record exact version and framework, e.g. PHP 5.6 + CodeIgniter, Python 2.7 + Django 1.4).
5. **Database:** SQLite, or MySQL/PostgreSQL with a dump plausibly convertible to SQLite (document visible engine-specific features: stored procedures, full-text indexes, PostGIS, custom types, etc.).
6. **Dump size:** < 200 MB (verified from file metadata / HTTP Content-Length / repository or archive listing).
7. **Retired or unmaintained evidence:** project end date, archived repository, explicit "no longer maintained" / "retired" / "archived" notice, or clear end-of-life/old last commit year.
8. **No required live external API** for core functionality (note any optional or required external APIs).

## Seed Pools to Search

1. King's Digital Lab (KDL) GitHub organisation (`github.com/kingsdigitallab`) and project/archive list (`kdl.kcl.ac.uk`, KCL Research Data Repository / Figshare).
2. Endings Project (University of Victoria) project list and GitHub (`endings.uvic.ca`).
3. Digital Humanities (DH) project repositories and archived DH web apps on GitHub/GitLab (e.g., `github.com/digitalhumanities`, `github.com/CDH-Princeton`, `github.com/chnm`, `github.com/humlab`, `github.com/UCL-ARC`, `github.com/Oxford-e-Research-Centre`, `github.com/dariah-de`, `github.com/acdh-oeaw`, `github.com/dhlab-epfl`).
4. Zenodo / Figshare / university research-software archives containing archived PHP/Python research web apps + SQL/SQLite/CSV dumps.
5. Bioinformatics / scientific retired web databases (excluding FlyBase and TAIR, which are known to be too large).

## Kill Rule (pre-registered)

- If **≥ 1** candidate meets **all 8** criteria within the 120-minute time box → `status: "pass"`, `falsifier_triggered: false`.
- If **0** candidates meet all 8 criteria within the 120-minute time box → `status: "killed"`, `falsifier_triggered: true`.
- Do NOT relax any criterion to rescue K3. Near misses may be documented separately with the exact criterion failed.
