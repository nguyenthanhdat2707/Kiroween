# Debate FACTS — fixed ground for the script debate (2026-12-03)

Every debater (Claude, Kiro) uses these facts. Do not argue them; if one looks wrong, flag it in your critique with evidence.
Status of this session: **script only**. No video, image, audio or render is produced. Video production starts tomorrow with Codex.

## Hard constraints
| # | Fact | Source |
|---|---|---|
| F1 | Public YouTube video **under 3:00**, showing the product running on the target device. Target ≤ 2:50. | `kiroween-research/competition/rules.md` §4 |
| F2 | Deadline **2026-12-05 05:00 Vietnam time**, no extension. Debate is Dec 3; production Dec 4; owner records Dec 4. | rules.md §1 |
| F3 | Judging round 2: five equal criteria (20% each): Potential Impact, Technological Implementation (**especially how Kiro is used**), Design, Innovation/Idea, Presentation. Category: Resurrection. | rules.md §6, §4 |
| F4 | The demo user is **the developer simulating** hands-free use. The app makes **no clinical claims**. The video must not imply the demonstrator has a disability, and must not claim testing by people with disabilities. | `.kiro/steering/product.md` |
| F5 | Interaction is FROZEN. Only actions in `docs/INTERACTION-FROZEN.md` may be shown or described. Old `VIDEO-SCRIPT.md` (voice `ah/ee/oo`) is STALE; do not reuse it. | AGENTS.md, INTERACTION-FROZEN.md |
| F6 | No fake demo: the product footage is a real screen + webcam recording by the owner. No AI-made cursor, strokes, UI or results. | brief §2E, §9 |
| F7 | Third-party footage (VTV/BBC/PBS/AP etc.) is **not cleared** and cannot be assumed cleared in 48 h. **Every third-party shot needs a cleared-or-cut fallback** so the video still works if nothing is cleared. Never imply a person in third-party footage used this product. | brief §5.2, §2A |
| F8 | Roles: Codex (GPT-6) produces the video tomorrow; the owner records the live parts; Claude and Kiro write words only. | owner 2026-12-03 |
| F9 | Tone: human first, technology second, mission throughout. Depth without dragging, emotion without pity or sentimentality. The product is a tool, not a saviour. No "cure" or "life-changing" framing. | brief §5 |
| F10 | Pacing: previous cut was slow, over-explained the tech, lacked emotional peaks and a real human connection, and did not say why the product must exist. No hard numeric quotas are imposed on shot length or ratios; justify choices by the viewing experience. | brief §4, owner 2026-12-03 |

## Product facts the script may use (verify against `docs/INTERACTION-FROZEN.md` before use)
- Control by **head movement** (point), **right-eye hold 0.5 s** (click), **left-eye hold 0.5 s** (back/undo), **both eyes closed 1.5 s** (lock/unlock, with a tone), dwell click without an eye (~1 s), optional voice words.
- Tools: line, circle, rectangle, pencil, preset shapes, colours, widths, erasers, **Tô màu (fill)**, undo/redo, PNG export, shape auto-correction (pencil → clean line/circle/rectangle/triangle), canvas confinement, auto-centring, magnet + dock zoom, settings window.
- Runs in the browser, on-device; no audio-derived data leaves the device (`.kiro/steering/privacy.md`).
- Resurrection link: it revives the University of Washington Vocal Joystick / VoiceDraw line of research (Bilmes 2005; Harada 2007/2009). The original was voice-driven and tied to Windows XP; this build adds eye and head control. Cite only what `docs/interaction-research/BAO-CAO.md` supports.
- Kiro usage evidence that exists in the repo: specs under `.kiro/specs/`, steering under `.kiro/steering/`, agents under `.kiro/agents/`, hooks/ledger `docs/evidence/kiro-ledger.jsonl`, review files under `docs/evidence/reviews/`, gates `docs/evidence/gates/`. A Kiro beat may show only things that really exist, with real numbers read from those files.
- Numbers on the old DEVPOST draft (99.3 %, 10 vs 3 accidental, 93.6 %, 98.6 %) belong to the earlier voice-only phase. Do not put them in the video unless the script says which phase they come from.

## Defaults assumed (owner has not answered yet — flag, do not hide)
- A1. Narration language **English**, with English captions (international judges). Owner may voice it (placeholder) or it can be captions + music only.
- A2. Owner's **face and eyes are on camera** during the demo (needed to show eye control). Placeholder until recorded.
- A3. Music/effects: licensed or self-made; no AI-made or ripped music without terms checked.
- A4. Target runtime ≈ 2:30–2:50.

## Deliverable shape of a concept (Round 1)
Logline · the human at the centre (who we see, who we hear) · why the product must exist (one line) · beat structure with rough timecodes · emotional curve · where the real demo sits and how long it runs · Kiro beat · sound idea · what needs the owner · what needs third-party footage and the fallback · biggest risks · honest self-score on the rubric below.

## Rubric (owner, internal, weights fixed)
Mission & social meaning 25 % · Clarity and credibility of the product demo 25 % · Emotional connection 20 % · Storytelling and pacing 15 % · Creativity of image and sound 10 % · Feasibility before the deadline 5 %.
