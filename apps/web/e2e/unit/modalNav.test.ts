// v9-T[test] - settings / teach head navigation: focus ring model (ui/modalNav.ts) and the repeat constant.
// Validates: docs/spec-debate/v9/PROPOSAL-pencil-delay-settings-nav-english.md
//   B.1 turn head right/left -> focus moves to the next/previous item; nod down/up -> next/previous row; the focused item is
//       scrolled into view; a head held past the dead zone repeats every HEAD_REPEAT_MS = 900 ms (the repeat timer lives in
//       app.ts createApp and needs a DOM, so only the constant is asserted here; see the report for the gap);
//   B.2 the focused item is selected by the existing click gestures (activateFocused clicks it, never a disabled one);
//   C.3 a range item (the voice match threshold) steps by 0.05 on head right/left instead of moving focus.
// Interface source: apps/web/src/ui/modalNav.ts (createModalNav), apps/web/src/app.ts (HEAD_REPEAT_MS).
// The unit config runs in node (no DOM library), so the buttons are minimal fakes with just what modalNav touches.

import { describe, expect, it } from 'vitest';
import { HEAD_REPEAT_MS, NAV_FIRST_STEP_MS } from '../../src/app.ts';
import { createModalNav, HEAD_FOCUS_CLASS } from '../../src/ui/modalNav.ts';

class FakeButton {
  hidden = false;
  disabled = false;
  clicks = 0;
  focusCalls = 0;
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
  constructor(readonly name: string, private readonly rect = { left: 0, top: 0, width: 0, height: 0 }) {}
  getBoundingClientRect(): { left: number; top: number; width: number; height: number } { return this.rect; }
  click(): void { this.clicks++; }
  focus(): void { this.focusCalls++; }
  get ringed(): boolean { return this.cls.has(HEAD_FOCUS_CLASS); }
}
class FakeContainer {
  scrollTop = 0;
  clientHeight = 0;
  offsetTop = 0;
  getBoundingClientRect(): { left: number; top: number; width: number; height: number } { return { left: 0, top: 0, width: 0, height: 0 }; }
}

const asBtn = (b: FakeButton): HTMLButtonElement => b as unknown as HTMLButtonElement;
const asEl = (c: FakeContainer): HTMLElement => c as unknown as HTMLElement;

/** Four buttons with no layout (width 0): modalNav falls back to one flat list, one item per row. */
function flat(): { items: FakeButton[]; steps: Array<[string, number]>; focusChanges: Array<string | null>; nav: ReturnType<typeof createModalNav> } {
  const items = ['A', 'B', 'C', 'D'].map((n) => new FakeButton(n));
  const steps: Array<[string, number]> = [];
  const focusChanges: Array<string | null> = [];
  const nav = createModalNav(asEl(new FakeContainer()), {
    getItems: () => items.map(asBtn),
    isRangeItem: (b) => (b as unknown as FakeButton).name === 'B',
    onStepRange: (b, d) => { steps.push([(b as unknown as FakeButton).name, d]); },
    onFocusChange: (b) => { focusChanges.push(b === null ? null : (b as unknown as FakeButton).name); },
  });
  return { items, steps, focusChanges, nav };
}
const ringedNames = (items: readonly FakeButton[]): string[] => items.filter((b) => b.ringed).map((b) => b.name);

describe('B.1 HEAD_REPEAT_MS and NAV_FIRST_STEP_MS (v10 C)', () => {
  it('the head-hold repeat interval is 1500 ms (was 900 ms in v9)', () => {
    expect(HEAD_REPEAT_MS).toBe(1500);
  });

  it('the first step waits 350 ms so a passing glance moves nothing, and is shorter than the repeat interval', () => {
    expect(NAV_FIRST_STEP_MS).toBe(350);
    expect(NAV_FIRST_STEP_MS).toBeLessThan(HEAD_REPEAT_MS);
  });
});

describe('B.1 focus ring movement (flat list)', () => {
  it('the first move on a fresh ring focuses the first item without skipping it', () => {
    const { items, nav } = flat();
    expect(nav.move(1, 0)).toBe(true);
    expect(ringedNames(items)).toEqual(['A']);
    expect(items[0]!.focusCalls).toBe(1);
  });

  it('reset focuses the first item and reports it', () => {
    const { items, nav, focusChanges } = flat();
    expect(nav.reset()).toBe(asBtn(items[0]!));
    expect(ringedNames(items)).toEqual(['A']);
    expect(focusChanges.at(-1)).toBe('A');
  });

  it('down / up move to the next / previous row and wrap', () => {
    const { items, nav } = flat();
    nav.reset();
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) { nav.move(0, 1); seen.push(ringedNames(items)[0]!); }
    expect(seen).toEqual(['B', 'C', 'D', 'A']);
    nav.move(0, -1);
    expect(ringedNames(items)).toEqual(['D']);
  });

  it('exactly one item carries the focus ring at any time', () => {
    const { items, nav } = flat();
    nav.reset();
    for (let i = 0; i < 9; i++) {
      nav.move(0, i % 2 === 0 ? 1 : -1);
      expect(ringedNames(items)).toHaveLength(1);
    }
  });

  it('right / left move through the flat list when the focus is not on a range item', () => {
    const { items, nav } = flat();
    nav.reset();
    nav.move(0, 1); nav.move(0, 1); // on C
    expect(ringedNames(items)).toEqual(['C']);
    nav.move(1, 0);
    expect(ringedNames(items)).toEqual(['D']);
    nav.move(1, 0); // wraps
    expect(ringedNames(items)).toEqual(['A']);
    nav.move(-1, 0); // wraps back
    expect(ringedNames(items)).toEqual(['D']);
  });

  it('clear removes the ring and reports no focus', () => {
    const { items, nav, focusChanges } = flat();
    nav.reset();
    nav.clear();
    expect(ringedNames(items)).toEqual([]);
    expect(focusChanges.at(-1)).toBeNull();
  });

  it('an empty item list moves nothing', () => {
    const nav = createModalNav(asEl(new FakeContainer()), { getItems: () => [] });
    expect(nav.move(0, 1)).toBe(false);
    expect(nav.activateFocused()).toBe(false);
  });
});

describe('B.1 focus ring movement (two-column layout)', () => {
  // A B / C D / E: widths 100, columns at left 0 and 120, rows 40 px apart.
  function grid(): { items: FakeButton[]; nav: ReturnType<typeof createModalNav> } {
    const at = (name: string, left: number, top: number) => new FakeButton(name, { left, top, width: 100, height: 30 });
    const items = [at('A', 0, 0), at('B', 120, 0), at('C', 0, 40), at('D', 120, 40), at('E', 0, 80)];
    const nav = createModalNav(asEl(new FakeContainer()), { getItems: () => items.map(asBtn) });
    nav.reset();
    return { items, nav };
  }

  it('nodding down / up moves to the nearest item of the next / previous row, keeping the column', () => {
    const { items, nav } = grid();
    nav.move(0, 1);
    expect(ringedNames(items)).toEqual(['C']);
    nav.move(0, -1);
    expect(ringedNames(items)).toEqual(['A']);
    nav.move(1, 0); // B
    nav.move(0, 1);
    expect(ringedNames(items)).toEqual(['D']);
    nav.move(0, 1); // the last row has one item
    expect(ringedNames(items)).toEqual(['E']);
  });

  it('nodding up from the first row wraps to the last row', () => {
    const { items, nav } = grid();
    nav.move(0, -1);
    expect(ringedNames(items)).toEqual(['E']);
  });

  it('turning right / left moves along the row-major order, across rows', () => {
    const { items, nav } = grid();
    nav.move(1, 0);
    expect(ringedNames(items)).toEqual(['B']);
    nav.move(1, 0);
    expect(ringedNames(items)).toEqual(['C']);
    nav.move(-1, 0);
    expect(ringedNames(items)).toEqual(['B']);
  });
});

describe('C.3 range item (voice match threshold)', () => {
  // Validates: v9 C.3 (head right/left steps the threshold by 0.05; the ring stays on the item)
  it('right / left on the focused range item step by +0.05 / -0.05 and keep the focus there', () => {
    const { items, steps, nav } = flat();
    nav.reset();
    nav.move(0, 1); // B, the range item
    expect(ringedNames(items)).toEqual(['B']);
    expect(nav.move(1, 0)).toBe(true);
    expect(nav.move(-1, 0)).toBe(true);
    expect(nav.move(1, 0)).toBe(true);
    expect(steps).toEqual([['B', 0.05], ['B', -0.05], ['B', 0.05]]);
    expect(ringedNames(items)).toEqual(['B']);
  });

  it('nodding up / down leaves the range item instead of stepping it', () => {
    const { items, steps, nav } = flat();
    nav.reset();
    nav.move(0, 1);
    nav.move(0, 1);
    expect(ringedNames(items)).toEqual(['C']);
    expect(steps).toEqual([]);
  });

  it('a range item steps nothing when it is not the focused one', () => {
    const { steps, nav } = flat();
    nav.reset(); // A
    nav.move(1, 0);
    expect(steps).toEqual([]);
  });
});

describe('B.2 selecting the focused item', () => {
  it('activateFocused clicks the focused item and says so', () => {
    const { items, nav } = flat();
    nav.reset();
    nav.move(0, 1); nav.move(0, 1);
    expect(nav.activateFocused()).toBe(true);
    expect(items.map((b) => b.clicks)).toEqual([0, 0, 1, 0]);
  });

  it('a disabled or hidden focused item is not clicked', () => {
    const { items, nav } = flat();
    nav.reset();
    items[0]!.disabled = true;
    expect(nav.activateFocused()).toBe(false);
    items[0]!.disabled = false;
    items[0]!.hidden = true;
    expect(nav.activateFocused()).toBe(false);
    expect(items.map((b) => b.clicks)).toEqual([0, 0, 0, 0]);
  });

  it('the ring follows the item list: when the focused item disappears the first item takes it', () => {
    const items = ['A', 'B', 'C'].map((n) => new FakeButton(n));
    let visible = items.slice();
    const nav = createModalNav(asEl(new FakeContainer()), { getItems: () => visible.map(asBtn) });
    nav.reset();
    nav.move(0, 1); nav.move(0, 1); // C
    expect(ringedNames(items)).toEqual(['C']);
    visible = [items[0]!, items[1]!];
    nav.sync();
    expect(ringedNames(items)).toEqual(['A']);
  });

  it('setFocused ignores an element that is not one of the items', () => {
    const { items, nav } = flat();
    nav.reset();
    nav.setFocused(asBtn(new FakeButton('stranger')));
    expect(ringedNames(items)).toEqual([]);
    nav.setFocused(asBtn(items[2]!));
    expect(ringedNames(items)).toEqual(['C']);
  });
});
