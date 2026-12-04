VERDICT: READY WITH FIXES

Counts: block 3 · concern 11 · nit 5

Audit of `docs/video/SCRIPT.md` (80 lines). Read-only checks run: `ls`, `wc -l`, `grep`, reading gate JSON. Nothing existing was edited.

---

## Findings: block

### B1. S7 shows the one READY gate and hides the later NOT_READY run of the same task
- **Location:** S7 on-screen text `Gate task 22.1: READY.`; claim table row "Gate task 22.1: READY."
- **Evidence:** `ls docs/evidence/gates` lists four runs for 22.1: `20261202T000158` NOT_READY (unit_property, browser_harness fail), `20261202T004531` NOT_READY (scope fail), `20261202T005428` READY, `20261202T063313` NOT_READY (browser_harness fail). The script names the third. Across all 30 gate files, 29 say `NOT_READY` and exactly 1 says `READY`. The READY file has `"dirty_tree": true`. In `tasks.md` line 246 task 22.1 is still unchecked: `- [ ] 22.1 Project document, store, load and autosave [impl]`.
- **Trigger:** a judge opens `docs/evidence/gates/` (the repo is public per F1/F3) or the owner lists the folder on camera.
- **Consequence:** the caption presents the latest state of 22.1 as passing when the newest run failed. This breaks `evidence.md` ("Done means the gate ran and passed"). It also hurts the Technological Implementation score if a judge notices. The file is also about save/autosave, not the head-and-eye interaction the viewer just watched.
- **Fix (keeps owner decisions):** keep the Kiro beat, but drop "READY" as a headline. Either (a) record day: re-run `scripts/gate.sh` on a task whose newest run is READY and show that file with its timestamp, or (b) show the real directory listing and the real verdict lines, so the viewer sees an honest mix. Caption: `Gate verdict files: docs/evidence/gates/`. Never caption a single READY while a later run fails.

### B2. S1 action list is not achievable as written ("Back" and "Fill" need something to act on)
- **Location:** S1 image column and owner placeholder spec: "Point, Click, Back, choose Colour, choose Fill ... in that order."
- **Evidence:** `INTERACTION-FROZEN.md`, Back row: "drops a draft if one is open, otherwise undoes the last shape". Fill row: "choose Tô màu, then click inside a region to fill it ... A leak > 50% of inked canvas warns". S1 says "Only actions confirmed working" and the final frame must be "the final filled region". No step draws a shape. On an empty canvas Back has nothing to undo and Fill has no closed region.
- **Trigger:** owner records S1 exactly in the listed order on a fresh canvas.
- **Consequence:** the cold open either shows nothing happening for Back and Fill, or the owner improvises an unlisted drawing step. Both break the "frozen verbs only, real result" rule and waste the 14-second hook.
- **Fix:** keep the five caption words but let the real action sequence include the frozen drawing needed for each one. For example: Click (Tool Tròn, then two clicks make a circle) → Back (undo it, canvas empties) → Click again to redraw → Colour → Fill. Five on-screen words stay; the mouse does only frozen "click" verbs. Say in the owner spec that a shape must exist before Back and Fill.

### B3. S6 claim "driven by head and eyes" has no support in the cited source, and the lineage line is only partly supported
- **Location:** S6 text and claim-table rows 5–6; source note on screen `Source: docs/interaction-research/BAO-CAO.md`.
- **Evidence:** `grep -c "vocal joystick" BAO-CAO.md` = 2. Line 41: `vẽ đường tròn 155 s, so với 49 s bằng Vocal Joystick | Harada 2006`. Line 163: `Nguồn gốc UW Vocal Joystick; hiệu chỉnh trực tiếp` (a video-plan row, not a statement of what the research did). Line 25: "dòng nghiên cứu mà dự án hồi sinh". No line mentions Windows XP or "explored voice-driven cursor control" in those words. BAO-CAO is a voice-design report (the 4 sounds, loudness, dwell). It contains no statement that this build is driven by head and eyes. That comes from `INTERACTION-FROZEN.md`, which the on-screen source note does not name. The claim table's "sections 1–3 and source descriptions" is a loose pointer, not a quote.
- **Trigger:** a judge or the evidence rule asks "show me where the source says this".
- **Consequence:** the on-screen source note points to a file that does not support half of what the card says. `product.md` supports it better: "resurrects the University of Washington *Vocal Joystick* (Bilmes et al., 2005–2011; a C++ engine tied to Windows XP...)".
- **Fix:** keep the two-line card. Change the source note to `Sources: docs/interaction-research/BAO-CAO.md (Bilmes 2005; Harada 2006, 2007, 2009); docs/INTERACTION-FROZEN.md`. Replace "explored voice-driven cursor control" with the safer `built a voice-controlled cursor (Bilmes 2005)`, since BAO-CAO line 38 cites Bilmes 2005 for the engine and line 41 shows Vocal Joystick being a voice cursor. Fix the claim table to quote lines 38, 41 and `INTERACTION-FROZEN.md` Point/Click/Back rows.

---

## Findings: concern

### C1. The "why it must exist" and "who it is for" answers are the weakest part of the film
See section 5. The script has one line of motivation ("Creative tools assume a hand on a mouse.") and never names a person, a barrier or a stake. The only place "for whom" appears is the disclosure that the demonstrator is simulating. A first-time viewer learns what the tool is called and that it was used without hands, not who needs it or why it matters. This is the brief's own weak point (§4: "Chưa thể hiện rõ lý do sản phẩm cần tồn tại"). Fix in section 6.

### C2. Header counts do not match the table
- **Evidence:** header says "Owner-recorded scenes: 4, including one optional" and "Codex-only scenes: 4". The table has Owner = S1, S2, S3, S4, S5 (5, with S4 optional) and Codex = S6, S7, S8 (3). The "4" for Codex is explained as "two graphic cards, Resurrection card, and real Kiro file capture", which is a list of four things over three scenes.
- **Consequence:** Codex reads "4 Codex-only scenes" and looks for a fourth that does not exist. Fix: `Owner-recorded scenes: 5 (S4 optional). Codex-only scenes: 3 (S6, S7, S8).`

### C3. S5 is the "peak" but is a 16-second silent hold of a card that has not been introduced
- **Evidence:** S5: "Music stops on entry. Room tone, then silence around any owner line" and the voice line is a placeholder. The caption has two alternates, one of which is `A first card, made hands-free.`
- **Consequence:** this is a quiet moment, not an emotional peak. It depends on a line the owner may not record. "A first card" is an unsupported claim (nothing in the repo says it is a first), and "hands-free" is correct only if the take used head and eyes only.
- **Fix:** see section 6. Drop "A first"; caption `Made with head and eyes.` only.

### C4. S3 is 48 seconds with no voice-over, no changing music and a set of tiny captions
- **Evidence:** S3 voice-over "none"; music "Pulse returns softly ... No tempo increase"; labels `Choose a shape. Place two points. Undo. Choose a colour. Fill.` appear one at a time.
- **Consequence:** by the numbered list, the take is about 14 deliberate eye or dwell clicks (tool, 2 points, tool, 2 points, tool, down, up, undo, colour, fill tool, fill click). Each needs point → hold 0.5 s → open eye. A first-time viewer sees slow cursor movement for 48 s with no stated stake. The brief's complaint was pace.
- **Fix:** keep the uncut rule. Add one owner voice line at the start of S3 and one at the undo moment, in the owner's own words (placeholder, not invented). If no voice, add two quiet captions that state what is at stake (see section 6). No speed-up.

### C5. Take sequence has two sequencing risks under the frozen table
- **Evidence:** step 4 uses Pencil. `INTERACTION-FROZEN.md` row B: "Pencil pen-up recognizes confident lines, circles ... First undo of a correction restores the raw stroke; next undo removes it." Step 5 then does one left-eye Back. If the pencil mark is auto-corrected into a line, the first Back restores the raw stroke and does not remove it. Step 7: Fill needs a closed region; step 2 (line) and step 4 (short mark) do not make one, so only the circle from step 3 works.
- **Consequence:** the "undo" the script calls "a genuine mistake and its undo" may look like nothing happened, or the pencil step may change the pencil mark behind the viewer's back.
- **Fix:** put the undo directly after a Circle or Line (no auto-correction), or state in the owner spec that a first Back after a pencil stroke restores the raw stroke and a second removes it. Name the circle as the fill target.

### C6. Tool-then-click behaviour in step 1 is described as holding "until the bar fills", which differs from the frozen click row
- **Evidence:** step 1: "select it by holding the right eye closed until the bar fills (0.5 s)". Frozen Click row says hold the right eye "until the bar beside the cursor is full (0.5 s); open the eye before the next click". Fine. But step 2 "Point to the first canvas point and click ... move the head to the second point and click to finish the line" omits that the eye must open between clicks and that an eye-side swap is the default ("swapped by default unless the eye check measured it").
- **Consequence:** the owner may close the wrong eye on camera and record a mismatch. The "What could go wrong" list mentions the eye side, but the numbered list does not say "run the eye check before recording".
- **Fix:** add as step 0 (not on camera): run the eye check; confirm Right = click, Left = Back on this laptop.

### C7. UI language on screen is Vietnamese and the script is English
- **Evidence:** frozen table button names are Vietnamese: `Đường · Tròn · Chữ nhật · Bút chì · Hoàn tác/Hủy · Tô màu`. The script's captions say `Line, Circle, Pencil, Undo, Fill` and S1's "Back", "Colour".
- **Consequence:** an English-speaking judge sees one set of words on the captions and a different language on the controls. Unclear whether an English UI exists. Not verified in the script.
- **Fix:** owner confirms on record day whether the UI can show English labels. If not, keep captions as translation and add a one-line note `Interface labels are in Vietnamese.` in the end card or first lower third.

### C8. Kiro-usage coverage is thin for the "Technological Implementation" criterion
- **Evidence:** S7 is 20 seconds, no voice-over, text `Specs. Steering. Agents. Hooks.` / `Ledger lines: [READ LIVE]` / `Gate task 22.1: READY.` Verified paths exist: `.kiro/specs` (`demo-video`, `vocal-joystick`), `.kiro/steering` (`evidence, privacy, product, structure, tech`), `.kiro/agents` (33 JSON files), `.kiro/hooks` (3 JSON files), `docs/evidence/kiro-ledger.jsonl` = 317 lines now, `docs/evidence/reviews` = 12 files. The script's claim table says "316", the file now has 317, so `[READ LIVE]` is right.
- **Consequence:** the viewer sees filenames, not why this is Kiro. A line count of a log (317) means nothing to a first-time viewer. No spec-to-task-to-gate chain is shown.
- **Fix:** show one chain with real files: a requirement ID in `.kiro/specs/vocal-joystick/requirements.md` → its task in `tasks.md` → its gate file (see B1). Caption: `Spec → task → gate. Every verdict is a file.` State what the ledger records only after reading its schema (it logs hook events such as `SubagentStop`).

### C9. S4 and S5 order is redundant and implies a recipient
- **Evidence:** S4 "a real person who has expressly agreed receives or looks at the finished card". S5 then shows the card again. Prior planning (BAO-CAO line 163) favoured a Halloween card "có người nhận".
- **Consequence:** showing the card in S4 spoils the S5 reveal. If a third person appears, the viewer may infer they are a user, a recipient or a family member, which F7/F4 forbid implying.
- **Fix:** if kept, S4 goes before the card is shown fully and never shows a face reacting to a gift. Caption must not say "for". Cut rule in section 8.

### C10. Halloween and Kiroween identity is absent
- **Evidence:** `grep -n -i halloween docs/video/SCRIPT.md` returns nothing. `product.md`: "Halloween theme at WCAG AA with the Resurrection header" and "Demo: a Halloween card (D-21)".
- **Consequence:** the film never says it is a Kiroween Resurrection entry or shows the Halloween theme, which the judges rate under Design and Idea. The Resurrection card (S6) is the only place the category appears, and the word "Resurrection" is not on it.
- **Fix:** the real app already has the theme; no new content is needed. Put `Resurrection` in the S8 end card and let the finished card be the theme as recorded. Do not add a Halloween scene.

### C11. Accessibility of the video itself is not specified
- **Evidence:** `grep -n -i -E "flash|caption|subtitle|contrast"` finds only the Codex checklist line "readable over the footage" and S6 "high contrast". No caption file, no min size, no safe-area rule, no flashing rule, no mention of captioning the owner's voice line.
- **Consequence:** a film about access fails its own subject if the captions are hard to read or the voice line has no text. Eye-control demos also have a progress bar and a tone (lock), which are sound cues with no caption.
- **Fix:** add to the Codex checklist: all spoken words also on screen as captions; caption text contrast ≥ 4.5:1 on a darkened backing; minimum caption height 4% of frame; no flashing above 3 per second; every sound cue that carries meaning (lock tone) gets a text label.

---

## Findings: nit

- **N1.** S1 and S2 both show `Creative tools assume a hand on a mouse.` (S1 on black, S2 at left). Repeats within 8 seconds. Keep it once, in S1.
- **N2.** S2 transition says "Cut from black; straight cut to S3", and S1 ends "cut to black ... one beat of silence". Fine, but S1's "five quick cuts ... roughly two seconds each" = about 10 s, leaving about 4 s for the hold, black, silence and the mission line. Tight; set exact: 5 × 2 s + 1 s hold + 1 s black + 2 s line = 14 s.
- **N3.** S6 holds 17 seconds for two sentences of about 26 words. Reading time is about 8 seconds. Shorten to 12 s and give the 5 s to S5 or S3.
- **N4.** S8: "[VERIFIED PROJECT URL]" has no source in the script. Acceptable as a placeholder, but add the Devpost/GitHub URL to the record-day checklist, not only the Codex list.
- **N5.** Music: S1 "pulse enters on first click", S3 "returns softly", S7 "may enter". Three entrances of a self-made pulse with no cue sheet. Add one line: single file, fades by scene, owner-made or licence recorded.

---

## 1. Frozen-table check

| Scene / action | Frozen row | Status |
|---|---|---|
| S1 Point (mouse to a control) | Point, mouse column | frozen |
| S1 Click | Click, mouse column "click" | frozen |
| S1 Back | Back, mouse column "button" (Hoàn tác/Hủy) | frozen; needs something to undo (B2) |
| S1 choose a colour | Colour, mouse "click" (8 colours) | frozen |
| S1 choose Fill | Tô màu, mouse "click" | frozen; needs a closed region (B2) |
| S2 simulated hands-free statement | not an action | n/a |
| S3 step 1 select Line with right-eye hold | Click (right eye 0.5 s); Tools row | frozen |
| S3 step 2 two points of line | Two-point shapes row | frozen |
| S3 step 3 Circle two points | Two-point shapes row | frozen |
| S3 step 4 Pencil down / move / up | Pencil row; auto-correction row B applies | frozen; side effect on undo (C5) |
| S3 step 5 left-eye Back | Back row | frozen; behaviour differs with and without draft and after auto-correction (C5) |
| S3 step 6 preset colour | Colour row | frozen |
| S3 step 7 Fill, click inside region | Tô màu row; leak warning at > 50% | frozen; needs closed region |
| S3 step 8 hold card visible | not an action | n/a |
| S5/S6/S7/S8 | no demo actions | n/a |

Nothing in the script is NOT FROZEN. The captions `Choose a shape. Place two points. Undo. Choose a colour. Fill.` match frozen verbs. Order issues are in B2, C5, C6.

## 2. Claim-to-evidence check

| Claim | Result |
|---|---|
| "Developer demonstration — simulating hands-free use." | Supported: `product.md` "The demo user is the developer simulating that use" and F4. |
| "Creative tools assume a hand on a mouse." | Framed as design argument. `CREATIVE-CONTEXT.md` §1 says the product helps people with limited hand movement; it does not say tools assume a mouse. `INTERACTION-FROZEN.md` has a mouse column, which shows the product supports mouse, not that tools assume one. Supported as opinion only; acceptable if it stays unattributed. |
| "Made with head and eyes." | Supported by frozen Point/Click rows, only if the take used no mouse and no voice. |
| UW / Vocal Joystick lines | Partly supported (B3). |
| `Specs. Steering. Agents. Hooks.` | All four directories exist (listed above). |
| `Ledger lines` | File exists, 317 lines at audit time. |
| `Gate task 22.1: READY.` | File `20261202T005428-22.1.json` exists and contains `"verdict": "READY"`, but see B1. |
| `Vocal Joystick Web` | Supported by `product.md` heading. |
| Project URL | No source. Placeholder. |

## 3. Arithmetic

Scene durations: 14 + 8 + 48 + 8 + 16 + 17 + 20 + 8 = **139 s = 2:19**. Correct.
Timecodes: S1 0:00–0:14 (14), S2 0:14–0:22 (8), S3 0:22–1:10 (48), S4 1:10–1:18 (8), S5 1:18–1:34 (16), S6 1:34–1:51 (17), S7 1:51–2:11 (20), S8 2:11–2:19 (8). All correct.
Fallback without S4: S5 1:10–1:26, S6 1:26–1:43, S7 1:43–2:03, S8 2:03–2:11 = 131 s. Correct.
Take length: list says 45–50 s, scene is 48 s. Consistent.
Mismatch: header scene counts (C2). Runtime is 31 s under the F1 target of 2:50, so there is room for the fixes in section 6.

## 4. Truthfulness and dignity (F4, F6, F7, F9)

- **Disability implication:** the disclosure appears in S2, S3 (persistent), S8. Good. S2's brief ("sits naturally, hands resting, no performance of distress") is right. The risk is the hands-at-rest framing in a split frame beside an app named for people who cannot use their hands. Keep the disclosure on screen in S2 from frame one, not after.
- **Third-party use:** S4 (C9) is the only risk. The script says "no product-use implication for a third party". Keep, and add "no caption that names a relationship".
- **Cure / save:** none found. "A first card, made hands-free" is not salvation language but is an unsupported "first" (C3).
- **Composited or simulated behaviour:** none. S3 "no cursor replacement", S7 "no animated fake terminal". Good.
- **Invented numbers, quotes, people:** none. The one live number is left as `[READ LIVE]`.
- **Selective evidence:** B1 is the only case that approaches misleading the viewer.

## 5. Brief questions

| Question | Answered? | Where | Clear to a first-time viewer? |
|---|---|---|---|
| Who it is for | Barely. Only by the disclosure (S2/S3/S8) and the mission line. Nobody is named. | S1, S2 | **No. Weakest.** The viewer cannot tell it is for people with limited hand movement; the script avoids saying so, to avoid implying the demonstrator has a disability. |
| What barrier | One sentence: "Creative tools assume a hand on a mouse." | S1/S2 | Partly. Abstract. The mouse montage shows the mouse, not the barrier. |
| Why it must exist | Not answered. | none | No. |
| How it solves it | Shown by S3 demo. | S3 | Yes for what happens. Not for why head and eyes. |
| How it really works | Captions name actions only. No explanation of 0.5 s hold, tone, or on-device processing. | S3 | Partly; the visible progress bar helps. |
| Value | Implicit (a finished card). | S5 | Weak. |
| Long-term mission | Not answered. | none | No. |

Bluntly: the film answers "what" and "how" and skips "who" and "why". The weakest single item is **why it must exist**, followed by **who it is for**. A judge reading F3's "Potential Impact" criterion has nothing to score.

## 6. Pace and emotion

- **Bored or confused:** (a) S3 minutes 0:22–1:10 with no stake stated; (b) S5 16 s silent card; (c) S6 17 s of reading; (d) S7 20 s of file names. About 61 of 139 seconds are quiet text or silent hold.
- **Emotional peak:** there is none, only a quiet moment. S5 depends on an optional owner voice line and a card the viewer has not been given a reason to care about.
- **Human connection:** thin. By design the script cannot name a person. It uses the owner's face and the real undo, which is truthful, but nothing in the film says that a real person's hands might be the barrier.
- **Plainly:** this is a clean, honest product demo, not yet a film with an emotional spine.
- **Smallest honest fix using only true material (no new invented person, quote or number):**
  1. In S1, after the mouse rhythm, add one owner-recorded line in the owner's own words, on camera or as voice, about why he built this (placeholder; owner writes it). If the owner records none, use a caption only from files: `Built on research from the University of Washington.` (supported by `product.md`).
  2. Make the real undo the emotional beat. It is the one true "mistake and recovery" moment. Slow nothing; let the left-eye bar fill, then cut to the canvas after Back, with silence on the tone. Caption: `Back.`
  3. Move the S6 research card before S3 (about 8 s: the idea existed on a voice-only engine, "no maintained release today" per `product.md`, then "this build uses head and eyes"). This answers "why it must exist" with a true fact and gives S3 a stake.
  4. Cut S6 to about 12 s and spend the saved time on S5 so the finished card has a beat before the end.
  These keep the owner's decisions: the S1 hook, the single uncut take, the silent peak, and the disclosure.

## 7. Producibility tomorrow

- **S6 (producible now):** text and timing are complete. Missing: font family, caption safe area, exact background colour. Codex can choose; say so.
- **S7:** producible once record day gives real output. Missing: which terminal, window size, how long each of the four file lists stays on screen (script says "four fast file-list cuts" in about 8 s?), and which real READY file (B1).
- **S8:** producible. URL is a placeholder.
- **Table readability:** the main table has 14 columns, and cells such as S3 "Exact image and camera framing" run over 50 words. In a text editor or Markdown preview this scrolls sideways and is hard to read. Restructure into one block per scene with the 14 fields as a short list (keep the 6-line summary and the table of just ID · timecode · duration · owner · status as an index). Content stays the same.
- **Ambiguous:** "Pulse" music has no source; "restrained, self-made or properly licensed" leaves Codex to choose. Add a licence-recorded rule.

## 8. Missing

- **Video accessibility:** see C11.
- **Kiro usage coverage:** see C8 and B1.
- **Rule for cutting optional scenes:** present for S4 only (re-timed alternates). Missing: what happens if S5's voice line is absent (covered by silence), if S3 loses steps (the 45–50 s take length rule has no fallback; with three steps dropped the take is under 30 s, leaving the film at about 1:50 with no stated minimum), and if the Kiro gate fix (B1) changes S7's length. Add: `Minimum take 25 s; below that, re-record. Minimum film 1:45.`
- **A record-day pre-flight list** (eye check, camera position, window layout, Vietnamese labels, empty canvas, theme on) so the take is not wasted.
- **Audio description for blind viewers:** not specified; optional, but the film is silent in S3 and S5.

---

## What is strong and should not be touched

- The disclosure `Developer demonstration — simulating hands-free use.` on S2, S3 and S8, and the rule that the film never implies the demonstrator has a disability.
- One uncut real take with the numbered drop-flag list, no speed-up, no cursor replacement, real undo kept visible.
- The silent peak with music stopping on entry, and the refusal to invent a recipient, reaction, quote or testimonial.
- `[READ LIVE]` for the ledger count, with a note not to hard-code it.
- The claim-to-evidence table and the "What could go wrong on record day" list.
- The scene arithmetic (139 s and 131 s) and the S4 alternate timecodes.
- Real file captures with "Do not fabricate terminal output".
