// Send drawing helpers (apps/web/src/ui/shareImage.ts): file naming, PNG file type, Web Share capability checks and outcomes,
// clipboard copy, messenger tab opening, paste hint. Everything is driven by injected fakes; no browser, no network.
// Validates: Send drawing feature (PNG only, leaves the device only through the user's chosen app, clipboard or tab);
// product.md privacy rule (no audio-derived data is sent; only the PNG).
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  MESSENGERS, SHARE_MIME, canShareFile, copyPng, openMessenger, pasteHint, pngFileName, shareFile, toPngFile,
  type ClipboardItemCtor, type MessengerId, type OpenerWindow, type ShareNavigator,
} from '../../src/ui/shareImage.ts';

const SEED = { seed: 20261203, numRuns: 100 } as const;
const IDS: readonly MessengerId[] = ['telegram', 'whatsapp'];
const blob = (): Blob => new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' });
const file = (): File => toPngFile(blob(), 'x.png');
const named = (name: string): Error => { const e = new Error(name); e.name = name; return e; };

describe('pngFileName', () => {
  it('has the ghostbrush-<ISO stamp with : and . replaced by ->.png format', () => {
    expect(pngFileName(new Date('2026-12-03T10:20:30.123Z'))).toBe('ghostbrush-2026-12-03T10-20-30-123Z.png');
  });

  it('is filesystem-safe for any date (no colon, dot other than the extension, or whitespace)', () => {
    fc.assert(fc.property(fc.date({ min: new Date('2000-01-01'), max: new Date('2100-01-01'), noInvalidDate: true }), (d) => {
      const n = pngFileName(d);
      expect(n).toMatch(/^ghostbrush-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z\.png$/);
    }), SEED);
  });

  it('differs for two moments one second apart and is equal for the same instant', () => {
    fc.assert(fc.property(fc.integer({ min: 946684800000, max: 4102444800000 }), (ms) => {
      expect(pngFileName(new Date(ms))).toBe(pngFileName(new Date(ms)));
      expect(pngFileName(new Date(ms))).not.toBe(pngFileName(new Date(ms + 1000)));
    }), SEED);
  });
});

describe('toPngFile', () => {
  it("returns a File with type 'image/png', the given name and the blob's bytes", async () => {
    const f = toPngFile(new Blob([new Uint8Array([1, 2, 3])]), 'a.png');
    expect(f).toBeInstanceOf(File);
    expect(f.type).toBe('image/png');
    expect(SHARE_MIME).toBe('image/png');
    expect(f.name).toBe('a.png');
    expect([...new Uint8Array(await f.arrayBuffer())]).toEqual([1, 2, 3]);
  });

  it('forces image/png even when the source blob has another type', () => {
    expect(toPngFile(new Blob(['x'], { type: 'image/jpeg' }), 'a.png').type).toBe('image/png');
  });
});

describe('canShareFile', () => {
  it('is false for a missing navigator', () => {
    expect(canShareFile(null, file())).toBe(false);
    expect(canShareFile(undefined, file())).toBe(false);
  });
  it('is false without share', () => {
    expect(canShareFile({ canShare: () => true }, file())).toBe(false);
  });
  it('is false without canShare', () => {
    expect(canShareFile({ share: async () => undefined }, file())).toBe(false);
  });
  it('is false when canShare returns false', () => {
    expect(canShareFile({ share: async () => undefined, canShare: () => false }, file())).toBe(false);
  });
  it('is false when canShare throws', () => {
    const nav: ShareNavigator = { share: async () => undefined, canShare: () => { throw new Error('boom'); } };
    expect(canShareFile(nav, file())).toBe(false);
  });
  it('is true when canShare returns true, and canShare receives exactly the file', () => {
    const f = file();
    const seen: unknown[] = [];
    const nav: ShareNavigator = { share: async () => undefined, canShare: (d) => { seen.push(d); return true; } };
    expect(canShareFile(nav, f)).toBe(true);
    expect(seen).toEqual([{ files: [f] }]);
  });
});

describe('shareFile', () => {
  const okNav = (share: ShareNavigator['share']): ShareNavigator => ({ canShare: () => true, share });

  it("returns 'shared' and passes the PNG file and title to share()", async () => {
    const f = file();
    const calls: unknown[] = [];
    const out = await shareFile(okNav(async (d) => { calls.push(d); }), f, 'My drawing');
    expect(out).toBe('shared');
    expect(calls).toEqual([{ files: [f], title: 'My drawing' }]);
    expect((calls[0] as { files: File[] }).files[0]?.type).toBe('image/png');
  });
  it("maps AbortError to 'cancelled'", async () => {
    expect(await shareFile(okNav(async () => { throw named('AbortError'); }), file(), 't')).toBe('cancelled');
  });
  it("maps NotAllowedError to 'unsupported'", async () => {
    expect(await shareFile(okNav(async () => { throw named('NotAllowedError'); }), file(), 't')).toBe('unsupported');
  });
  it("maps any other error to 'failed'", async () => {
    expect(await shareFile(okNav(async () => { throw named('DataError'); }), file(), 't')).toBe('failed');
    expect(await shareFile(okNav(async () => { throw new Error('x'); }), file(), 't')).toBe('failed');
    expect(await shareFile(okNav(async () => { throw 'not an error object'; }), file(), 't')).toBe('failed');
  });
  it("returns 'unsupported' without a navigator, without share, or when canShare is false (share is never called)", async () => {
    expect(await shareFile(null, file(), 't')).toBe('unsupported');
    expect(await shareFile(undefined, file(), 't')).toBe('unsupported');
    let called = false;
    const nav: ShareNavigator = { canShare: () => false, share: async () => { called = true; } };
    expect(await shareFile(nav, file(), 't')).toBe('unsupported');
    expect(called).toBe(false);
  });
});

describe('copyPng', () => {
  class FakeItem { constructor(readonly items: Record<string, Blob | Promise<Blob>>) {} }
  const Item = FakeItem as unknown as ClipboardItemCtor;

  it('is false without a navigator or clipboard or write', async () => {
    expect(await copyPng(null, Item, blob())).toBe(false);
    expect(await copyPng(undefined, Item, blob())).toBe(false);
    expect(await copyPng({}, Item, blob())).toBe(false);
    expect(await copyPng({ clipboard: {} }, Item, blob())).toBe(false);
  });
  it('is false without ClipboardItem (write is not called)', async () => {
    let called = false;
    const nav: ShareNavigator = { clipboard: { write: async () => { called = true; } } };
    expect(await copyPng(nav, undefined, blob())).toBe(false);
    expect(called).toBe(false);
  });
  it('is false when write rejects', async () => {
    const nav: ShareNavigator = { clipboard: { write: async () => { throw named('NotAllowedError'); } } };
    expect(await copyPng(nav, Item, blob())).toBe(false);
  });
  it("is false when write throws synchronously", async () => {
    const nav: ShareNavigator = { clipboard: { write: () => { throw new Error('sync'); } } };
    expect(await copyPng(nav, Item, blob())).toBe(false);
  });
  it("is true on success and writes one ClipboardItem holding {'image/png': blob}", async () => {
    const b = blob();
    const writes: unknown[][] = [];
    const nav: ShareNavigator = { clipboard: { write: async (items) => { writes.push(items); } } };
    expect(await copyPng(nav, Item, b)).toBe(true);
    expect(writes).toHaveLength(1);
    expect(writes[0]).toHaveLength(1);
    const item = writes[0]?.[0] as FakeItem;
    expect(item).toBeInstanceOf(FakeItem);
    expect(Object.keys(item.items)).toEqual(['image/png']);
    expect(item.items['image/png']).toBe(b);
  });
  it('calls write with the clipboard as this (browsers throw on a detached write)', async () => {
    let self: unknown = null;
    const clipboard = { write(this: unknown): Promise<void> { self = this; return Promise.resolve(); } };
    expect(await copyPng({ clipboard }, Item, blob())).toBe(true);
    expect(self).toBe(clipboard);
  });
});

describe('openMessenger', () => {
  it('is false for a null or undefined window', () => {
    expect(openMessenger(null, 'telegram')).toBe(false);
    expect(openMessenger(undefined, 'whatsapp')).toBe(false);
  });
  it('is false when open returns null (popup blocked)', () => {
    expect(openMessenger({ open: () => null }, 'telegram')).toBe(false);
  });
  it('is false when open throws', () => {
    expect(openMessenger({ open: () => { throw new Error('blocked'); } }, 'whatsapp')).toBe(false);
  });
  it.each(IDS)('is true for %s and calls open with the exact url, _blank, noopener,noreferrer', (id) => {
    const calls: unknown[][] = [];
    const win: OpenerWindow = { open: (...a) => { calls.push(a); return {}; } };
    expect(openMessenger(win, id)).toBe(true);
    expect(calls).toEqual([[MESSENGERS[id].url, '_blank', 'noopener,noreferrer']]);
  });
});

describe('pasteHint', () => {
  it.each(IDS)('uses Ctrl+V on non-mac and the command key on mac for %s, and names the messenger', (id) => {
    const win = pasteHint(id, false);
    const mac = pasteHint(id, true);
    expect(win).toContain('Ctrl+V');
    expect(win).not.toContain('⌘');
    expect(mac).toContain('⌘V');
    expect(mac).not.toContain('Ctrl');
    expect(win).toContain(MESSENGERS[id].label);
    expect(mac).toContain(MESSENGERS[id].label);
  });
});

describe('MESSENGERS', () => {
  it('lists telegram and whatsapp with matching ids', () => {
    expect(Object.keys(MESSENGERS).sort()).toEqual(['telegram', 'whatsapp']);
    for (const id of IDS) expect(MESSENGERS[id].id).toBe(id);
  });
  it.each(IDS)('%s url is https, parseable, and has a label', (id) => {
    const m = MESSENGERS[id];
    expect(m.url.startsWith('https://')).toBe(true);
    expect(new URL(m.url).protocol).toBe('https:');
    expect(m.label.length).toBeGreaterThan(0);
  });
});
