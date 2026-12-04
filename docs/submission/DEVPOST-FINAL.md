# Ghostbrush: Devpost answers (final draft, 2026-12-04)

How to use this file: each section is the text for one Devpost field. Paste it as is. Items marked **[YOU]** need a value only the owner has (URLs, personal answers). Every number cites a file in this repo, as `.kiro/steering/evidence.md` requires. Nothing here is claimed to be measured on a real microphone unless the source says so.

---

## 1. Elevator pitch (limit 200 characters)

```
Some hands can't hold a brush. Ghostbrush lets them paint again: aim with your head, click with a blink or a word. A forgotten 2005 invention, back in your browser, private on your device.
```

---

## 2. About the project (Markdown, paste into the story box)

```markdown
## Inspiration

Some hands can no longer hold a brush. Illness, injury or age can take away the simplest gesture we have: drawing a line.

In 2005, researchers at the University of Washington imagined an answer. The **Vocal Joystick** let people move a cursor using only the sounds of their voice, and its sibling **VoiceDraw** (2007) let them paint with it. Then the project went quiet. Its engine was a C++ library tied to Windows XP, and today there is no maintained release you can run.

We wanted to bring it back, in a browser, with nothing to install. Then we tested it on ourselves.

After about **five minutes** of steering with sustained vowels, our throat was hoarse. Selecting buttons by holding still went wrong **10 times out of 13**. The technology worked: our 4-vowel classifier was right on **99.3%** of voiced frames. Using it was what hurt.

So Ghostbrush does not only resurrect the Vocal Joystick. It fixes the thing that made it hard to live with: it spreads the effort across the head, the eyes and the voice, so no single part of the body gets tired.

## What it does

Ghostbrush is a hands-free drawing app that runs in a browser tab. You open a page, allow the camera and microphone, and draw.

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

## What's next for Ghostbrush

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

```
Ghostbrush was built with Kiro as the working method, from first spec to last review. Everything below ran and left evidence in the repo.

KIRO FEATURES USED
- Spec mode (.kiro/specs/vocal-joystick, .kiro/specs/demo-video): requirements, correctness properties, design and a dependency-graphed task plan. We revised it several times: a first draft of 12 requirements and 38 properties, then a 45-property revision after a five-seat debate, then a full multimodal pivot after live tests showed the voice-only design made our throat hoarse in about five minutes (docs/spec-debate/, docs/BUILD-ROOM.md).
- Steering (.kiro/steering/): five files (product, tech, structure, privacy, evidence). They set the ownership matrix (implementers never write tests, the Kiro test builder never writes src), the no-audio-egress rule and the rule that every number must cite a source. AGENTS.md points every agent, Kiro or not, at them.
- Custom agents (.kiro/agents/): 33 JSON agents with least-privilege tools and path limits, for example vj-test-builder (writes tests only), vj-spec-review, vj-arch-review and vj-code-review (read-only reviewers), and vj-debate-* seats. vj-test-builder wrote the tests for the Telegram sender, the Excalidraw exporter, the voice command and the sharing helpers late in the project, and vj-code-review runs inside our quality gate.
- Hooks (.kiro/hooks/): a session ledger (SessionStart, Stop), a test run after a sub-agent stops, and a TypeScript check after a file save. The ledger holds 421 events (docs/evidence/kiro-ledger.jsonl).
- Property-based testing: the spec's correctness properties became fast-check tests in apps/web/e2e/unit and packages/*/test.
- Quality gate (scripts/gate.sh): scope check, paired tests, typecheck, unit and property tests, browser harness, then a Kiro code review. Verdicts are in docs/evidence/gates/.
- Not used: MCP servers and Powers are not part of the project's workflow.

WHAT THE EVIDENCE SHOWS, INCLUDING FAILURES
- Kiro review agents returned structured block / concern / nit findings. In docs/evidence/reviews/ five reviews ended in a block verdict and four in a pass. Earlier spec and architecture reviews (docs/spec-debate/, docs/clarification/) also blocked, for example on a frame type with no receipt timestamp that would have hidden most DSP processing time, and on two contradictory Fitts-law formulas.
- Of 36 recorded gate runs, one ended READY (task 22.1) and 35 NOT_READY. The first recorded run (task 3.2) was a dry run that proved the gate fails cleanly when files and paired tests are missing. In the last days we shipped features through owner live testing plus typecheck and unit tests rather than the full gate, and we say so here.
- Spec mode ignored our size limits across three revisions (120 KB, 144 KB, 133.7 KB, then 115.5 KB against a 90 KB target). A headless Kiro agent without shell access could not run the browser it was building for. Both are written up in docs/submission/KIRO-USAGE.md.
- docs/evidence/runs.jsonl records 56 headless Kiro runs; docs/BUILD-ROOM.md logs the owner's decisions run by run.

WHERE TO LOOK: .kiro/ at the repository root (agents, hooks, specs, steering), docs/evidence/, docs/spec-debate/, docs/submission/KIRO-USAGE.md.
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
