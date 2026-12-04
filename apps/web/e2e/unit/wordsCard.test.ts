// Test task v3-T5 [test]: words-card pure functions (apps/web/src/ui/wordsCard.ts).
// v9-T[test] update (docs/spec-debate/v9/PROPOSAL-pencil-delay-settings-nav-english.md section D): every user-visible string
// is English (card title "Guide", table "How to use", descriptions, heard outcomes). Voice grammar input stays Vietnamese
// (PHRASES unchanged), so the utterances passed to parseVoiceCommand below are still Vietnamese.
// Validates: v3 decided behaviour (PR #13): describeIntent for every shape with and without sizes, colour, undo and
// confirm ("done — finish shape"); outcomeOf maps parse results to the card's cls and text. No DOM is used.
// v5-T7 update (frozen interaction, docs/INTERACTION-FROZEN.md; commit 7162930): freehand reads "bút chì (hạ bút)", preset
// shapes / curve / "Hình mẫu" panel descriptions, and the card is titled "Hướng dẫn" with a "Cách dùng" table plus a closed
// "Lệnh nói mẫu" section (checked against a minimal fake Document: the unit config runs in node, no DOM library).
// v6-T7 update (commit 2dfcb79, DECISION-guide-card.md; 6e0134c): the card is the contextual hands-free guide: pure
// selectGuideRows focuses one row (others hidden), presentations onboarding (pop-up) / status (face, eyes, heard) /
// guide (on request, with a spoken example); no <details>, no manual open/close. Structure asserted on the fake DOM.
// Implementation is not edited here. Cases that fail because the implementation looks wrong carry `// IMPLEMENTATION?`.

import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { describeIntent, mountWordsCard, outcomeOf, WORDS_CSS } from '../../src/ui/wordsCard.ts';
import { selectGuideRows } from '../../src/model/guide.ts';
import type { GuideContext, GuideRowId } from '../../src/model/guide.ts';
import { CONTROL } from '../../src/layout/index.ts';
import type { DrawPhase, DrawTool } from '../../src/model/index.ts';
import type { WordsCardView, WordsHeard } from '../../src/ui/wordsCard.ts';
import { parseVoiceCommand } from '../../src/model/voiceIntent.ts';

const cm = (value: number) => ({ value, unit: 'cm' as const });

const heard = (text: string, extra: Partial<WordsHeard> = {}): WordsHeard => ({
  text, parse: parseVoiceCommand(text), ...extra,
});

describe('wordsCard: describeIntent (v3 decided behaviour)', () => {
  it('square with a side says the side; without one it asks for the second point', () => {
    expect(describeIntent({ kind: 'shape', shape: 'square', side: cm(4) })).toBe('square side 4 cm');
    expect(describeIntent({ kind: 'shape', shape: 'square' })).toBe('square (choose second point)');
  });

  it('circle with a radius says the radius; without one it asks for the second point', () => {
    expect(describeIntent({ kind: 'shape', shape: 'circle', radius: cm(2) })).toBe('circle radius 2 cm');
    expect(describeIntent({ kind: 'shape', shape: 'circle' })).toBe('circle (choose second point)');
  });

  it('rect with width and height says both; without them it asks for the second point', () => {
    expect(describeIntent({ kind: 'shape', shape: 'rect', width: cm(4), height: cm(2) }))
      .toBe('rectangle 4 cm × 2 cm');
    expect(describeIntent({ kind: 'shape', shape: 'rect' })).toBe('rectangle (choose second point)');
  });

  it('line with a length says the length; without one it asks for the second point', () => {
    expect(describeIntent({ kind: 'shape', shape: 'line', length: cm(5) })).toBe('line 5 cm');
    expect(describeIntent({ kind: 'shape', shape: 'line' })).toBe('line (choose second point)');
  });

  it('colour descriptions use the English colour id (v9 D)', () => {
    expect(describeIntent({ kind: 'colour', colour: 'red' })).toBe('color red');
    expect(describeIntent({ kind: 'colour', colour: 'pink' })).toBe('color pink');
  });

  it('undo says "undo"', () => {
    expect(describeIntent({ kind: 'undo' })).toBe('undo');
  });

  it('confirm says "done — finish shape"', () => {
    expect(describeIntent({ kind: 'confirm' })).toBe('done — finish shape');
  });

  // Debate v4 decision 4: stroke width, freehand brush and eye check.
  // Validates: debate v5 (ui/wordsCard.ts describeIntent): four width intents with their pixel size, plus rest / resume
  it('debate v5: the four widths say name and pixel size', () => {
    expect(describeIntent({ kind: 'width-thin' })).toBe('thin line (3 px)');
    expect(describeIntent({ kind: 'width-medium' })).toBe('medium line (8 px)');
    expect(describeIntent({ kind: 'width-thick' })).toBe('thick line (16 px)');
    expect(describeIntent({ kind: 'width-extra' })).toBe('extra thick line (32 px)');
  });

  it('debate v5: rest says "rest" and resume says "resume"', () => {
    expect(describeIntent({ kind: 'rest' })).toBe('rest');
    expect(describeIntent({ kind: 'resume' })).toBe('resume');
  });

  // Validates: owner request 2026-12-01 (describeIntent texts for the guide switch)
  it('owner 2026-12-01: guide-on says "guide on" and guide-off says "guide off"', () => {
    expect(describeIntent({ kind: 'guide-on' })).toBe('guide on');
    expect(describeIntent({ kind: 'guide-off' })).toBe('guide off');
  });

  it('owner 2026-12-01: the heard phrases parse and show their description as an ok outcome', () => {
    expect(outcomeOf(heard('bật hướng dẫn'))).toEqual({ text: 'guide on', cls: 'ok' });
    expect(outcomeOf(heard('tắt hướng dẫn'))).toEqual({ text: 'guide off', cls: 'ok' });
  });

  // Validates: frozen interaction, Tools row: the pencil is "Bút chì" (was "Tự do" / "vẽ tự do")
  it('freehand says "pencil (pen down)" and eye-check says "eye check"', () => {
    expect(describeIntent({ kind: 'freehand' })).toBe('pencil (pen down)');
    expect(describeIntent({ kind: 'eye-check' })).toBe('eye check');
  });

  it('the old "vẽ tự do" wording is gone from every simple intent text', () => {
    const kinds = ['undo', 'redo', 'cancel', 'clear-all', 'confirm', 'place', 'hold', 'release', 'fine-on', 'fine-off',
      'recentre', 'rest', 'resume', 'voice-rest', 'shapes', 'width-thick', 'width-thin', 'width-medium', 'width-extra',
      'freehand', 'eye-check', 'guide-on', 'guide-off'] as const;
    for (const kind of kinds) expect(describeIntent({ kind })).not.toContain('vẽ tự do');
  });

  // Validates: frozen interaction, "Hình mẫu" tool (preset shapes panel)
  it('the shapes intent opens the preset-shape panel and a curve needs three points', () => {
    expect(describeIntent({ kind: 'shapes' })).toBe('open shapes panel');
    expect(describeIntent({ kind: 'shape', shape: 'curve' })).toBe('curve (start · end · bend point)');
  });

  const NAMES = [
    'triangle', 'ellipse', 'star', 'heart', 'diamond', 'hexagon', 'arrow', 'crescent', 'cloud', 'pumpkin', 'ghost', 'apple', 'orange',
  ] as const;

  it('every preset shape is described by its English id, with a size, with width and height, or asking for the size', () => {
    for (const shape of NAMES) {
      expect(describeIntent({ kind: 'shape', shape, size: cm(3) })).toBe(`${shape} height 3 cm`);
      expect(describeIntent({ kind: 'shape', shape, width: cm(4), height: cm(2) })).toBe(`${shape} width 4 cm height 2 cm`);
      expect(describeIntent({ kind: 'shape', shape })).toBe(`${shape} (choose size)`);
    }
  });

  it('the heard preset-shape phrases parse and show their description as an ok outcome', () => {
    expect(outcomeOf(heard('ngôi sao ba phân'))).toEqual({ text: 'star height 3 cm', cls: 'ok' });
    expect(outcomeOf(heard('trái tim'))).toEqual({ text: 'heart (choose size)', cls: 'ok' });
    expect(outcomeOf(heard('đường cong'))).toEqual({ text: 'curve (start · end · bend point)', cls: 'ok' });
    expect(outcomeOf(heard('hình mẫu'))).toEqual({ text: 'open shapes panel', cls: 'ok' });
    expect(outcomeOf(heard('bút chì'))).toEqual({ text: 'pencil (pen down)', cls: 'ok' });
  });

  // Validates: v9 B/C: "select" / "ok" describe the modal-only select intent
  it('v9: the modal-select intent says "select"', () => {
    expect(describeIntent({ kind: 'modal-select' })).toBe('select');
  });
});

describe('wordsCard: mountWordsCard (contextual hands-free guide card: onboarding, status, full guide on request)', () => {
  // A minimal fake Document: just what mountWordsCard touches (createElement, append, replaceChildren, setAttribute...).
  class FakeEl {
    className = ''; id = ''; textContent = ''; hidden = false; open = false; title = '';
    readonly attrs: Record<string, string> = {};
    readonly children: FakeEl[] = [];
    readonly style: Record<string, string> = {};
    constructor(readonly tagName: string) {}
    append(...kids: FakeEl[]): void { this.children.push(...kids); }
    replaceChildren(...kids: FakeEl[]): void { this.children.length = 0; this.children.push(...kids); }
    setAttribute(k: string, v: string): void { this.attrs[k] = v; }
    remove(): void { /* detached */ }
    /** Own text of the element and everything below it. */
    text(): string { return this.textContent + this.children.map((c) => c.text()).join(' '); }
  }
  const fakeDoc = { createElement: (tag: string) => new FakeEl(tag) } as unknown as Document;
  const mount = (): { card: ReturnType<typeof mountWordsCard>; root: FakeEl } => {
    const card = mountWordsCard(fakeDoc);
    return { card, root: card.el as unknown as FakeEl };
  };
  const CALM: GuideContext = { hovered: null, phase: { kind: 'Move' }, pointer: 'Tracking', rest: false, shapesOpen: false, dwelling: false };
  const view = (extra: Partial<WordsCardView> = {}): WordsCardView => ({
    done: new Set(), centreProgress: null, blocked: null, pending: null, listening: null, last: null, history: [], ...extra,
  });
  /** The card's parts by their position in mountWordsCard: [title, help, status, basics, current, example, eyes, box]. */
  const parts = (root: FakeEl): Readonly<Record<'title' | 'help' | 'status' | 'basics' | 'current' | 'example' | 'eyes' | 'box', FakeEl>> => ({
    title: root.children[0]!, help: root.children[1]!, status: root.children[2]!, basics: root.children[3]!,
    current: root.children[4]!, example: root.children[5]!, eyes: root.children[6]!, box: root.children[7]!,
  });
  const tableOf = (root: FakeEl): FakeEl => parts(root).help.children[0]!;
  const rowsOf = (root: FakeEl): ReadonlyMap<string, Readonly<{ id: string; dt: FakeEl; dd: FakeEl }>> => {
    const t = tableOf(root); const m = new Map<string, { id: string; dt: FakeEl; dd: FakeEl }>();
    for (let i = 0; i < t.children.length; i += 2) {
      const dt = t.children[i]!; const dd = t.children[i + 1]!;
      m.set(dt.textContent, { id: dt.id.replace('gb-how-', ''), dt, dd });
    }
    return m;
  };
  const visibleIds = (root: FakeEl): string[] => [...rowsOf(root).values()].filter((r) => !r.dt.hidden).map((r) => r.id);
  const focusedIds = (root: FakeEl): string[] => [...rowsOf(root).values()].filter((r) => r.dt.className === 'focused').map((r) => r.id);

  // Validates: commit 7162930 + v9 D: the card title and aria-label are "Guide"
  it('the card is titled "Guide" (heading and aria-label)', () => {
    const { root } = mount();
    expect(root.id).toBe('gb-words');
    expect(root.attrs['aria-label']).toBe('Guide');
    const h2 = root.children.find((c) => c.tagName === 'h2');
    expect(h2?.textContent).toBe('Guide');
  });

  // Validates: DECISION-guide-card.md rule 2 (commit 2dfcb79): the "How to use" table is one labelled section, no <details>
  it('the card is [title, "How to use" table section, status line, basics, current step, example, eye bars, heard box]', () => {
    const { root } = mount();
    expect(root.children.map((c) => c.tagName)).toEqual(['h2', 'section', 'div', 'div', 'p', 'p', 'div', 'div']);
    expect(root.children.some((c) => c.tagName === 'details')).toBe(false);
    const { help, current, box } = parts(root);
    expect(help.attrs['aria-label']).toBe('How to use');
    const table = help.children[0]!;
    expect(table.tagName).toBe('dl');
    expect(table.className).toBe('gb-wtable');
    expect(table.children.length).toBeGreaterThan(0);
    expect(table.children.length % 2).toBe(0);
    table.children.forEach((c, i) => expect(c.tagName).toBe(i % 2 === 0 ? 'dt' : 'dd'));
    expect(current.attrs['aria-live']).toBe('polite');
    expect(box.attrs['aria-live']).toBe('polite');
  });

  // Validates: DECISION-guide-card.md rule 2 + selectGuideRows row ids: every row has a stable id for aria-labelledby
  it('every table row has the id gb-how-<rowId> and the rows are the 19 GuideRowIds, each once', () => {
    const { root } = mount();
    const ids = [...rowsOf(root).values()].map((r) => r.id);
    expect(ids).toHaveLength(19);
    expect(new Set(ids).size).toBe(19);
    // v8 (PROPOSAL-fill-tool.md): 'fill' (Fill) is the row added after 'pencil'; owner request 2026-12-04: 'edit' (Edit tool) after 'fill'.
    expect(new Set(ids)).toEqual(new Set(['point', 'click', 'back', 'hold', 'geometry', 'shapes', 'pencil', 'fill', 'edit', 'erase-shape',
      'erase-pen', 'style', 'rest', 'dwell', 'centre', 'redo', 'export', 'guide', 'stop']));
  });

  // Validates: docs/INTERACTION-FROZEN.md (v6, owner 2026-12-01): RIGHT eye = Click, LEFT eye = Cancel / Undo, "Lock cursor" (English labels, v9 D)
  it('the table teaches the frozen gestures: right eye = click, left eye = Cancel / Undo, both eyes = lock, dwell fallback, pencil, preset shapes', () => {
    const rows = new Map([...rowsOf(mount().root)].map(([label, r]) => [label, r.dd.textContent]));
    expect(rows.get('Click')).toContain('RIGHT eye');
    expect(rows.get('Cancel / Undo')).toContain('LEFT eye');
    expect(rows.get('Lock cursor')).toContain('BOTH eyes');
    expect(rows.has('Khoá con trỏ')).toBe(false);
    expect(rows.get('No one-eye hold')).toContain('Hold the cursor still');
    expect(rows.get('Pencil')).toContain('pen-down');
    expect(rows.has('Shapes')).toBe(true);
    expect(rows.has('Erase shape')).toBe(true);
    expect(rows.has('Fill')).toBe(true);
    expect(rows.has('Eraser pen')).toBe(true);
    expect([...rows.values()].join(' ')).not.toMatch(/nháy|Nháy|Tự do/);
  });

  // Validates: DECISION-guide-card.md rule 3: onboarding pop-up shows the 3 basic actions and the current-step row
  it('onboarding (also the default): shows title, the focused row, the 3 basics and the current step; hides the status block', () => {
    for (const v of [view({ context: CALM, presentation: 'onboarding' }), view({ context: CALM })]) {
      const { card, root } = mount();
      card.update(v);
      const p = parts(root);
      expect(root.attrs['data-presentation']).toBe('onboarding');
      expect(p.title.hidden).toBe(false);
      expect(p.help.hidden).toBe(false);
      expect(p.basics.hidden).toBe(false);
      expect(p.status.hidden).toBe(true);
      expect(p.eyes.hidden).toBe(true);
      expect(p.box.hidden).toBe(true);
      expect(p.example.hidden).toBe(true);
      expect(p.basics.children.map((c) => c.textContent)).toEqual([
        'Click: hold RIGHT eye 0.5 s', 'Back: hold LEFT eye 0.5 s', 'Lock: close both eyes 1 s']);
      expect(p.current.textContent).toBe('Point at a tool to begin.');
      expect(visibleIds(root)).toEqual(['point']);
    }
  });

  it('onboarding basics follow the user: dwell users read "dwell", users without a left eye read "Cancel button", a chosen click eye is named', () => {
    const { card, root } = mount();
    card.update(view({ context: { ...CALM, dwelling: true }, eyeBack: false }));
    expect(parts(root).basics.children.map((c) => c.textContent)).toEqual([
      'Click: dwell ~1 s', 'Cancel: Cancel button', 'Lock: close both eyes 1 s']);
    const other = mount();
    other.card.update(view({ context: CALM, clickEye: 'LEFT eye' }));
    expect(parts(other.root).basics.children[0]!.textContent).toBe('Click: hold LEFT eye 0.5 s');
  });

  // Validates: DECISION-guide-card.md rule 4: after onboarding only a small status card
  it('status: hides the title and the table; shows face, language, eye bars and the heard box; one-line current step', () => {
    const { card, root } = mount();
    card.update(view({ context: CALM, presentation: 'status', face: 'Face found', language: 'vi', step: 'Click on the canvas to start.' }));
    const p = parts(root);
    expect(root.attrs['data-presentation']).toBe('status');
    expect(p.title.hidden).toBe(true);
    expect(p.help.hidden).toBe(true);
    expect(p.basics.hidden).toBe(true);
    expect(p.example.hidden).toBe(true);
    expect(p.status.hidden).toBe(false);
    expect(p.eyes.hidden).toBe(false);
    expect(p.box.hidden).toBe(false);
    expect(p.status.children.map((c) => c.textContent)).toEqual(['Face found', 'Tiếng Việt']);
    expect(p.current.textContent).toBe('Click on the canvas to start.');
    expect(p.current.title).toBe('Click on the canvas to start.');
  });

  it('status: face lost, English language and the step fall back to pending, then blocked, then the default prompt', () => {
    const { card, root } = mount();
    card.update(view({ presentation: 'status', language: 'en', pending: 'Click the second point', blocked: 'Face lost' }));
    expect(parts(root).status.children.map((c) => c.textContent)).toEqual(['No face yet', 'English']);
    expect(parts(root).current.textContent).toBe('Click the second point');
    card.update(view({ presentation: 'status', language: 'en', blocked: 'Face lost' }));
    expect(parts(root).current.textContent).toBe('Face lost');
    card.update(view({ presentation: 'status' }));
    expect(parts(root).current.textContent).toBe('Point at a tool to begin.');
  });

  it('status: the eye bars show the user\'s own sides with a threshold marker, and hide the marker when no eye profile exists', () => {
    const { card, root } = mount();
    card.update(view({ presentation: 'status', eyes: { left: 0.25, right: 0.8, on: 0.6 } }));
    const bars = parts(root).eyes.children; // [label, i(u, s), label, i(u, s)]
    expect(bars.map((c) => c.tagName)).toEqual(['span', 'i', 'span', 'i']);
    expect([bars[0]!.textContent, bars[2]!.textContent]).toEqual(['Left eye', 'Right eye']);
    const [leftFill, leftMark] = bars[1]!.children; const [rightFill, rightMark] = bars[3]!.children;
    expect(leftFill!.style.width).toBe('25%');
    expect(rightFill!.style.width).toBe('80%');
    expect(leftFill!.className).toBe('');
    expect(rightFill!.className).toBe('on'); // 0.8 >= 0.6: closed
    expect(leftMark!.style.left).toBe('60%');
    expect(leftMark!.hidden).toBe(false);
    expect(parts(root).eyes.attrs['aria-label']).toBe('Left and right eye closure');
    card.update(view({ presentation: 'status', eyes: null }));
    expect(rightMark!.hidden).toBe(true);
    expect(rightFill!.style.width).toBe('0%');
    expect(parts(root).eyes.attrs['aria-label']).toBe('Eyes not readable yet');
  });

  it('status: the heard box shows nothing yet, the partial text while listening, and the last command with its outcome', () => {
    const { card, root } = mount();
    const main = (): FakeEl => parts(root).box.children[0]!;
    card.update(view({ presentation: 'status' }));
    expect(main().textContent).toBe('Nothing heard yet.');
    expect(parts(root).box.className).toBe('gb-wbox');
    card.update(view({ presentation: 'status', language: 'en' }));
    expect(main().textContent).toBe('Nothing heard yet.');
    card.update(view({ presentation: 'status', listening: 'hình tròn' }));
    expect(main().textContent).toBe('“hình tròn…”');
    expect(parts(root).box.className).toBe('gb-wbox live');
    card.update(view({ presentation: 'status', last: heard('hoàn tác') }));
    expect(main().textContent).toBe('“hoàn tác” — undo');
    expect(parts(root).box.className).toBe('gb-wbox ok');
    card.update(view({ presentation: 'status', last: heard('hôm nay trời đẹp') }));
    expect(main().textContent).toContain('Not a command — ignored');
    expect(parts(root).box.className).toBe('gb-wbox skip');
  });

  // Validates: DECISION-guide-card.md rule 4: the status card says "Ignored: another voice" for a gated utterance
  it('status: an utterance from another speaker reads "Ignored: another voice" without echoing the words', () => {
    const { card, root } = mount();
    card.update(view({ presentation: 'status', last: heard('hoàn tác', { gated: 'other-speaker' }) }));
    expect(parts(root).box.children[0]!.textContent).toBe('Ignored: another voice');
    expect(parts(root).box.className).toBe('gb-wbox skip');
  });

  // Validates: DECISION-guide-card.md rule 4: the full guide opens on request and then also auto-focuses
  it('guide (on request): shows title and the focused row plus a spoken example, no basics, no status block', () => {
    const { card, root } = mount();
    card.update(view({ presentation: 'guide', context: { ...CALM, phase: { kind: 'Armed', tool: 'Free' } } }));
    const p = parts(root);
    expect(root.attrs['data-presentation']).toBe('guide');
    expect(p.title.hidden).toBe(false);
    expect(p.help.hidden).toBe(false);
    expect(p.basics.hidden).toBe(true);
    expect(p.status.hidden).toBe(true);
    expect(p.box.hidden).toBe(true);
    expect(visibleIds(root)).toEqual(['pencil']);
    expect(p.example.hidden).toBe(false);
    expect(p.example.textContent).toBe('Voice (optional): “pencil … done”.');
    expect(p.example.textContent).not.toMatch(/nháy|Nháy/);
    expect(p.help.attrs['aria-labelledby']).toBe('gb-how-pencil');
    expect(p.current.attrs['aria-label']).toBe('Pencil: Point at a tool to begin.');
  });

  it('guide: the spoken example follows the language; Export has its example and Stop (mouse only) has none', () => {
    const { card, root } = mount();
    card.update(view({ presentation: 'guide', language: 'en', context: { ...CALM, hovered: 'control:tool:Circle' } }));
    expect(parts(root).example.textContent).toBe('Voice (optional): “circle … click”.');
    card.update(view({ presentation: 'guide', context: { ...CALM, hovered: 'control:export' } }));
    expect(parts(root).example.textContent).toBe('Voice (optional): “export png / save image”.');
    expect(parts(root).example.hidden).toBe(false);
    card.update(view({ presentation: 'guide', language: 'vi', context: { ...CALM, hovered: 'control:export' } }));
    expect(parts(root).example.textContent).toBe('Voice (optional): “xuất ảnh / lưu ảnh”.');
    card.update(view({ presentation: 'guide', context: { ...CALM, hovered: 'control:stop-camera-mic' } }));
    expect(parts(root).example.textContent).toBe('');
    expect(parts(root).example.hidden).toBe(true);
  });

  // Validates: DECISION-guide-card.md rule 2: exactly one row is visible and highlighted, so nothing is scrolled
  it('update(context) shows only the row for what the user is doing and marks it focused (aria-labelledby follows)', () => {
    const { card, root } = mount();
    const cases: ReadonlyArray<readonly [GuideContext, string]> = [
      [CALM, 'point'],
      [{ ...CALM, hovered: 'control:tool:Free' }, 'pencil'],
      [{ ...CALM, hovered: 'control:undo' }, 'back'],
      [{ ...CALM, rest: true }, 'rest'],
      [{ ...CALM, pointer: 'Held' }, 'hold'],
      [{ ...CALM, shapesOpen: true }, 'shapes'],
      [{ ...CALM, dwelling: true }, 'dwell'],
    ];
    for (const [context, id] of cases) {
      card.update(view({ context, presentation: 'guide' }));
      expect(visibleIds(root), id).toEqual([id]);
      expect(focusedIds(root), id).toEqual([id]);
      expect(parts(root).help.attrs['aria-labelledby']).toBe(`gb-how-${id}`);
      const hiddenOthers = [...rowsOf(root).values()].filter((r) => r.id !== id);
      expect(hiddenOthers.every((r) => r.dt.hidden && r.dd.hidden), id).toBe(true);
    }
  });

  it('the Click row text follows dwell and the chosen click eye; the Cancel / Undo row follows whether a left eye is usable', () => {
    const { card, root } = mount();
    card.update(view({ context: { ...CALM, dwelling: true }, presentation: 'guide' }));
    expect(rowsOf(root).get('Click')!.dd.textContent).toContain('Hold cursor still on a button ~1 s');
    card.update(view({ context: CALM, presentation: 'guide', clickEye: 'LEFT eye', eyeBack: false }));
    expect(rowsOf(root).get('Click')!.dd.textContent).toBe('Hold LEFT eye closed 0.5 s until the bar fills, then open before the next click.');
    expect(rowsOf(root).get('Cancel / Undo')!.dd.textContent).toBe('Click Cancel to drop a draft; Undo to remove the last shape.');
    card.update(view({ context: CALM, presentation: 'guide', eyeBack: true }));
    expect(rowsOf(root).get('Cancel / Undo')!.dd.textContent).toContain('Hold LEFT eye closed 0.5 s');
  });

  // The guide line preference is separate from the card presentation (WordsCardView.guide): it must not open the table.
  it('update({guide}) does not change what the card shows: the presentation does', () => {
    const { card, root } = mount();
    card.update(view({ presentation: 'status', context: CALM, guide: true }));
    expect(parts(root).help.hidden).toBe(true);
    card.update(view({ presentation: 'status', context: CALM, guide: false }));
    expect(parts(root).help.hidden).toBe(true);
    card.update(view({ presentation: 'guide', context: CALM, guide: false }));
    expect(parts(root).help.hidden).toBe(false);
  });

  // Validates: DECISION-guide-card.md rule 3 sizes: ~300 x 260 pop-up, ~300 x 110 status, never intercepting the pointer
  it('WORDS_CSS: 300 px wide, onboarding and guide at most 260 px tall, status 110 px tall, ignores the mouse', () => {
    expect(WORDS_CSS).toMatch(/#gb-words\{[^}]*width:300px/);
    expect(WORDS_CSS).toMatch(/#gb-words\{[^}]*pointer-events:none/);
    expect(WORDS_CSS).toMatch(/#gb-words\[data-presentation="onboarding"\],#gb-words\[data-presentation="guide"\]\{max-height:260px\}/);
    expect(WORDS_CSS).toMatch(/#gb-words\[data-presentation="status"\]\{height:110px/);
    expect(WORDS_CSS).toMatch(/#gb-words \[hidden\]\{display:none!important\}/);
  });
});

describe('guide: selectGuideRows (pure, DECISION-guide-card.md rule 2)', () => {
  const CALM: GuideContext = { hovered: null, phase: { kind: 'Move' }, pointer: 'Tracking', rest: false, shapesOpen: false, dwelling: false };
  const ALL_ROWS: readonly GuideRowId[] = ['point', 'click', 'back', 'hold', 'geometry', 'shapes', 'pencil', 'fill', 'edit', 'erase-shape',
    'erase-pen', 'style', 'rest', 'dwell', 'centre', 'redo', 'export', 'guide', 'stop'];
  const pick = (extra: Partial<GuideContext>): GuideRowId => selectGuideRows({ ...CALM, ...extra }).focusedRowId;

  it('nothing pointed, Move, tracking: the "Point" row; while dwelling: the "No one-eye hold" row', () => {
    expect(selectGuideRows(CALM)).toEqual({ focusedRowId: 'point', visibleRows: ['point'] });
    expect(pick({ dwelling: true })).toBe('dwell');
  });

  it('pointing at a control focuses that control\'s row', () => {
    const table: ReadonlyArray<readonly [string, GuideRowId]> = [
      ['control:start', 'click'], ['control:recentre', 'centre'], ['control:tool:Move', 'point'],
      ['control:line', 'geometry'], ['control:tool:Circle', 'geometry'], ['control:tool:Rect', 'geometry'],
      ['control:tool:Free', 'pencil'], ['control:tool:Fill', 'fill'], ['control:tool:EraseShape', 'erase-shape'], ['control:tool:ErasePen', 'erase-pen'],
      ['control:shapes', 'shapes'], ['control:undo', 'back'], ['control:redo', 'redo'], ['control:clutch', 'hold'],
      ['control:export', 'export'], ['control:pause', 'rest'], ['control:help', 'guide'], ['control:stop-camera-mic', 'stop'],
    ];
    for (const [hovered, row] of table) expect(pick({ hovered }), hovered).toBe(row);
  });

  it('every fixed control of the layout is mapped: pointing at it beats an armed pencil (only the pencil control itself stays "pencil")', () => {
    for (const [name, id] of Object.entries(CONTROL)) {
      expect(pick({ hovered: id, phase: { kind: 'Armed', tool: 'Free' } }) === 'pencil', name).toBe(id === CONTROL.free);
    }
  });

  it('pointing at a colour or width cell focuses "Color, width"', () => {
    for (const hovered of ['control:colour:#DC2626', 'control:width:8', 'control:width:32']) expect(pick({ hovered }), hovered).toBe('style');
  });

  it('an armed tool or a drawing in progress focuses that tool\'s row when no control is pointed at', () => {
    const tools: ReadonlyArray<readonly [DrawTool, GuideRowId]> = [
      ['Free', 'pencil'], ['Fill', 'fill'], ['EraseShape', 'erase-shape'], ['ErasePen', 'erase-pen'], ['Line', 'geometry'], ['Circle', 'geometry'],
      ['Rect', 'geometry'], ['Square', 'geometry'], ['Curve', 'shapes'], ['Heart', 'shapes'], ['Pumpkin', 'shapes'],
    ];
    for (const [tool, row] of tools) {
      expect(pick({ phase: { kind: 'Armed', tool } }), `armed ${tool}`).toBe(row);
      expect(pick({ phase: { kind: 'Preview', tool, a: { x: 1, y: 1 } } }), `preview ${tool}`).toBe(row);
    }
  });

  it('pointing at a control wins over the armed tool; an unmapped target (a canvas cell or a shape cell) does not', () => {
    const phase: DrawPhase = { kind: 'Armed', tool: 'Free' };
    expect(pick({ phase, hovered: 'control:undo' })).toBe('back');
    expect(pick({ phase, hovered: 'control:colour:#000000' })).toBe('style');
    expect(pick({ phase, hovered: 'canvas' })).toBe('pencil');
    expect(pick({ phase, hovered: 'control:shapes:heart' })).toBe('pencil');
  });

  it('Held and Reanchor focus "Lock cursor", over a pointed control and an armed tool', () => {
    for (const pointer of ['Held', 'Reanchor'] as const) {
      expect(pick({ pointer }), pointer).toBe('hold');
      expect(pick({ pointer, hovered: 'control:undo', phase: { kind: 'Armed', tool: 'Free' } }), pointer).toBe('hold');
    }
    for (const pointer of ['Tracking', 'SafetyHold', 'Inactive'] as const) expect(pick({ pointer }), pointer).not.toBe('hold');
  });

  it('Rest focuses "Rest" over everything, including Held', () => {
    expect(pick({ rest: true })).toBe('rest');
    expect(pick({ rest: true, pointer: 'Held', shapesOpen: true, hovered: 'control:undo', phase: { kind: 'Armed', tool: 'Free' } })).toBe('rest');
  });

  it('the shapes panel focuses "Shapes", over a pointed control and an armed tool, but not over Rest or Held', () => {
    expect(pick({ shapesOpen: true })).toBe('shapes');
    expect(pick({ shapesOpen: true, hovered: 'control:undo', phase: { kind: 'Armed', tool: 'Free' } })).toBe('shapes');
    expect(pick({ shapesOpen: true, pointer: 'Held' })).toBe('hold');
    expect(pick({ shapesOpen: true, rest: true })).toBe('rest');
  });

  it('dwelling only matters when nothing else is focused', () => {
    expect(pick({ dwelling: true, hovered: 'control:undo' })).toBe('back');
    expect(pick({ dwelling: true, phase: { kind: 'Armed', tool: 'Free' } })).toBe('pencil');
    expect(pick({ dwelling: true, rest: true })).toBe('rest');
  });

  it('exactly one row is visible and it is the focused one, so no scrolling is ever needed (property, seed 42)', () => {
    const hovered = fc.constantFrom<string | null>(null, 'canvas', 'control:start', 'control:undo', 'control:shapes:star',
      'control:colour:#FF0000', 'control:width:16', ...Object.values(CONTROL));
    const tool = fc.constantFrom<DrawTool>('Line', 'Circle', 'Rect', 'Square', 'Free', 'EraseShape', 'ErasePen', 'Curve', 'Star');
    const phase = fc.oneof(
      fc.constant<DrawPhase>({ kind: 'Move' }),
      tool.map<DrawPhase>((t) => ({ kind: 'Armed', tool: t })),
      tool.map<DrawPhase>((t) => ({ kind: 'Preview', tool: t, a: { x: 0, y: 0 } })));
    fc.assert(fc.property(hovered, phase, fc.constantFrom<GuideContext['pointer']>('Tracking', 'Held', 'Reanchor', 'SafetyHold', 'Rest', 'Inactive'),
      fc.boolean(), fc.boolean(), fc.boolean(), (h, ph, pointer, rest, shapesOpen, dwelling) => {
        const ctx: GuideContext = { hovered: h, phase: ph, pointer, rest, shapesOpen, dwelling };
        const r = selectGuideRows(ctx);
        expect(r.visibleRows).toEqual([r.focusedRowId]);
        expect(selectGuideRows(ctx)).toEqual(r); // pure: same input, same output
        expect(ALL_ROWS).toContain(r.focusedRowId);
      }), { seed: 42, numRuns: 300 });
  });
});

describe('wordsCard: outcomeOf', () => {
  it('a parsed command with no outcome is cls ok and shows its description', () => {
    expect(outcomeOf(heard('hoàn tác'))).toEqual({ text: 'undo', cls: 'ok' });
  });

  it('a parsed command with an info outcome appends the outcome text and stays ok', () => {
    expect(outcomeOf(heard('hoàn tác', { outcome: { text: 'done', tone: 'info' } })))
      .toEqual({ text: 'undo — done', cls: 'ok' });
  });

  it('an unknown utterance is cls skip with the "ignored" text', () => {
    expect(outcomeOf(heard('hôm nay trời đẹp'))).toEqual({ text: 'Not a command — ignored', cls: 'skip' });
  });

  it('a rectangle missing its height is cls bad with "Missing height"', () => {
    expect(outcomeOf(heard('hình chữ nhật rộng bốn'))).toEqual({ text: 'Missing height', cls: 'bad' });
  });

  it('a bad outcome tone overrides a successful parse', () => {
    expect(outcomeOf(heard('hình vuông bốn phân', { outcome: { text: 'kích thước không hợp lệ', tone: 'bad' } })))
      .toEqual({ text: 'kích thước không hợp lệ', cls: 'bad' });
  });

  // Debate v4 decision 4: unclear (some words dropped for low confidence) and no command parsed → "Unclear".
  it('an unclear unknown utterance is cls skip and starts with "Unclear"', () => {
    const o = outcomeOf(heard('hôm nay trời đẹp', { unclear: true }));
    expect(o.cls).toBe('skip');
    expect(o.text.startsWith('Unclear')).toBe(true);
  });

  it('an unclear refused "[unk]" is cls skip and starts with "Unclear"', () => {
    const o = outcomeOf(heard('[unk]', { parse: parseVoiceCommand('[unk]'), unclear: true }));
    expect(o.cls).toBe('skip');
    expect(o.text.startsWith('Unclear')).toBe(true);
  });

  // Debate v4 decision 4: mixed results keep the command description; "unclear" only changes refusals.
  it('an unclear result that still parsed shows the command, not "Unclear"', () => {
    expect(outcomeOf(heard('hoàn tác', { unclear: true }))).toEqual({ text: 'undo', cls: 'ok' });
  });
});
