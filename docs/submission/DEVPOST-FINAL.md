# Unbound: Devpost answers (final draft, 2026-12-04)

How to use this file: each section is the text for one Devpost field. Paste it as is. Items marked **[YOU]** need a value only the owner has (URLs, personal answers). Every number cites a file in this repo, as `.kiro/steering/evidence.md` requires. Nothing here is claimed to be measured on a real microphone unless the source says so.

---

## 1. Elevator pitch (limit 200 characters)

```
Some hands can't hold a brush. Unbound lets them paint again: aim with your head, click with a blink or a word. A forgotten 2005 invention, back in your browser, private on your device.
```

---

## 2. About the project (Markdown, paste into the story box)

```markdown
## Inspiration

Some hands can no longer hold a brush. Illness, injury or age can take away the simplest gesture we have: drawing a line.

In 2005, researchers at the University of Washington imagined an answer. The **Vocal Joystick** let people move a cursor using only the sounds of their voice, and its sibling **VoiceDraw** (2007) let them paint with it. Then the project went quiet. Its engine was a C++ library tied to Windows XP, and today there is no maintained release you can run.

We wanted to bring it back, in a browser, with nothing to install. Then we tested it on ourselves.

After about **five minutes** of steering with sustained vowels, our throat was hoarse. Selecting buttons by holding still went wrong **10 times out of 13**. The technology worked: our 4-vowel classifier was right on **99.3%** of voiced frames. Using it was what hurt.

So Unbound does not only resurrect the Vocal Joystick. It fixes the thing that made it hard to live with: it spreads the effort across the head, the eyes and the voice, so no single part of the body gets tired.

## What it does

Unbound is a hands-free drawing app that runs in a browser tab. You open a page, allow the camera and microphone, and draw.

- **Your head is the brush.** A webcam tracks head pose and the pointer follows. A 15-second eye check learns which of your eyes you can close on purpose.
- **A held blink is a click.** Hold the right eye closed for half a second and a bar beside the cursor fills. Left eye is undo. Both eyes closed locks the pointer so you can rest your neck. If you cannot close one eye, resting the cursor on a button for about a second does the same job.
- **Your voice is optional, and it speaks two languages.** Say "circle", "color red", "undo", "fill" in English, or "hình tròn", "màu đỏ", "hoàn tác" in Vietnamese. Speech recognition runs on the device. The original Vocal Joystick idea survives too: short sounds you choose yourself ("ah", "ee", "oo") can trigger actions.
- **It draws like a friend who helps.** Lines, circles, rectangles and a pencil whose rough strokes snap to clean lines, circles and rectangles. A fill tool that closes small gaps. Erasers. Symmetry. Eight colours, four widths, undo and redo, and autosave. Halloween stamps (a ghost, a pumpkin) make a card possible in a minute.
- **Finished work can leave the app.** Export a PNG. Export an editable **`.excalidraw`** file, so a friend can open the drawing in Excalidraw, change single shapes or draw together in a live room. Or say "gửi bản vẽ" / "send drawing" and the picture is sent to a Telegram chat you set up, with a pop-up that confirms it arrived.
- **Private by design.** Camera frames, audio, face landmarks and voice models never leave the device. The face-tracking library normally posts usage statistics to a remote server. We self-host it and patch that logger out. The only request the app can make is the one you ask for: sending the finished picture to Telegram.

## How we built it

**A pure-TypeScript core.** Four packages with a strict one-way dependency order (`contracts` ← `dsp` ← `vision` ← `fusion`) hold all the maths with no browser APIs, so they can be tested without a browser. The web app is a thin layer of adapters around them: microphone worklet, camera, canvas, storage.

**Hearing a sound in the rain.** Our first live test happened during a rainstorm, and loudness alone was useless: the noise floor sat at −43.3 dBFS and an energy-only gate stayed open 54 to 60% of the time. A sound now counts only when independent checks agree. One is energy above an adaptive noise floor. Another is **voicing** from the YIN pitch detector, because rain has no pitch and a vowel does:

$$
d'(\tau) = \frac{d(\tau)}{\frac{1}{\tau}\sum_{j=1}^{\tau} d(j)}, \qquad d(\tau)=\sum_{i}\big(x_i - x_{i+\tau}\big)^2 ,
$$

with a frame accepted as voiced when $1-d'(\tau^\ast)\ge 0.82$. On synthetic tests white noise and rain-like impulses opened the gate in **0 of 40** windows, and vowels from 90 to 220 Hz opened it in **40 of 40**.

**A calm head pointer.** MediaPipe Face Landmarker gives a head pose. Yaw and pitch map to the canvas ($\pm 22^\circ$ covers the width), are smoothed by the One Euro filter

$$
f_c = f_{c,\min} + \beta\,\lvert \dot{\hat{x}} \rvert ,\qquad f_{c,\min}=0.5\ \text{Hz},\ \beta=0.05,
$$

and a small dead-band leash ignores the tremor of a resting head. Magnet targets and an auto-centring step keep the cursor from drifting off the canvas.

**Built with Kiro.** Kiro was the working method, not a decoration:

- **Spec mode** wrote and revised the requirements, design and task plan as our understanding changed, including a full pivot from voice-only to head-and-eye control after the hoarse-throat test.
- **Five steering files** (product, tech, structure, privacy, evidence) were read by every agent, Kiro and non-Kiro alike.
- **33 custom Kiro agents**, each limited to the folders it owns, reviewed specs, architecture and code. Their verdicts, including hard *blocks*, are kept in `docs/evidence/` and `docs/spec-debate/`.
- **Hooks** write every Kiro session into a ledger (421 events recorded).
- **Property-based tests** (fast-check) came from the correctness properties in the spec. A local quality gate marks a task done only when scope, tests and a Kiro code review agree.

Details and the failures are in the section on the technology requirement and in `docs/submission/KIRO-USAGE.md`.

## Challenges we ran into

- **The original idea hurt.** Sustained vowels made us hoarse in minutes. In test H1, 74.7% of scored frames were gated out because holding a steady vowel for four seconds was exhausting. We redesigned around the head and eyes and kept the voice for short commands.
- **Stopping is not choosing.** Our first rule selected a button whenever the pointer paused. People pause to think and breathe: in test H2 it gave 3 intended selections against 10 accidental ones in 11 trials. Nothing is selected now without a deliberate blink, word or sound.
- **Rain.** Background noise kept the microphone gate open more than half the time. Voicing checks fixed what loudness could not.
- **A privacy surprise.** The face-tracking library quietly posts usage statistics to a remote server, with no switch to turn it off. We vendored it, patched the logger out, and added a strict Content-Security-Policy and tests that count network requests.
- **Left and right are not what they seem.** On a mirrored webcam the "left eye" belongs to the user's right. The eye check measures which eye is which, and a settings button swaps them if a camera disagrees.
- **A gap in our own claim.** When we added Telegram sending, we had to open exactly one door in our "nothing leaves the browser" policy. We documented the change, restricted it to one named host and made it user-triggered, then rewrote our privacy claim to match.

## Accomplishments that we're proud of

- A browser-only, privacy-first revival of a research system that otherwise survives only in papers.
- An interaction model shaped by failures we measured on ourselves, not by guesses: a hoarse throat, misfires and rain.
- A drawing app a person can finish a real picture with, hands-free, and then share or keep editing in the tools their friends already use.
- A process where specs, reviews and tests are evidence, not decoration, and where we say plainly what did not work.

## What we learned

- **Accuracy is not usability.** A 99% classifier can still be unusable if it tires the person using it.
- **Every channel has a cost.** Voice costs your throat, head movement costs your neck, blinking costs your eyes, and holding still costs attention. Good design spreads the cost.
- **Old research is full of answers.** Clutching, pointer smoothing and pitch detection were solved decades ago. Our job was to find them and make them work together.
- **Write it down first.** Spec-driven work with Kiro let us change direction several times in a few days without losing track of why.

## What's next for Unbound

- Testing with people who actually draw this way, starting with users of existing head-tracking tools. We have not yet tested with any, and we make no clinical claims.
- Measuring on more real microphones and webcams. Our accuracy numbers come from recorded speech and a headless browser, not from a field study.
- A Fitts' law benchmark to compare with the 2009 Vocal Joystick study.
- Letting each person choose their own sounds, words and gestures, because every body is different.
```

---

## 3. Built with (tags, up to 25)

```
typescript, vite, mediapipe, web-audio-api, audioworklet, webassembly, vosk, html5-canvas, kiro, kiro-specs, kiro-steering, kiro-hooks, kiro-agents, property-based-testing, fast-check, vitest, playwright, accessibility, computer-vision, speech-recognition, signal-processing, excalidraw, telegram-bot-api, vercel
```

(24 tags. Drop `vercel` if you host elsewhere.)

---

## 4. "Try it out" links  **[YOU]**

- Live app: `<your deployed URL>`
- Source code: `https://github.com/nguyenthanhdat2707/Kiroween`
- Demo video: `<your YouTube URL>` (also goes in the video field)

---

## 5. Explain how your project meets the main technology requirement

(Kiro-focused answer. The same text, with a Vietnamese translation, is in `docs/submission/KIRO-TECH-REQUIREMENT.md`. The multi-agent story is in `MULTI-AGENT-EVIDENCE.md`.)

```
Unbound was built with Kiro CLI (kiro-cli 3.7.1, headless, Claude Sonnet 5.5 for hard work and Claude Haiku 5.5 for reviews) as its specification, review and test backbone. Every item below ran and left files in the repository.

1. SPEC MODE (.kiro/specs/vocal-joystick, .kiro/specs/demo-video)
What it does here: Kiro spec mode (requirements-first workflow) wrote the EARS requirements, a design with numbered correctness properties tagged "Validates: R..", and the task plan.
How we used it: 10 spec-mode runs (the draft and first revision, then 8 logged in runs.jsonl). The first draft had 12 requirements, 38 properties, 12 tasks. After a Kiro review and a debate it grew to 45 properties and 14 tasks. When our own live test showed voice-only steering made our throat hoarse in about five minutes, spec mode was re-run three times on 30 Nov to pivot the design to head, eye and voice control. The spec now has 25 requirements, 59 correctness properties and 22 tasks (requirements 77 KB, design 96 KB, tasks 52 KB). A second spec holds the requirements for the demo video.
Value: we could change direction several times in the first two days and keep every requirement traceable to a test.

2. STEERING (.kiro/steering, 5 files)
product.md, tech.md and structure.md load always; evidence.md loads automatically; privacy.md loads only when files under apps/ or packages/ are touched.
Problem solved: several agents worked at once and each needed the same rules. structure.md is an ownership matrix (implementers never edit tests; the test builder never edits src). privacy.md says audio and camera data never leave the browser. evidence.md says every number must cite a source and "done" means the gate ran.
Value: tests, not the author, certify the code, and the numbers in this submission cite files.

3. CUSTOM AGENTS (.kiro/agents, 33 JSON files; at least 20 have recorded runs)
Each agent sets a model, a prompt, a tool list, includeMcpJson: false and permission rules. They deny reading credential paths (~/.ssh, ~/.aws, ~/.kiro, .env files, keys), allow writes only to the folders the agent owns, and allow only listed shell commands.
- vj-test-builder: the only agent allowed to write tests. 36 of our 56 recorded headless Kiro runs.
- vj-spec-review, vj-arch-review, vj-code-review: read-only reviewers that return block / concern / nit findings as JSON.
- vj-debate-a11y and vj-debate-judge (debate seats), vj-product-a11y and vj-product-judge (product critique), vj-h4-builder (throw-away bench we used for live tests), vj-research-verify, and evidence-auditor-k2 with two sub-agents on different models.
Value: a reviewer could not change code, the test builder could not touch src, and no agent could read secrets.

4. HOOKS (.kiro/hooks, 3 files)
SessionStart and Stop append one record per session to docs/evidence/kiro-ledger.jsonl. SubagentStop runs fast tests after a Kiro sub-agent finishes. PostFileSave runs a TypeScript check after Kiro edits a .ts file.
We probed 14 candidate trigger names on the CLI; 7 fire, and we use four of them.
Evidence: the ledger holds 423 events (143 SessionStart, 243 Stop, 37 SubagentStop) across 153 sessions from 29 Nov to 4 Dec. The typecheck hook is configured but leaves no log, so we cannot show it firing.
Value: an audit trail of Kiro use that this write-up can cite.

5. PROPERTY-BASED TESTING
Kiro spec mode derives correctness properties from the requirements; in a first spike it produced 20 from a scratch spec in the CLI. For Unbound, the test builder turned them into fast-check tests with fixed seeds (for example 20261129). 85 test files use fast-check, 54 test files carry "Validates: R.." tags, and 29 distinct property numbers are cited in tests.
Value: requirement-to-test traceability. Not used: Kiro's built-in tasks.meta.json property-test result tracking, which we only saw in the spike.

6. KIRO CODE REVIEW IN OUR QUALITY GATE (scripts/gate.sh)
The gate checks that changed files stay inside the task's Owns list, that paired tests exist, typecheck, tests and a browser run, then calls kiro-cli with the vj-code-review agent. Verdicts are in docs/evidence/gates (36 files) and docs/evidence/reviews (9 reviews: 5 block, 4 pass).
Real catches:
- Task 4.2 review blocked a bug the tests missed: the fusion factory never received the mouth profile, so every "ah" would be rejected as "no mouth". The tests covered only the inner function. We fixed it and added a factory-level test.
- Spec reviews blocked three drafts. Among the findings: thresholds with no source, requirements that could pass on a proxy, tasks calling functions the design never defined, two contradictory Fitts-law formulas, and a test-only hook leaking into the Day-2 slice.
- The architecture review blocked our architecture document twice (9 findings, then 15), including a frame type with no receipt timestamp that would have hidden most DSP processing time.
- A cheap Haiku reviewer was enough: in the spike it found real defects in a design at a small fraction of Sonnet's cost.

NOT USED: MCP servers and Powers (our agents set includeMcpJson: false and the workspace has no MCP config), and the Kiro IDE (everything ran on the CLI).

LIMITS: of 36 gate runs only 1 ended READY; later features shipped through live testing, typecheck and unit tests. Spec mode missed our size target every time (120 to 144 KB against 90 KB). In the last two days the Telegram sender, Excalidraw export and voice command were written in a Kiro CLI session, with vj-test-builder writing their tests.

Evidence: .kiro/ (agents, hooks, specs, steering), docs/evidence/ (runs.jsonl, kiro-ledger.jsonl, gates, reviews), docs/spec-debate/, docs/submission/KIRO-USAGE.md.
```

---

## 6. Disclose pre-existing code or work

```
Everything in apps/web/src and packages/*/src was written during the hackathon. The repository started on 2026-11-21 with research notes and spikes (kiroween-research/, not part of the app); the first commit of product code is dated 2026-11-30.

Used, not written by us:
- Vite, TypeScript, Vitest, fast-check, Playwright (standard tooling).
- @mediapipe/tasks-vision 1.2.3 (Apache-2.0), vendored under apps/web/public/vendor/ with one documented local patch that removes its usage logger (apps/web/public/vendor/ PROVENANCE, tools/vision-patch/).
- vosk-browser 0.0.8 and the models vosk-model-small-vn-0.4 and vosk-model-small-en-us-0.15 (Apache-2.0), self-hosted and fetched from our own origin by scripts/fetch-vosk.sh. They are not committed to git.
- The Hillenbrand (1995) vowel dataset, used only for offline accuracy tests.

Re-implemented from published descriptions, with credit comments (packages/vj-dsp/src/credits.ts), not copied: ideas from Tokk, Meyda, Tracky Mouse, Project Gameface, Excalidraw's history model and the One Euro filter paper (Casiez et al., 2012). The 2005-2011 University of Washington Vocal Joystick code is not available and was not used; we worked from the published papers.

No starter template or boilerplate kit was used.
```

---

## 7. Testing instructions for judges (only judges and Devpost see this)

```
No account or credentials are needed. Use desktop Chrome. Allow the camera and microphone when asked; nothing is uploaded.

60-SECOND PATH
1. Open the live app and press the start button in the middle of the screen (the first load downloads the speech model, about 5 to 10 seconds).
2. Look at the centre of the screen for 1 second, then turn your head to the right once. This sets the pointer direction.
3. Eye check (about 15 seconds): follow the four on-screen steps. If you cannot close one eye on purpose, the app switches to "hold the pointer on a button for about a second" to click.
4. Click a tool (Hold the RIGHT eye closed until the bar fills, or rest the pointer on the button), then click on the canvas, move your head, click again to draw a line or circle. The left eye (or the Undo button) undoes.
5. Optional voice: say "circle", "color red", "undo" (English) or "hình tròn", "màu đỏ", "hoàn tác" (Vietnamese).
6. Settings: close both eyes firmly twice, or press the Settings control. From there: Export PNG, Export Excalidraw (editable file for excalidraw.com), Send drawing.

BUILDING FROM SOURCE: `npm ci`, then `scripts/fetch-vosk.sh` (downloads the Vietnamese and English speech models, about 34 MB and 40 MB; they are not committed to git), then `npm run dev -w @vj/web` or `npm run build -w @vj/web`.

NO WEBCAM OR MICROPHONE? You can still click the toolbar with a mouse, and the repository's test suite covers the logic without hardware: `npm ci && npm run typecheck -w @vj/web && npx vitest run` (in apps/web). The Playwright browser tests use Chromium's fake microphone.

TELEGRAM SENDING is optional and needs a bot token of your own, so judges can skip it. Everything else works with no setup.

WHAT IS NOT CLAIMED: this is not a medical device and makes no clinical claims. Accuracy numbers in the write-up come from recorded speech and a headless browser; we have not yet run a study on a real-microphone population.
```

---

## 8. Other fields

| Field | Suggested answer |
|---|---|
| Category | **Resurrection** (a 2005 research system brought back) |
| Public GitHub repo URL | `https://github.com/nguyenthanhdat2707/Kiroween`. Before submitting: push all local work, check the repo is public, shows the MIT license in About, and `.kiro/` is at the root (it is tracked and not ignored). |
| Were you registered for Kiroween 2025? | **[YOU]** answer truthfully. Devpost verifies it. |
| Submitter type | **[YOU]** (Individual / Team / Organization) |
| Employee of AWS? | **No** ("Yes" disqualifies) |
| How much did this hackathon help you develop new skills? | **[YOU]** a personal rating |
| How likely are you to use Kiro again? | **[YOU]** a personal rating |
| Country, age and eligibility checkboxes | **[YOU]** |
| Bonus prizes | Only enter a bonus if you can give every item it asks for. Kiro Crew does not apply (no Kiro Crew app). Social Blitz needs a post starting with `#KiroweenHackathon26`. The Blog prize needs a public blog post about Kiro published during the submission period. Startup and Best Student need personal details. |

## 9. Before you press Submit

1. `git add -A && git commit && git push`. About 120 local files, including the Telegram, Excalidraw, voice-command and icon work, were not yet committed when this was written.
2. Deploy the app and confirm the public URL works in a clean Chrome profile.
3. Set the YouTube video to **Public** and keep it under 3 minutes. Show the app working and show Kiro (specs, agents, hooks, gate) in the video.
4. After the deadline (Dec 4, 2:00 PM PT = Dec 5, 05:00 Vietnam time) change nothing in the repo, app or video.
5. Update the older claims that now contradict the app: `docs/submission/DEVPOST.md` and `SUMMARY-VI.md` still say `connect-src 'self' blob:` and that no request leaves the origin. The CSP now also allows `https://api.telegram.org`, only for the optional send (see `docs/spec-debate/TELEGRAM-SEND.md`). The text above already says this.
