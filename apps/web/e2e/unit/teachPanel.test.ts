// v9-T[test] - Teach voice panel: guide popup, head navigation reach, and the speaker threshold (ui/teachPanel.ts).
// Validates: docs/spec-debate/v9/PROPOSAL-pencil-delay-settings-nav-english.md
//   B.1/B.2 head navigation moves a focus ring over the panel and the focused item is selected by the click gestures;
//   C.2  opening Teach voice shows a first-run guide popup: what it does, the 9 phrases, how to start ("start teaching" or focus
//        Start and hold the right eye), the number of takes, how to stop ("cancel");
//   C.3  the threshold has a short explanation ("lower = stricter, higher = accepts more") and changes by 0.05 per head right/left
//        step within the 0.6-1.8 range, never outside it;
//   C.4  every Teach-voice button is reachable by head navigation and selectable;
//   D.1  every visible string is English.
// Interface source: apps/web/src/ui/teachPanel.ts (mountTeachPanel). Unit config runs in node, so the DOM is a minimal fake.
// Seeds: fast-check seed 42.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CORE_VOICE_COMMANDS, TEACH_TAKES_REQUIRED } from '../../src/model/voiceTeach.ts';
import { HEAD_FOCUS_CLASS } from '../../src/ui/modalNav.ts';
import { mountTeachPanel } from '../../src/ui/teachPanel.ts';
import type { TeachPanel, TeachPanelCallbacks, TeachPanelView } from '../../src/ui/teachPanel.ts';

const FC = { numRuns: 100, seed: 42 } as const;

class FakeEl {
  className = ''; id = ''; textContent = ''; hidden = false; disabled = false; title = '';
  type = ''; min = ''; max = ''; step = ''; value = '';
  scrollTop = 0; clientHeight = 0; offsetTop = 0; offsetHeight = 0;
  readonly attrs: Record<string, string> = {};
  readonly children: FakeEl[] = [];
  readonly style: Record<string, string> = {};
  private readonly listeners = new Map<string, Array<() => void>>();
  private readonly cls = new Set<string>();
  readonly classList = {
    add: (c: string): void => { this.cls.add(c); },
    remove: (c: string): void => { this.cls.delete(c); },
    toggle: (c: string, force?: boolean): boolean => {
      const on = force ?? !this.cls.has(c);
      if (on) this.cls.add(c); else this.cls.delete(c);
      return on;
    },
    contains: (c: string): boolean => this.cls.has(c),
  };
  constructor(readonly tagName: string) {}
  append(...kids: FakeEl[]): void { this.children.push(...kids); }
  replaceChildren(...kids: FakeEl[]): void { this.children.length = 0; this.children.push(...kids); }
  setAttribute(k: string, v: string): void { this.attrs[k] = v; }
  addEventListener(type: string, fn: () => void): void { this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn]); }
  click(): void { for (const fn of this.listeners.get('click') ?? []) fn(); }
  focus(): void { /* no-op */ }
  remove(): void { /* detached */ }
  getBoundingClientRect(): { left: number; top: number; width: number; height: number } { return { left: 0, top: 0, width: 0, height: 0 }; }
  get ringed(): boolean { return this.cls.has(HEAD_FOCUS_CLASS); }
  /** Own text and the text of everything below. */
  text(): string { return [this.textContent, ...this.children.map((c) => c.text())].join(' '); }
}

interface Mounted {
  readonly panel: TeachPanel;
  readonly all: FakeEl[];
  readonly calls: string[];
  readonly margins: number[];
  readonly root: FakeEl;
}

function mount(): Mounted {
  const all: FakeEl[] = [];
  const doc = { activeElement: null, createElement: (tag: string) => { const e = new FakeEl(tag); all.push(e); return e; } } as unknown as Document;
  const calls: string[] = [];
  const margins: number[] = [];
  const cb: TeachPanelCallbacks = {
    onClose: () => { calls.push('close'); },
    onStartAll: () => { calls.push('startAll'); },
    onTeachOne: (c) => { calls.push(`teach:${c}`); },
    onCancelRecord: () => { calls.push('cancelRecord'); },
    onToggleSpeakerOnly: () => { calls.push('speaker'); },
    onSpeakerMargin: (m) => { margins.push(m); },
    onDeleteAll: () => { calls.push('delete'); },
    onDismissGuide: () => { calls.push('dismissGuide'); },
    onOpenGuide: () => { calls.push('openGuide'); },
  };
  const panel = mountTeachPanel(doc, cb);
  return { panel, all, calls, margins, root: panel.el as unknown as FakeEl };
}

const ALL_TAUGHT = new Set(CORE_VOICE_COMMANDS.map((c) => c.id));
const view = (extra: Partial<TeachPanelView> = {}): TeachPanelView => ({
  open: true, guideOpen: false, language: 'en', micLive: true, taughtCommands: ALL_TAUGHT, recording: null, speakerOnly: false,
  hasSpeakerProfile: true, baseThreshold: 1, speakerMargin: 1, lastSpeakerScore: null, ...extra,
});
const byClass = (m: Mounted, cls: string): FakeEl => {
  const e = m.all.find((x) => x.className === cls);
  if (e === undefined) throw new Error(`no element .${cls}`);
  return e;
};
const buttons = (m: Mounted): FakeEl[] => m.all.filter((e) => e.tagName === 'button');
const ringedButtons = (m: Mounted): FakeEl[] => buttons(m).filter((b) => b.ringed);

/** Move the ring down (nod) until the threshold control has it. */
function focusThreshold(m: Mounted): void {
  const thresh = byClass(m, 'gb-tthresh');
  for (let i = 0; i < 30 && !thresh.ringed; i++) m.panel.moveFocus(0, 1);
  expect(thresh.ringed, 'threshold control reachable by nodding').toBe(true);
}

describe('C.3 threshold stepping and clamp (0.6 - 1.8)', () => {
  // Validates: v9 C.3 ("steps it by 0.05 within the existing 0.6-1.8 range")
  it('head right / left on the focused threshold request current +0.05 / -0.05', () => {
    const m = mount();
    m.panel.update(view({ speakerMargin: 1 }));
    focusThreshold(m);
    m.panel.moveFocus(1, 0);
    m.panel.moveFocus(-1, 0);
    expect(m.margins).toEqual([1.05, 0.95]);
    expect(byClass(m, 'gb-tthresh').ringed).toBe(true); // the ring stays on the threshold
  });

  it('at the upper limit 1.8 a right turn requests 1.8; at the lower limit 0.6 a left turn requests 0.6', () => {
    const hi = mount();
    hi.panel.update(view({ speakerMargin: 1.8 }));
    focusThreshold(hi);
    hi.panel.moveFocus(1, 0);
    expect(hi.margins).toEqual([1.8]);

    const lo = mount();
    lo.panel.update(view({ speakerMargin: 0.6 }));
    focusThreshold(lo);
    lo.panel.moveFocus(-1, 0);
    expect(lo.margins).toEqual([0.6]);
  });

  it('a step that would cross the limit is clamped to it (1.78 + 0.05 = 1.8, 0.62 - 0.05 = 0.6)', () => {
    const hi = mount();
    hi.panel.update(view({ speakerMargin: 1.78 }));
    focusThreshold(hi);
    hi.panel.moveFocus(1, 0);
    expect(hi.margins).toEqual([1.8]);

    const lo = mount();
    lo.panel.update(view({ speakerMargin: 0.62 }));
    focusThreshold(lo);
    lo.panel.moveFocus(-1, 0);
    expect(lo.margins).toEqual([0.6]);
  });

  it('P-threshold-clamp: every requested value is inside [0.6, 1.8] and moves by exactly 0.05 unless clamped (property)', () => {
    fc.assert(fc.property(fc.integer({ min: 60, max: 180 }), fc.constantFrom(-1 as const, 1 as const), (hundredths, dir) => {
      const current = hundredths / 100;
      const m = mount();
      m.panel.update(view({ speakerMargin: current }));
      focusThreshold(m);
      m.panel.moveFocus(dir, 0);
      expect(m.margins).toHaveLength(1);
      const next = m.margins[0]!;
      expect(next).toBeGreaterThanOrEqual(0.6);
      expect(next).toBeLessThanOrEqual(1.8);
      const raw = current + dir * 0.05;
      if (raw > 1.8 + 1e-9) expect(next).toBe(1.8);
      else if (raw < 0.6 - 1e-9) expect(next).toBe(0.6);
      else expect(next).toBeCloseTo(raw, 9);
    }), FC);
  });

  it('the slider is limited to 0.6 - 1.8 in steps of 0.05', () => {
    const m = mount();
    const input = m.all.find((e) => e.tagName === 'input');
    expect(input).toBeDefined();
    expect([input!.type, input!.min, input!.max, input!.step]).toEqual(['range', '0.6', '1.8', '0.05']);
  });

  // Validates: v9 C.3 ("a short popup/explanation: lower = stricter, higher = accepts more")
  it('focusing the threshold shows its explanation; moving away hides it', () => {
    const m = mount();
    m.panel.update(view());
    const pop = byClass(m, 'gb-tpop');
    expect(pop.hidden).toBe(true);
    expect(pop.textContent).toMatch(/lower = stricter/i);
    expect(pop.textContent).toMatch(/higher = accepts more/i);
    expect(pop.textContent).toContain('“higher” / “lower”');
    expect(pop.textContent).toContain('0.60–1.80');
    focusThreshold(m);
    expect(pop.hidden).toBe(false);
    m.panel.moveFocus(0, 1);
    expect(pop.hidden).toBe(true);
  });
});

describe('C.2 first-run guide popup', () => {
  // Validates: v9 C.2
  it('with guideOpen the popup shows what it does, the 9 phrases, the takes, how to start and how to stop', () => {
    const m = mount();
    m.panel.update(view({ guideOpen: true }));
    const guide = m.all.find((e) => e.attrs['aria-label'] === 'Teach voice guide');
    expect(guide).toBeDefined();
    expect(guide!.hidden).toBe(false);
    const text = guide!.text();
    expect(text).toContain('How Teach voice works');
    expect(text).toContain('The 9 phrases');
    expect(text).toContain(`Each phrase takes ${TEACH_TAKES_REQUIRED} short recordings`);
    expect(text).toContain('say “start teaching”');
    expect(text).toContain('hold the right eye');
    expect(text).toContain('say “cancel”');
    const items = m.all.filter((e) => e.tagName === 'li');
    expect(items).toHaveLength(CORE_VOICE_COMMANDS.length);
    CORE_VOICE_COMMANDS.forEach((spec, i) => expect(items[i]!.textContent).toBe(`“${spec.en}” (${spec.enMeaning})`));
  });

  it('with guideOpen false the popup is hidden', () => {
    const m = mount();
    m.panel.update(view({ guideOpen: false }));
    expect(m.all.find((e) => e.attrs['aria-label'] === 'Teach voice guide')!.hidden).toBe(true);
  });

  it('while the guide is open only its two buttons are navigable: Got it and Start teaching', () => {
    const m = mount();
    m.panel.update(view({ guideOpen: true }));
    const seen = new Set<string>();
    for (let i = 0; i < 6; i++) {
      for (const b of ringedButtons(m)) seen.add(b.textContent);
      m.panel.moveFocus(0, 1);
    }
    expect([...seen].sort()).toEqual(['Got it', 'Start teaching']);
  });

  it('selecting "Start teaching" in the popup dismisses the guide then starts teaching', () => {
    const m = mount();
    m.panel.update(view({ guideOpen: true }));
    expect(ringedButtons(m).map((b) => b.textContent)).toEqual(['Start teaching']);
    expect(m.panel.activateFocused()).toBe(true);
    expect(m.calls).toEqual(['dismissGuide', 'startAll']);
  });

  it('selecting "Got it" only dismisses the guide', () => {
    const m = mount();
    m.panel.update(view({ guideOpen: true }));
    m.panel.moveFocus(0, 1);
    expect(ringedButtons(m).map((b) => b.textContent)).toEqual(['Got it']);
    m.panel.activateFocused();
    expect(m.calls).toEqual(['dismissGuide']);
  });

  it('"Start teaching" in the popup does nothing while the microphone is off, and "Got it" still works', () => {
    const m = mount();
    m.panel.update(view({ guideOpen: true, micLive: false }));
    expect(m.panel.activateFocused()).toBe(false); // the focused Start button is disabled
    expect(m.calls).toEqual([]);
    m.panel.moveFocus(0, 1);
    expect(m.panel.activateFocused()).toBe(true);
    expect(m.calls).toEqual(['dismissGuide']);
  });
});

describe('C.4 / B.1 every Teach-voice button is reachable by head navigation and selectable', () => {
  it('nodding down visits every Teach-voice button once, in reading order, then wraps to the first', () => {
    const m = mount();
    m.panel.update(view());
    const label = (b: FakeEl): string => b.textContent || b.className;
    const expected = [
      'Guide', 'Close', ...CORE_VOICE_COMMANDS.map(() => 'Reteach'), 'Only my voice: OFF', 'gb-tthresh',
      'Reteach all (9 phrases)', 'Delete all voice samples',
    ];
    const visited: string[] = [];
    for (let i = 0; i < expected.length; i++) {
      expect(ringedButtons(m)).toHaveLength(1);
      visited.push(label(ringedButtons(m)[0]!));
      m.panel.moveFocus(0, 1);
    }
    expect(visited).toEqual(expected);
    expect(label(ringedButtons(m)[0]!)).toBe('Guide'); // wrapped
  });

  it('selecting the focused item runs that button\'s action', () => {
    const m = mount();
    m.panel.update(view());
    expect(ringedButtons(m).map((b) => b.textContent)).toEqual(['Guide']);
    m.panel.activateFocused();
    m.panel.moveFocus(0, 1);
    m.panel.activateFocused();
    m.panel.moveFocus(0, 1);
    m.panel.activateFocused(); // first Teach row: "click"
    expect(m.calls).toEqual(['openGuide', 'close', 'teach:place']);
  });

  it('the Cancel recording button joins the ring only while recording', () => {
    const idle = mount();
    idle.panel.update(view());
    const names = (m: Mounted): string[] => {
      const seen: string[] = [];
      for (let i = 0; i < 30; i++) { seen.push(ringedButtons(m)[0]!.textContent); m.panel.moveFocus(0, 1); }
      return seen;
    };
    expect(names(idle)).not.toContain('Cancel recording');

    const rec = mount();
    rec.panel.update(view({
      recording: { command: 'place', takeIndex: 0, takesTotal: TEACH_TAKES_REQUIRED, speaking: false, levelFraction: 0, statusText: '' },
    }));
    expect(names(rec)).toContain('Cancel recording');
  });
});

describe('D.1 English strings and the hint line', () => {
  it('the navigation hint teaches the gestures and the words', () => {
    const m = mount();
    const hint = m.all.find((e) => e.tagName === 'small' && e.textContent.startsWith('Turn your head to move'));
    expect(hint).toBeDefined();
    expect(hint!.textContent).toContain('hold the right eye or say “select” to choose');
    expect(hint!.textContent).toContain('say “start teaching” to begin');
  });

  it('title, labels and buttons are English; the language name is the only localized word', () => {
    const m = mount();
    m.panel.update(view({ language: 'vi' }));
    expect(byClass(m, 'gb-thdr').children[0]!.textContent).toBe('Teach voice (Tiếng Việt)');
    m.panel.update(view({ language: 'en' }));
    expect(byClass(m, 'gb-thdr').children[0]!.textContent).toBe('Teach voice (English)');
    const text = m.root.text();
    expect(text).toContain('Voice match threshold');
    expect(text).toContain('Delete all voice samples');
    expect(text).not.toMatch(/Dạy giọng|Xoá|Đóng|Hướng dẫn/);
  });
});
