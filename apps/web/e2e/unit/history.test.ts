// Task 14.1 [test] - shape history model (task 9.1): two stacks, one entry per completed shape, batch undo with a
// revision guard, redo that restores the exact batch, a new shape clears redo.
// Validates: R9.8, R?-undo-history (Properties 22, P?-history).
// Spec source: tasks.md 9.1 ("two stacks, one entry per completed shape; `undoBatch(n, revision)` (stale revision
// changes nothing); `redo` restores the exact batch; a new shape clears redo"), design.md Property 22, and the cd
// findings "Undo y feedback" / "Giao dich" (kiroween-research/runs/2026-11-30-clutch-undo/cd/findings.md).
//
// ASSUMED INTERFACE (design.md does not fix names beyond `undoBatch(n, revision)` and `redo`). The module
// `apps/web/src/draw/model/history.ts` is expected to export pure, immutable functions:
//   createHistory(): History
//   commit(h, op): History            one completed shape; clears redo; changes `revision`
//   undoBatch(h, n, revision): History removes the newest n shapes as ONE batch iff `revision === h.revision`
//   redo(h): History                  restores the most recently removed batch, same order
// and `History` exposes `shapes` (or `operations`) and a numeric `revision`. If the implementation uses other
// names, change only the `bind()` adapter below. Until the module exists every test here fails with a clear
// "not implemented" error: that is the expected-failing state, not a defect of the tests.

import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Operation } from '../../src/draw/model/state.ts';

const RUNS = { numRuns: 100, seed: 20261129 } as const;

// ---- adapter to the assumed interface --------------------------------------------------------------

type History = Readonly<{ revision: number }> & Readonly<Record<string, unknown>>;

interface HistoryApi {
  createHistory(): History;
  commit(h: History, op: Operation): History;
  undoBatch(h: History, n: number, revision: number): History;
  redo(h: History): History;
}

let cached: HistoryApi | undefined;

async function bind(): Promise<HistoryApi> {
  if (cached !== undefined) return cached;
  let mod: Record<string, unknown>;
  try {
    mod = await import('../../src/draw/model/history.ts') as Record<string, unknown>;
  } catch (cause) {
    throw new Error('apps/web/src/draw/model/history.ts is not implemented yet (task 9.1): expected-failing', { cause });
  }
  for (const name of ['createHistory', 'commit', 'undoBatch', 'redo']) {
    if (typeof mod[name] !== 'function') throw new Error(`history.ts does not export ${name}() (task 9.1): expected-failing`);
  }
  cached = mod as unknown as HistoryApi;
  return cached;
}

const shapesOf = (h: History): readonly Operation[] => {
  const s = h['shapes'] ?? h['operations'];
  if (!Array.isArray(s)) throw new Error('History exposes neither `shapes` nor `operations`');
  return s as readonly Operation[];
};

/** Recursively freeze, so any in-place mutation by the implementation throws in strict mode. */
function deepFreeze<T>(v: T): T {
  if (typeof v === 'object' && v !== null && !Object.isFrozen(v)) {
    Object.freeze(v);
    for (const k of Object.keys(v)) deepFreeze((v as Record<string, unknown>)[k]);
  }
  return v;
}

/** A distinct Operation per index, so batches and order can be compared exactly. */
const op = (i: number): Operation => ({
  tool: i % 2 === 0 ? 'Line' : 'Circle',
  a: { x: 10 + i, y: 20 + i },
  b: { x: 110 + i, y: 70 + 2 * i },
  colour: '#EA580C',
  widthPx: 3,
});

async function built(n: number): Promise<{ api: HistoryApi; h: History; ops: readonly Operation[] }> {
  const api = await bind();
  const ops = Array.from({ length: n }, (_, i) => op(i));
  let h = api.createHistory();
  for (const o of ops) h = api.commit(h, o);
  return { api, h, ops };
}

// ---- Property 22 / R9.8 ----------------------------------------------------------------------------

describe('history: Property 22 undo', () => {
  // Feature: vocal-joystick, Property 22: Undo
  // Validates: R9.8, R?-undo-history
  it('R9.8: a new history is blank and commit appends exactly one entry in order', async () => {
    const { h, ops } = await built(4);
    expect(shapesOf(h)).toEqual(ops);
    expect(shapesOf((await bind()).createHistory())).toEqual([]);
  });

  it('R9.8: n commits then n single Undos give the blank canvas; each Undo removes exactly the latest', async () => {
    const api = await bind();
    fc.assert(fc.property(fc.integer({ min: 0, max: 12 }), (n) => {
      let h = api.createHistory();
      for (let i = 0; i < n; i++) h = api.commit(h, op(i));
      for (let k = n; k > 0; k--) {
        const before = shapesOf(h);
        h = api.undoBatch(h, 1, h.revision);
        expect(shapesOf(h)).toEqual(before.slice(0, -1));
      }
      expect(shapesOf(h)).toHaveLength(0);
    }), RUNS);
  });

  it('R9.8: n commits then one batch Undo of n gives the blank canvas too', async () => {
    const api = await bind();
    fc.assert(fc.property(fc.integer({ min: 1, max: 12 }), (n) => {
      let h = api.createHistory();
      for (let i = 0; i < n; i++) h = api.commit(h, op(i));
      h = api.undoBatch(h, n, h.revision);
      expect(shapesOf(h)).toHaveLength(0);
    }), RUNS);
  });

  it('R9.8: Undo on a blank canvas is a no-op and leaves nothing to redo', async () => {
    const api = await bind();
    const h0 = api.createHistory();
    const h1 = api.undoBatch(h0, 1, h0.revision);
    expect(shapesOf(h1)).toEqual([]);
    expect(shapesOf(api.redo(h1))).toEqual([]);
  });

  it('batch size is clamped to the shapes that exist; 0 and negative sizes change nothing', async () => {
    await expect((async () => {
      const { api, h, ops } = await built(5);
      expect(shapesOf(api.undoBatch(h, 99, h.revision))).toEqual([]);
      expect(shapesOf(api.undoBatch(h, 0, h.revision))).toEqual(ops);
      expect(shapesOf(api.undoBatch(h, -3, h.revision))).toEqual(ops);
      // a clamped batch is one batch: one redo restores all five
      const gone = api.undoBatch(h, 99, h.revision);
      expect(shapesOf(api.redo(gone))).toEqual(ops);
    })()).resolves.toBeUndefined();
  });

  it('for any n of m shapes the batch Undo removes exactly the newest n, in one step', async () => {
    const api = await bind();
    fc.assert(fc.property(fc.integer({ min: 1, max: 12 }), fc.integer({ min: 1, max: 12 }), (m, n) => {
      let h = api.createHistory();
      for (let i = 0; i < m; i++) h = api.commit(h, op(i));
      const k = Math.min(n, m);
      const after = api.undoBatch(h, n, h.revision);
      expect(shapesOf(after)).toEqual(shapesOf(h).slice(0, m - k));
      // negative control: nothing but the tail was removed
      expect(shapesOf(after).length).toBe(m - k);
    }), RUNS);
  });
});

// ---- redo ------------------------------------------------------------------------------------------

describe('history: redo restores the exact batch', () => {
  // Feature: vocal-joystick, Property P?-history: two stacks, batch redo, new shape clears redo
  // Validates: R9.8, R?-undo-history
  it('Undo of n then Redo restores the same shapes in the same order (single shape and batch)', async () => {
    const api = await bind();
    fc.assert(fc.property(fc.integer({ min: 1, max: 10 }), fc.integer({ min: 1, max: 10 }), (m, n) => {
      let h = api.createHistory();
      for (let i = 0; i < m; i++) h = api.commit(h, op(i));
      const before = shapesOf(h);
      const undone = api.undoBatch(h, n, h.revision);
      expect(shapesOf(api.redo(undone))).toEqual(before);
    }), RUNS);
  });

  it('one Redo restores one batch, newest batch first (LIFO)', async () => {
    const { api, h, ops } = await built(6);
    const a = api.undoBatch(h, 3, h.revision); // removes 3,4,5
    const b = api.undoBatch(a, 1, a.revision); // removes 2
    expect(shapesOf(b)).toEqual(ops.slice(0, 2));
    const r1 = api.redo(b);
    expect(shapesOf(r1)).toEqual(ops.slice(0, 3)); // only the 1-batch came back
    const r2 = api.redo(r1);
    expect(shapesOf(r2)).toEqual(ops); // then the 3-batch, original order
    expect(shapesOf(api.redo(r2))).toEqual(ops); // nothing left: no-op
  });

  it('three single Undos need three Redos; one batch Undo of three needs one', async () => {
    const { api, h, ops } = await built(5);
    let s = h;
    for (let i = 0; i < 3; i++) s = api.undoBatch(s, 1, s.revision);
    let r = s;
    for (let i = 1; i <= 3; i++) {
      r = api.redo(r);
      expect(shapesOf(r)).toHaveLength(2 + i);
    }
    expect(shapesOf(r)).toEqual(ops);

    const batch = api.undoBatch(h, 3, h.revision);
    expect(shapesOf(api.redo(batch))).toEqual(ops); // one Redo
  });

  it('Redo on an empty redo stack is a no-op', async () => {
    const { api, h, ops } = await built(3);
    expect(shapesOf(api.redo(h))).toEqual(ops);
  });

  it('a new shape clears the whole redo stack (cd: commit hình mới xóa toàn bộ redo)', async () => {
    const api = await bind();
    fc.assert(fc.property(fc.integer({ min: 1, max: 8 }), fc.integer({ min: 1, max: 8 }), (m, n) => {
      let h = api.createHistory();
      for (let i = 0; i < m; i++) h = api.commit(h, op(i));
      const undone = api.undoBatch(h, n, h.revision);
      const fresh = api.commit(undone, op(100));
      const afterRedo = api.redo(fresh);
      expect(shapesOf(afterRedo)).toEqual(shapesOf(fresh));
      expect(shapesOf(fresh).at(-1)).toEqual(op(100));
    }), RUNS);
  });

  it('negative control: a failed (stale) Undo does not create a redo entry, and a no-op Redo does not clear anything', async () => {
    const { api, h, ops } = await built(4);
    const stale = api.undoBatch(h, 2, h.revision + 1);
    expect(shapesOf(stale)).toEqual(ops);
    expect(shapesOf(api.redo(stale))).toEqual(ops); // nothing was pushed to redo
    // redo of nothing keeps a later real redo intact
    const undone = api.undoBatch(h, 2, h.revision);
    expect(shapesOf(api.redo(undone))).toEqual(ops);
  });
});

// ---- revision guard --------------------------------------------------------------------------------

describe('history: stale revision changes nothing', () => {
  // Feature: vocal-joystick, Property P?-history: stale revision
  // Validates: R?-undo-history ("Revision sai ... yêu cầu xác nhận mới")
  it('commit, Undo and Redo each change the revision', async () => {
    const { api, h } = await built(3);
    const u = api.undoBatch(h, 1, h.revision);
    const r = api.redo(u);
    const c = api.commit(r, op(50));
    const revs = [h.revision, u.revision, r.revision, c.revision];
    expect(new Set(revs).size).toBe(4);
  });

  it('Undo with any revision other than the current one leaves the shapes and the redo stack unchanged', async () => {
    const api = await bind();
    fc.assert(fc.property(
      fc.integer({ min: 1, max: 8 }), fc.integer({ min: 1, max: 8 }),
      fc.integer({ min: -3, max: 3 }).filter((d) => d !== 0),
      (m, n, delta) => {
        let h = api.createHistory();
        for (let i = 0; i < m; i++) h = api.commit(h, op(i));
        const before = shapesOf(h);
        const after = api.undoBatch(h, n, h.revision + delta);
        expect(shapesOf(after)).toEqual(before);
        expect(shapesOf(api.redo(after))).toEqual(before);
      }), RUNS);
  });

  it('a revision read before another shape was committed is stale afterwards', async () => {
    const { api, h } = await built(3);
    const opened = h.revision; // the History panel was opened here
    const later = api.commit(h, op(9));
    const out = api.undoBatch(later, 2, opened);
    expect(shapesOf(out)).toEqual(shapesOf(later));
    // a fresh read of the revision works
    expect(shapesOf(api.undoBatch(later, 2, later.revision))).toHaveLength(2);
  });

  it('a revision read before an Undo is stale afterwards (the same panel cannot confirm twice)', async () => {
    const { api, h } = await built(4);
    const opened = h.revision;
    const first = api.undoBatch(h, 2, opened);
    const second = api.undoBatch(first, 2, opened);
    expect(shapesOf(second)).toEqual(shapesOf(first));
  });
});

// ---- purity ---------------------------------------------------------------------------------------

describe('history: pure and immutable', () => {
  it('no function mutates its input and the same input gives equal results', async () => {
    const api = await bind();
    const { h } = await built(4);
    const frozen = deepFreeze(structuredClone(h));
    expect(() => api.commit(frozen, op(7))).not.toThrow();
    expect(() => api.undoBatch(frozen, 2, frozen.revision)).not.toThrow();
    expect(() => api.undoBatch(frozen, 2, frozen.revision + 1)).not.toThrow();
    expect(() => api.redo(frozen)).not.toThrow();
    expect(api.undoBatch(frozen, 2, frozen.revision)).toEqual(api.undoBatch(frozen, 2, frozen.revision));
    const undone = deepFreeze(api.undoBatch(h, 2, h.revision));
    expect(() => api.redo(undone)).not.toThrow();
  });
});

// ---- differential test against a plain reference model -----------------------------------------------

describe('history: random action sequences agree with a reference model', () => {
  // Feature: vocal-joystick, Property P?-history: for any sequence of commit/Undo/Redo/stale Undo the shapes equal
  // those of two plain arrays (undo list + stack of redo batches).
  // Validates: R9.8, R?-undo-history
  type Act =
    | Readonly<{ k: 'commit' }>
    | Readonly<{ k: 'undo'; n: number }>
    | Readonly<{ k: 'stale'; n: number }>
    | Readonly<{ k: 'redo' }>;
  const actArb: fc.Arbitrary<Act> = fc.oneof(
    fc.constant<Act>({ k: 'commit' }),
    fc.integer({ min: 0, max: 6 }).map<Act>((n) => ({ k: 'undo', n })),
    fc.integer({ min: 1, max: 6 }).map<Act>((n) => ({ k: 'stale', n })),
    fc.constant<Act>({ k: 'redo' }),
  );

  it('shapes always equal the reference model', async () => {
    const api = await bind();
    fc.assert(fc.property(fc.array(actArb, { maxLength: 40 }), (acts) => {
      let h = api.createHistory();
      let shapes: Operation[] = [];
      let redoBatches: Operation[][] = [];
      let next = 0;
      for (const a of acts) {
        if (a.k === 'commit') {
          const o = op(next++);
          h = api.commit(h, o);
          shapes = [...shapes, o];
          redoBatches = [];
        } else if (a.k === 'undo') {
          h = api.undoBatch(h, a.n, h.revision);
          const k = Math.min(a.n, shapes.length);
          if (k > 0) {
            redoBatches = [...redoBatches, shapes.slice(shapes.length - k)];
            shapes = shapes.slice(0, shapes.length - k);
          }
        } else if (a.k === 'stale') {
          h = api.undoBatch(h, a.n, h.revision - 1);
        } else {
          h = api.redo(h);
          const batch = redoBatches.at(-1);
          if (batch !== undefined) {
            redoBatches = redoBatches.slice(0, -1);
            shapes = [...shapes, ...batch];
          }
        }
        expect(shapesOf(h)).toEqual(shapes);
      }
    }), RUNS);
  });
});

// ---- the cd counting scenario at model level ---------------------------------------------------------

describe('history: cd count scenario 5 -> 5 -> 4 -> 4 -> 1 -> 4 -> 3 -> 4', () => {
  // Validates: R9.8, R?-undo-history. Draft/Menu/History-view cancels never touch the history, so the model
  // calls are: commit x5, (cancels: none), Undo 1, (cancel History: none), Undo 3, Redo, Undo 1, commit.
  it('counts follow the table and the three batch IDs are exactly the highlighted three', async () => {
    const { api, h, ops } = await built(5);
    const counts: number[] = [shapesOf(h).length]; // 5
    counts.push(shapesOf(h).length); // 5: draft / Menu cancelled, history untouched

    let s = api.undoBatch(h, 1, h.revision); // oo at Move
    counts.push(shapesOf(s).length); // 4
    const four = shapesOf(s);
    counts.push(shapesOf(s).length); // 4: History opened and closed without confirming

    const highlighted = four.slice(-3); // the three the panel shows
    s = api.undoBatch(s, 3, s.revision); // confirmed "Undo 3"
    counts.push(shapesOf(s).length); // 1
    expect(four.slice(0, 1)).toEqual(shapesOf(s));
    expect(four.filter((o) => !shapesOf(s).includes(o))).toEqual(highlighted);

    s = api.redo(s); // one Redo restores the batch
    counts.push(shapesOf(s).length); // 4
    expect(shapesOf(s)).toEqual(four);

    s = api.undoBatch(s, 1, s.revision);
    counts.push(shapesOf(s).length); // 3

    s = api.commit(s, op(77)); // a new shape
    counts.push(shapesOf(s).length); // 4
    expect(counts).toEqual([5, 5, 4, 4, 1, 4, 3, 4]);
    expect(shapesOf(api.redo(s))).toEqual(shapesOf(s)); // redo is void after the new shape
    expect(shapesOf(s).slice(0, 3)).toEqual(ops.slice(0, 3));
  });
});
