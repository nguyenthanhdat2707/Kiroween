# Task for Kiro — write the requirements spec for the Kiroween demo video

Owner decision 2026-12-03. You write a SPEC only. The owner reads and approves it, then agents debate the script.

## Do exactly this
Create ONE file: `.kiro/specs/demo-video/requirements.md`. Do not create or edit any other file. Do not write code, a script, a storyboard, a shot list, narration text or a creative concept. Do not render or edit video. Time target: 10 minutes. If a write fails, retry at most once, then write the reason into your reply instead of looping.

## Who does what (state this in the spec, do not change it)
- Codex and Antigravity (agy) produce the video (Remotion in `video/vocal-joystick-demo/`, AI animation, edit, render).
- The owner appears on camera and performs the live product demo.
- Claude Code and Kiro never make, edit or render any video. They write specs, research, review and prepare material.

## Read first (in this order)
1. `docs/video/CREATIVE-CONTEXT.md` — the owner's creative brief (Vietnamese). It is the source of intent. Sections 4 and 5 become acceptance criteria.
2. `docs/INTERACTION-FROZEN.md` — the final interaction table. Every on-screen demo action must trace to a row. **Do not propose, debate or change any gesture.**
3. `.kiro/steering/product.md`, `tech.md`, `structure.md`, `evidence.md` and `.kiro/steering/privacy.md`.
4. `kiroween-research/competition/rules.md` (video rule: public YouTube, under 3 minutes, shows the product running on the target device) and `docs/submission/DEVPOST.md`.
5. `docs/submission/VIDEO-SCRIPT.md` — **STALE.** It describes a voice-command interaction (`ah`/`ee`/`oo`) that was replaced by eye and head control. Do not reuse its content. List every contradiction between it and `docs/INTERACTION-FROZEN.md` under "Open questions".
6. `video/vocal-joystick-demo/CINEMATIC-EXPERIMENT.md` — an earlier experiment, not final.
7. Existing spec format: `.kiro/specs/vocal-joystick/requirements.md` (follow its EARS style and ID scheme).

Do not read credential paths (`~/.ssh`, `~/.aws`, `~/.kiro`, `~/.claude*`, `~/.codex`, `~/.gemini`, `~/.config`, `.env*`) and do not print environment variables.

## What the spec must contain
Write in English, EARS style ("THE Video SHALL …", "WHEN … THE Producer SHALL …"), IDs `DV1.1`, `DV1.2` …, each requirement with a one-line rationale and a **verification method** (`script` = a command can check it, `human` = the owner or a reviewer checks it, `evidence` = a file in `docs/` proves it).

Cover at least these groups:
1. **Submission constraints**: length under 3 minutes (cite the rule), public YouTube, product shown running on the target device, language of narration and captions.
2. **Truthfulness**: the demo is a real recording; no simulated or mocked feature; every number on screen cites a source in `docs/evidence/`; nothing implies a real person from third-party footage used the product; no invented testimonial; no synthetic voice or likeness of a real person.
3. **Demo content**: which implemented behaviours may appear, bound to rows of `docs/INTERACTION-FROZEN.md`; a traceability table requirement (on-screen action → frozen row → recorded take). Features not in the frozen table or not working in the current build must not appear.
4. **Role split**: owner-live segments vs agent-produced segments, and the rule that Claude and Kiro produce no video.
5. **Tone and dignity** (brief section 5): no pity framing, the product is a tool and not a saviour, depth without dragging, emotion without sentimentality.
6. **Pacing** (brief section 4): turn the six listed problems into measurable acceptance criteria. Where you need a number, mark it `PROPOSED — owner to confirm` and do not present it as fact.
7. **Third-party material**: a source log requirement (URL, rights holder, licence or terms, date accessed, permission status, attribution text). No clip in the final cut without a cleared status. Say what happens if nothing is cleared (fallback must not weaken requirement group 2).
8. **AI-generated material**: a disclosure log (tool, model, date, prompt reference), no real person's likeness, labelled as generated where it could be mistaken for documentary footage.
9. **Accessibility of the video itself**: captions (burned-in and a sidecar file), contrast and text size, no information carried by sound alone or colour alone, photosensitivity limit on flashing, key visuals understandable from narration. Use recognised guidance (WCAG 2.2 media criteria) and cite the criterion numbers you rely on.
10. **Audio**: layers listed in the brief section 2F, licence status of music and effects, a loudness target marked `PROPOSED`, intentional silence allowed.
11. **Deliverables and layout**: where files live (`video/vocal-joystick-demo/`, `docs/video/`), render settings (check what the existing project uses), final file naming, the script file location (`docs/video/`), and that the script is decided later by an agent debate and approved by the owner.
12. **Review gate**: list the checks (duration, resolution, caption file present, source log complete, claim-to-evidence table complete, no stale content from `VIDEO-SCRIPT.md`) and say which are scriptable. Do not write the scripts.

Also include:
- **Out of scope**: concept choice, script, storyboard, shot list, editing, scoring.
- **Traceability table**: brief section → requirement IDs.
- **Open questions for the owner** (Vietnamese is fine here): every decision you could not settle from the repo, each with the options you see and your recommendation. Examples to consider: narration language, whether the owner's face may be on camera, whether footage from VTV/BBC/PBS/AP can be licensed or only referenced, music source, how long the live demo segment is.

## Rules
- Evidence discipline from `.kiro/steering/evidence.md`: label every claim as confirmed (cite file), inferred or unknown. Never invent numbers.
- Do not silently replace anything the owner decided. If the repo contradicts the brief, say so in "Open questions".
- Reply when done with: the file path, the count of requirements, and the list of open questions. Nothing else.
