// Task 10.4 — listen card "What is heard" (R4.11, R?-heard-feedback; ga/findings.md §2, cd "Âm đang nghe").
// Big tentative label with confidence, per-class bars with the MEAN_POSTERIOR_MIN mark, the latest result (held by
// the heard model), a three-row ticker with an actionable hint per rejection, and dB / YIN / SFM numbers.
// Updates coalesce: however often `update` runs, the card paints at most once per animation frame, and only when
// the visible text changed. Screen-reader text is announced once per result transition (never per hop).
import { CONSTANTS } from '@vj/dsp';

const { MEAN_POSTERIOR_MIN } = CONSTANTS.burst;

/** Structural view of hud/'s HeardState (ui/ may not import hud/). */
export interface ListenView {
  readonly tier: 'silent' | 'noise' | 'uncalibrated' | 'voiced';
  readonly label: 0 | 1 | 2 | null;
  readonly posteriors: readonly [number, number, number] | null;
  readonly result: Readonly<{ ok: boolean; tMs: number; text: string; hint: string }> | null;
  readonly ticker: readonly Readonly<{ tMs: number; ok: boolean; text: string; hint: string; stale: boolean }>[];
  readonly diag: Readonly<{ levelDb: number; floorDb: number; voicing: number | null; flatness: number | null }> | null;
}

export interface ListenInput {
  readonly heard: ListenView | null;
  readonly labels: readonly [string, string, string];
  readonly calibrated: boolean;
  /** State pill text and tone (Ready, Locked, Voice-Rest, Rest). */
  readonly state: Readonly<{ text: string; tone: 'ok' | 'warn' | 'info' | 'off' }>;
}

export interface ListenCard {
  readonly el: HTMLElement;
  /** Stores the latest input and asks for one paint on the next animation frame. */
  update(v: ListenInput): void;
  /** Paints count, for diagnostics and tests. */
  paints(): number;
  destroy(): void;
}

export const LISTEN_CSS = `
#gb-listen{width:300px;padding:12px 14px;display:grid;gap:9px;font-size:13px}
#gb-listen header{display:flex;align-items:center;justify-content:space-between;gap:8px}
#gb-listen h2{margin:0;font-size:15px;font-weight:700;letter-spacing:-0.01em}
.gb-pill{font-size:11.5px;font-weight:600;padding:2px 9px;border-radius:999px;border:1.5px solid currentColor;background:var(--vj-bg)}
.gb-pill.ok{color:var(--vj-state-open);background:var(--vj-state-open-soft)}
.gb-pill.warn{color:var(--vj-state-warn);background:var(--vj-state-warn-soft);border-style:solid;border-width:2px}
.gb-pill.info{color:var(--vj-focus);background:var(--vj-focus-soft)}
.gb-pill.off{color:var(--vj-state-closed);border-style:dashed}
.gb-hear{border:1.5px solid var(--vj-edge);border-radius:var(--r-sm);padding:8px 10px;background:var(--vj-bg);min-height:56px}
.gb-hear.noise{border-style:dashed;border-color:var(--vj-state-warn);background:var(--vj-state-warn-soft)}
.gb-hear.voiced{border-color:var(--vj-focus);background:var(--vj-focus-soft)}
.gb-hear.acc{border-color:var(--vj-state-open);border-width:2px;background:var(--vj-state-open-soft)}
.gb-hear.rej{border-color:var(--vj-state-error);border-width:2px;border-style:dashed;background:var(--vj-state-error-soft)}
.gb-hear b{font-size:21px;font-weight:700;line-height:1.2}
.gb-hear .num{font-variant-numeric:tabular-nums;font-weight:700;margin-left:6px}
.gb-hear small{display:block;color:var(--vj-text-muted);font-size:12px;margin-top:2px}
.gb-bars{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.gb-bar{display:grid;gap:3px;font-size:12px}
.gb-bar span{display:flex;justify-content:space-between}
.gb-bar i{position:relative;display:block;height:7px;border-radius:999px;background:var(--vj-surface-raised);border:1px solid var(--vj-edge);overflow:visible}
.gb-bar i u{position:absolute;inset:0 auto 0 0;border-radius:999px;background:var(--vj-state-closed)}
.gb-bar.lead i u{background:var(--vj-focus)}
.gb-bar i s{position:absolute;top:-3px;bottom:-3px;width:2px;border-radius:1px;background:var(--vj-text)}
.gb-ticker{margin:0;padding:0;list-style:none;display:grid;gap:4px}
.gb-ticker li{font-size:12px;line-height:1.3}
.gb-ticker li:first-child{font-size:13px}
.gb-ticker li.acc::before{content:"✓ ";color:var(--vj-state-open);font-weight:700}
.gb-ticker li.rej::before{content:"✗ ";color:var(--vj-state-error);font-weight:700}
.gb-ticker li.stale{color:var(--vj-text-muted)}
.gb-ticker li small{display:block;color:var(--vj-text-muted)}
.gb-diag{font-size:11.5px;color:var(--vj-text-muted);font-variant-numeric:tabular-nums;padding-top:4px;border-top:1px solid var(--vj-surface-raised)}
`;

const pct = (x: number): string => `${Math.round(x * 100)}%`;

/** Pure text of the label box: what the user reads first. */
export function hearText(v: ListenInput): Readonly<{ main: string; num: string; sub: string; cls: string }> {
  const h = v.heard;
  if (h === null) return { main: '· off', num: '', sub: 'Microphone is off.', cls: '' };
  if (h.result !== null) {
    const acc = h.result.ok;
    return { main: acc ? `✓ ${h.result.text}` : `✗ ${h.result.text}`, num: '', sub: acc ? 'Accepted' : h.result.hint, cls: acc ? 'acc' : 'rej' };
  }
  if (h.tier === 'silent') return { main: '· quiet', num: '', sub: 'Listening.', cls: '' };
  if (h.tier === 'noise') {
    const sfm = h.diag?.flatness ?? null;
    return { main: '~ noise', num: sfm === null ? '' : `SFM ${sfm.toFixed(2)}`, sub: 'Background sound (rain, fan, keys), not a voice.', cls: 'noise' };
  }
  if (h.tier === 'uncalibrated' || !v.calibrated) {
    const yin = h.diag?.voicing ?? null;
    return { main: 'voice', num: yin === null ? '' : `YIN ${yin.toFixed(2)}`, sub: 'No taught sounds yet: calibrate first.', cls: 'voiced' };
  }
  if (h.label === null) return { main: 'voice …', num: '', sub: 'Tentative: deciding which sound.', cls: 'voiced' };
  const conf = h.posteriors?.[h.label] ?? null;
  return { main: v.labels[h.label] ?? '?', num: conf === null ? '' : pct(conf), sub: 'Tentative: the gate decides after the sound ends.', cls: 'voiced' };
}

export function mountListenCard(doc: Document): ListenCard {
  const win = doc.defaultView;
  const mk = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const el = mk('section', 'gb-fl');
  el.id = 'gb-listen';
  el.setAttribute('aria-label', 'What is heard');
  const head = mk('header');
  const title = mk('h2', '', 'What is heard');
  const pill = mk('span', 'gb-pill off', 'Off');
  head.append(title, pill);
  const box = mk('div', 'gb-hear');
  const main = mk('b');
  const num = mk('span', 'num');
  const sub = mk('small');
  box.append(main, num, sub);
  const bars = mk('div', 'gb-bars');
  bars.setAttribute('aria-hidden', 'true');
  const barEls = ([0, 1, 2] as const).map(() => {
    const b = mk('div', 'gb-bar');
    const top = mk('span');
    const name = mk('em');
    const val = mk('strong');
    top.append(name, val);
    const track = mk('i');
    const fill = mk('u');
    const mark = mk('s');
    mark.style.left = pct(MEAN_POSTERIOR_MIN);
    track.append(fill, mark);
    b.append(top, track);
    bars.append(b);
    return { b, name, val, fill };
  });
  const ticker = mk('ol', 'gb-ticker');
  ticker.setAttribute('aria-label', 'Recent commands');
  const diag = mk('div', 'gb-diag');
  const sr = mk('div', 'sr-only');
  sr.setAttribute('role', 'status');
  sr.setAttribute('aria-live', 'polite');
  sr.setAttribute('aria-atomic', 'true');
  el.append(head, box, bars, ticker, diag, sr);

  let latest: ListenInput | null = null;
  let pending = 0;
  let count = 0;
  let lastKey = '';
  let lastResultT: number | null = null;

  const paint = (): void => {
    pending = 0;
    const v = latest;
    if (v === null) return;
    const h = v.heard;
    const t = hearText(v);
    const tickerKey = h === null ? '' : h.ticker.map((r) => `${r.tMs}${r.ok ? 'a' : 'r'}${r.stale ? 's' : ''}`).join(',');
    const post = h?.posteriors ?? null;
    const key = [v.state.text, v.state.tone, t.main, t.num, t.sub, t.cls, tickerKey, post?.map((p) => Math.round(p * 100)).join(',') ?? '',
      v.labels.join(','), h?.diag?.levelDb.toFixed(0) ?? '', h?.diag?.voicing?.toFixed(2) ?? '', h?.diag?.flatness?.toFixed(2) ?? ''].join('|');
    if (key === lastKey) return;
    lastKey = key;
    count += 1;
    pill.textContent = v.state.text;
    pill.className = `gb-pill ${v.state.tone}`;
    main.textContent = t.main;
    num.textContent = t.num;
    sub.textContent = t.sub;
    box.className = `gb-hear${t.cls ? ` ${t.cls}` : ''}`;
    barEls.forEach((b, i) => {
      const p = post?.[i] ?? 0;
      b.name.textContent = v.labels[i] ?? '';
      b.val.textContent = post === null ? '—' : pct(p);
      b.fill.style.width = pct(p);
      b.b.className = h !== null && h.label === i && post !== null ? 'gb-bar lead' : 'gb-bar';
    });
    ticker.replaceChildren(...(h?.ticker ?? []).map((r) => {
      const li = mk('li', `${r.ok ? 'acc' : 'rej'}${r.stale ? ' stale' : ''}`, r.text);
      if (r.hint) li.append(mk('small', '', r.hint));
      return li;
    }));
    const d = h?.diag ?? null;
    diag.textContent = d === null ? '' : [
      `${d.levelDb.toFixed(0)} dB (${d.levelDb - d.floorDb >= 0 ? '+' : ''}${(d.levelDb - d.floorDb).toFixed(0)} over floor)`,
      `YIN ${d.voicing === null ? '—' : d.voicing.toFixed(2)}`,
      `SFM ${d.flatness === null ? '—' : d.flatness.toFixed(2)}`,
    ].join(' · ');
    // Live region: once per result transition.
    const rt = h?.result?.tMs ?? null;
    if (rt !== null && rt !== lastResultT && h?.result) {
      sr.textContent = h.result.ok ? `Accepted: ${h.result.text}` : `Not accepted: ${h.result.text}. ${h.result.hint}`;
    }
    lastResultT = rt;
  };

  return {
    el,
    update(v) {
      latest = v;
      if (pending !== 0) return;
      if (win?.requestAnimationFrame) pending = win.requestAnimationFrame(paint);
      else paint();
    },
    paints: () => count,
    destroy() {
      if (pending !== 0) win?.cancelAnimationFrame(pending);
      el.remove();
    },
  };
}
