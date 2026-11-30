---
inclusion: auto
name: evidence
description: Rules for claims, numbers, review findings and Kiro-usage evidence. Use when writing specs, reviews, reports, README or the submission write-up.
---
# Evidence discipline

- Every number in a spec, README or video script cites its source: paper (with n and baseline), spike result file, or a gate run in `docs/evidence/gates/`. Label measured vs estimated. Never invent numbers.
- Review findings use severity `block | concern | nit`. A `block` finding must state **location** (file:line or section), **evidence** (quoted), **trigger** (when it fails) and **consequence**. Findings without all four are downgraded to `concern`.
- "Done" means the gate ran and passed, not that an agent said so.
- The submission write-up describes only Kiro features that actually ran, citing `docs/evidence/` and `.kiro/specs/*/tasks.meta.json`.
