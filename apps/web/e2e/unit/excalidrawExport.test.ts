// Excalidraw export - envelope, per-tool mapping, stamps, fills, erasers, determinism and element invariants.
// Validates: apps/web/src/draw/render/excalidraw.ts (exportExcalidraw, excalidrawFileName); mapping table in its header.
// Interface source: DrawOperation in src/model/index.ts, STAMPS in src/draw/model/stamps.ts.
// Seeds: fast-check seed 20261204.

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Point } from '@vj/contracts';
import type { DrawOperation, StampTool } from '../../src/model/index.ts';
import { STAMPS, stampBounds } from '../../src/draw/model/stamps.ts';
import type { Stamp } from '../../src/draw/model/stamps.ts';
import { exportExcalidraw, excalidrawFileName } from '../../src/draw/render/excalidraw.ts';
import type { ExcalidrawExportOptions } from '../../src/draw/render/excalidraw.ts';

const SEED = 20261204;
const NOW = 1_764_000_000_000;
const OPTS: ExcalidrawExportOptions = { width: 800, height: 600, now: NOW };

type El = Record<string, unknown> & { id: string; type: string };
interface Parsed {
  type: string; version: number; elements: El[]; appState: { viewBackgroundColor: string };
  files: Record<string, { dataURL: string; mimeType: string; id: string }>;
}

const BASE_KEYS = ['id', 'type', 'x', 'y', 'width', 'height', 'angle', 'strokeColor', 'backgroundColor', 'fillStyle',
  'strokeWidth', 'strokeStyle', 'roughness', 'opacity', 'groupIds', 'frameId', 'roundness', 'seed', 'version',
  'versionNonce', 'isDeleted', 'boundElements', 'updated', 'link', 'locked'] as const;

const pt = (x: number, y: number): Point => ({ x, y });
const op = (tool: DrawOperation['tool'], a: Point, b: Point, extra: Partial<DrawOperation> = {}): DrawOperation =>
  ({ tool, a, b, colour: '#ff6600', widthPx: 4, ...extra });
const run = (ops: readonly DrawOperation[], opts: ExcalidrawExportOptions = OPTS) => {
  const out = exportExcalidraw(ops, opts);
  return { out, file: JSON.parse(out.json) as Parsed };
};
const one = (o: DrawOperation): El => {
  const { file } = run([o]);
  expect(file.elements).toHaveLength(1);
  return file.elements[0]!;
};

function expectInvariants(elements: readonly El[]): void {
  const ids = new Set<string>();
  for (const e of elements) {
    for (const k of BASE_KEYS) expect(e, `${e.id} missing ${k}`).toHaveProperty(k);
    for (const k of ['x', 'y', 'width', 'height'] as const) {
      expect(typeof e[k]).toBe('number');
      expect(Number.isFinite(e[k] as number), `${e.id}.${k}`).toBe(true);
    }
    expect(ids.has(e.id), `duplicate id ${e.id}`).toBe(false);
    ids.add(e.id);
  }
}

describe('exportExcalidraw envelope', () => {
  it('writes a v2 excalidraw document', () => {
    const { out, file } = run([op('Line', pt(0, 0), pt(10, 10))]);
    expect(file.type).toBe('excalidraw');
    expect(file.version).toBe(2);
    expect(Array.isArray(file.elements)).toBe(true);
    expect(file.appState.viewBackgroundColor).toBe('#ffffff');
    expect(typeof file.files).toBe('object');
    expect(file.files).not.toBeNull();
    expect(out.elementCount).toBe(file.elements.length);
  });

  it('empty operations -> no elements', () => {
    const { out, file } = run([]);
    expect(out.elementCount).toBe(0);
    expect(out.skippedErasers).toBe(0);
    expect(out.fillCount).toBe(0);
    expect(file.elements).toEqual([]);
    expect(file.files).toEqual({});
  });
});

describe('exportExcalidraw per tool', () => {
  it('Line -> one line element with relative points, box and style', () => {
    const e = one(op('Line', pt(10, 20), pt(40, 5), { colour: '#112233', widthPx: 6 }));
    expect(e.type).toBe('line');
    expect(e.points).toEqual([[0, 0], [30, -15]]);
    expect([e.x, e.y]).toEqual([10, 20]);
    expect([e.width, e.height]).toEqual([30, 15]);
    expect(e.strokeColor).toBe('#112233');
    expect(e.strokeWidth).toBe(6);
  });

  it('Circle -> ellipse centred on a with radius |ab|', () => {
    const e = one(op('Circle', pt(100, 100), pt(103, 104)));
    expect(e.type).toBe('ellipse');
    expect(e.x).toBe(95);
    expect(e.y).toBe(95);
    expect(e.width).toBe(10);
    expect(e.height).toBe(10);
    expect(e.strokeColor).toBe('#ff6600');
  });

  it('Circle with a == b is skipped (radius 0)', () => {
    expect(run([op('Circle', pt(5, 5), pt(5, 5))]).file.elements).toEqual([]);
  });

  it('Rect -> rectangle with the min-corner box', () => {
    const e = one(op('Rect', pt(50, 40), pt(20, 90)));
    expect(e.type).toBe('rectangle');
    expect([e.x, e.y, e.width, e.height]).toEqual([20, 40, 30, 50]);
  });

  it('Square -> rectangle with half side = max(|dx|, |dy|) around a', () => {
    const e = one(op('Square', pt(100, 100), pt(110, 130)));
    expect(e.type).toBe('rectangle');
    expect([e.x, e.y, e.width, e.height]).toEqual([70, 70, 60, 60]);
  });

  it('Free -> freedraw with relative points from [0,0] and simulatePressure', () => {
    const points = Array.from({ length: 12 }, (_, i) => pt(30 + i * 5, 40 + (i % 3) * 4));
    const e = one(op('Free', points[0]!, points[11]!, { points }));
    expect(e.type).toBe('freedraw');
    const pts = e.points as number[][];
    expect(pts[0]).toEqual([0, 0]);
    expect(pts.length).toBeGreaterThanOrEqual(2);
    expect(e.simulatePressure).toBe(true);
    expect([e.x, e.y]).toEqual([30, 40]);
  });

  it('Curve -> line whose last point is b relative to a', () => {
    const e = one(op('Curve', pt(10, 10), pt(110, 60), { control: pt(60, -40) }));
    expect(e.type).toBe('line');
    const pts = e.points as number[][];
    expect(pts[0]).toEqual([0, 0]);
    expect(pts.length).toBeGreaterThan(2);
    expect(pts[pts.length - 1]![0]).toBeCloseTo(100, 2);
    expect(pts[pts.length - 1]![1]).toBeCloseTo(50, 2);
  });

  it('operation vertices -> one line through them', () => {
    const vertices = [pt(10, 10), pt(60, 12), pt(58, 50), pt(8, 48), pt(10, 10)];
    const e = one(op('Rect', pt(10, 10), pt(60, 50), { vertices }));
    expect(e.type).toBe('line');
    expect(e.points).toEqual([[0, 0], [50, 2], [48, 40], [-2, 38], [0, 0]]);
    expect([e.x, e.y]).toEqual([10, 10]);
  });

  it('ErasePen is skipped and counted', () => {
    const { out, file } = run([
      op('Line', pt(0, 0), pt(5, 5)), op('ErasePen', pt(1, 1), pt(9, 9)), op('ErasePen', pt(2, 2), pt(8, 8)),
    ]);
    expect(out.skippedErasers).toBe(2);
    expect(file.elements).toHaveLength(1);
    expect(out.elementCount).toBe(1);
  });
});

describe('exportExcalidraw stamps', () => {
  it.each(['Ghost', 'Pumpkin'] as const)('%s -> several line elements sharing one groupId', (tool) => {
    const { file } = run([op(tool, pt(200, 200), pt(200, 260), { colour: '#222222', widthPx: 3 })]);
    expect(file.elements.length).toBeGreaterThan(1);
    const groups = new Set(file.elements.map((e) => (e.groupIds as string[]).join('|')));
    expect(groups.size).toBe(1);
    const [group] = [...groups];
    expect(group).toMatch(/^gb-group-\d+$/);
    for (const e of file.elements) {
      expect(e.type).toBe('line');
      expect(e.strokeColor).toBe('#222222');
      expect(e.strokeWidth).toBe(3);
    }
    expectInvariants(file.elements);
  });

  it('keeps stamp elements inside the stamp box', () => {
    const a = pt(200, 200); const b = pt(200, 260);
    const box = stampBounds('Ghost', a, b);
    const { file } = run([op('Ghost', a, b)]);
    for (const e of file.elements) {
      for (const [px, py] of e.points as number[][]) {
        // Sketch wobble and overshoot run a little past the unit box; allow 5% of the box.
        expect((e.x as number) + px!).toBeGreaterThanOrEqual(box.x - 0.05 * box.width);
        expect((e.x as number) + px!).toBeLessThanOrEqual(box.x + 1.05 * box.width);
        expect((e.y as number) + py!).toBeGreaterThanOrEqual(box.y - 0.05 * box.height);
        expect((e.y as number) + py!).toBeLessThanOrEqual(box.y + 1.05 * box.height);
      }
    }
  });

  it('painted parts become closed polygon lines with the stamp colour as background', () => {
    const painted = STAMPS.find((s) => s.paint !== undefined && s.paint.length > 0);
    expect(painted, 'at least one stamp has paint').toBeDefined();
    const { file } = run([op(painted!.id, pt(300, 300), pt(300, 380))]);
    const fills = file.elements.filter((e) => e.backgroundColor !== 'transparent');
    expect(fills.length).toBeGreaterThan(0);
    const colours = new Set(painted!.paint!.map((p) => p.colour));
    for (const e of fills) {
      expect(e.type).toBe('line');
      expect(e.polygon).toBe(true);
      expect(colours.has(e.backgroundColor as string)).toBe(true);
      expect(e.strokeColor).toBe('transparent');
    }
    expect(fills.length).toBeLessThanOrEqual(painted!.paint!.length);
    // Painted parts come before the line art, and every part shares the group.
    expect(file.elements[0]!.backgroundColor).not.toBe('transparent');
    expect(new Set(file.elements.map((e) => (e.groupIds as string[])[0])).size).toBe(1);
    expectInvariants(file.elements);
  });

  it('caption becomes a text element in the group (stamp with a caption)', () => {
    // No built-in stamp has a caption today, so any built-in that does is checked, and a temporary one covers the path.
    const real = STAMPS.filter((s) => s.caption !== undefined);
    const temp: Stamp = {
      id: 'CaptionTest' as StampTool, name: 'CaptionTest', aspect: 'keep', ratio: 1,
      outline: [{ kind: 'move', to: pt(0, 0) }, { kind: 'line', to: pt(1, 0) }, { kind: 'line', to: pt(1, 1) }, { kind: 'line', to: pt(0, 1) }],
      paint: [{ path: 0, colour: '#abcdef' }],
      caption: { text: 'Kiroween', x: 0.5, y: 0.9, size: 0.2, colour: '#123456' },
    };
    (STAMPS as Stamp[]).push(temp);
    try {
      for (const s of [...real, temp]) {
        const { file } = run([op(s.id, pt(100, 100), pt(100, 150))]);
        const texts = file.elements.filter((e) => e.type === 'text');
        expect(texts).toHaveLength(1);
        const t = texts[0]!;
        expect(t.text).toBe(s.caption!.text);
        expect(t.originalText).toBe(s.caption!.text);
        expect(t.strokeColor).toBe(s.caption!.colour);
        expect(typeof t.fontSize).toBe('number');
        expect((t.fontSize as number)).toBeGreaterThanOrEqual(8);
        expect((t.groupIds as string[]).length).toBe(1);
        expect(new Set(file.elements.map((e) => (e.groupIds as string[])[0])).size).toBe(1);
        expectInvariants(file.elements);
      }
    } finally {
      (STAMPS as Stamp[]).splice((STAMPS as Stamp[]).indexOf(temp), 1);
    }
    expect(STAMPS.some((s) => s.id === ('CaptionTest' as StampTool))).toBe(false);
  });
});

describe('exportExcalidraw fills and ordering', () => {
  const fill = op('Fill', pt(1, 1), pt(1, 1), { spans: [1, 0, 3], canvasSize: { width: 800, height: 600 }, colour: '#00ff00' });
  const DATA = 'data:image/png;base64,AAAA';

  it('fills are one image placed first, with the data URL in files', () => {
    const { out, file } = run([op('Line', pt(0, 0), pt(9, 9)), fill, fill, op('Rect', pt(1, 1), pt(5, 5))],
      { ...OPTS, fillImage: { dataUrl: DATA } });
    expect(out.fillCount).toBe(2);
    const first = file.elements[0]!;
    expect(first.type).toBe('image');
    expect(first.fileId).toBeTypeOf('string');
    expect(file.files[first.fileId as string]!.dataURL).toBe(DATA);
    expect(file.files[first.fileId as string]!.mimeType).toBe('image/png');
    expect([first.x, first.y, first.width, first.height]).toEqual([0, 0, 800, 600]);
    expect(file.elements.filter((e) => e.type === 'image')).toHaveLength(1);
    // Order of the other ops is preserved after the image.
    expect(file.elements.map((e) => e.type)).toEqual(['image', 'line', 'rectangle']);
    expect(out.elementCount).toBe(3);
    expectInvariants(file.elements);
  });

  it('no image when fillImage is null or undefined, but fillCount still counts', () => {
    for (const fillImage of [null, undefined]) {
      const { out, file } = run([fill, op('Line', pt(0, 0), pt(9, 9))], { ...OPTS, fillImage });
      expect(out.fillCount).toBe(1);
      expect(file.elements.map((e) => e.type)).toEqual(['line']);
      expect(file.files).toEqual({});
    }
  });

  it('no image when there are no fills even if a fillImage is passed', () => {
    const { out, file } = run([op('Line', pt(0, 0), pt(9, 9))], { ...OPTS, fillImage: { dataUrl: DATA } });
    expect(out.fillCount).toBe(0);
    expect(file.elements.map((e) => e.type)).toEqual(['line']);
    expect(file.files).toEqual({});
  });

  it('preserves operation order', () => {
    const { file } = run([
      op('Circle', pt(50, 50), pt(60, 50)), op('Rect', pt(0, 0), pt(9, 9)), op('Line', pt(0, 0), pt(9, 9)),
      op('Square', pt(40, 40), pt(45, 45)),
    ]);
    expect(file.elements.map((e) => e.type)).toEqual(['ellipse', 'rectangle', 'line', 'rectangle']);
  });
});

describe('exportExcalidraw determinism and invariants', () => {
  it('same input and now -> identical json', () => {
    const ops = [op('Line', pt(0, 0), pt(9, 9)), op('Ghost', pt(200, 200), pt(200, 260)), op('Circle', pt(5, 5), pt(9, 9))];
    expect(exportExcalidraw(ops, OPTS).json).toBe(exportExcalidraw(ops, OPTS).json);
  });

  it('ids are unique across a mixed drawing', () => {
    const { file } = run([
      op('Line', pt(0, 0), pt(9, 9)), op('Halloween', pt(300, 300), pt(300, 380)), op('Ghost', pt(200, 200), pt(200, 260)),
      op('Free', pt(0, 0), pt(9, 9), { points: [pt(0, 0), pt(4, 3), pt(9, 9)] }), op('Curve', pt(0, 0), pt(9, 9)),
    ]);
    expect(file.elements.length).toBeGreaterThan(5);
    expectInvariants(file.elements);
  });

  it('writes now into updated', () => {
    expect(one(op('Line', pt(0, 0), pt(9, 9))).updated).toBe(NOW);
  });

  const coord = fc.integer({ min: -500, max: 1500 });
  const point = fc.record({ x: coord, y: coord });
  const colour = fc.constantFrom('#000000', '#ff6600', '#123abc');
  const common = { colour, widthPx: fc.integer({ min: 1, max: 24 }) };
  const simple = fc.record({
    tool: fc.constantFrom('Line', 'Circle', 'Rect', 'Square'), a: point, b: point, ...common,
  }) as fc.Arbitrary<DrawOperation>;
  const free = fc.record({
    tool: fc.constant('Free' as const), a: point, b: point, ...common, points: fc.array(point, { minLength: 1, maxLength: 40 }),
  }) as fc.Arbitrary<DrawOperation>;

  it('property: Line/Circle/Rect/Square/Free lists keep every element invariant', () => {
    fc.assert(
      fc.property(fc.array(fc.oneof(simple, free), { maxLength: 15 }), (ops) => {
        const { out, file } = run(ops);
        expect(out.elementCount).toBe(file.elements.length);
        expect(out.skippedErasers).toBe(0);
        expect(out.fillCount).toBe(0);
        expectInvariants(file.elements);
        // One element per op at most (degenerate shapes drop out), none for an empty list.
        expect(file.elements.length).toBeLessThanOrEqual(ops.length);
        expect(exportExcalidraw(ops, OPTS).json).toBe(out.json);
      }),
      { seed: SEED, numRuns: 150 },
    );
  });
});

describe('excalidrawFileName', () => {
  it('ends in .excalidraw with no ":" or "." before the extension', () => {
    const name = excalidrawFileName(new Date(Date.UTC(2026, 11, 4, 5, 6, 7, 89)));
    expect(name.endsWith('.excalidraw')).toBe(true);
    const stem = name.slice(0, -'.excalidraw'.length);
    expect(stem).not.toContain(':');
    expect(stem).not.toContain('.');
    expect(name).toBe('ghostbrush-2026-12-04T05-06-07-089Z.excalidraw');
  });

  it('property: any date gives a safe name', () => {
    fc.assert(
      fc.property(fc.date({ min: new Date('1971-01-01T00:00:00Z'), max: new Date('2200-01-01T00:00:00Z'), noInvalidDate: true }), (d) => {
        const name = excalidrawFileName(d);
        const stem = name.slice(0, -'.excalidraw'.length);
        expect(name.endsWith('.excalidraw')).toBe(true);
        expect(stem).not.toMatch(/[:.]/);
      }),
      { seed: SEED, numRuns: 100 },
    );
  });
});
