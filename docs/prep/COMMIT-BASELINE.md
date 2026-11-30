# Baseline commit before product coding (owner runs this; coordinator does not commit)

Why: `scripts/gate.sh <sub-task>` checks that the files a task changed are inside its `Owns:` paths. Today almost the whole repo is untracked, so every gate run reports "outside Owns". One baseline commit fixes that.

Prepared 30/11 by the coordinator:
- `.gitignore` extended: owner session logs (h1/h2h3/h4 JSON), vendor download cache, bench backups, bench copies of the MediaPipe wasm/model, two downloaded third-party pages.
- Scan of the files that would be committed (1,623 files, ~23 MB): no API-key/token/private-key patterns, no owner e-mail address.
- Wait until Kiro spec revision 3 has finished (`docs/evidence/raw/kiro/KIRO_vj-spec_revise3.status` exists) so the spec is in the baseline.

Suggested commands (review `git status` first):
```sh
git switch -c build/multimodal-vj
git add -A
git status --short | head -50     # check nothing private slipped in
git commit -m "chore: baseline before multimodal VJ build (spec, architecture v2, H4 bench, research)"
```
