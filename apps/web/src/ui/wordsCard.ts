// Words-mode guide card (interaction v3, owner request 2026-12-01): step-by-step setup with ticks, what the recogniser
// hears right now, the last utterance with its outcome (so the user knows whether it was understood), a short
// history and example commands. Vietnamese, because the commands are Vietnamese. Pure DOM; paints only on change.
import type { ParseResult, VoiceIntent } from '../model/voiceIntent.ts';

export type WordsStep = 'devices' | 'centre' | 'model' | 'ready';

export interface WordsHeard {
  readonly text: string;
  readonly parse: ParseResult;
  /** Outcome reported by the app after executing (overrides the parse description), e.g. "kích thước không hợp lệ". */
  readonly outcome?: Readonly<{ text: string; tone: 'ok' | 'info' | 'bad' }>;
  /** Some words were dropped for low recogniser confidence. */
  readonly unclear?: boolean;
}

export interface WordsCardView {
  /** Steps already done (in order devices → centre → model → ready). */
  readonly done: ReadonlySet<WordsStep>;
  /** Recentre progress in [0, 1] while the centre is measured. */
  readonly centreProgress: number | null;
  /** Why commands are blocked right now, if they are (face lost, paused, rest). */
  readonly blocked: string | null;
  /** What the user must do next to finish the current action (e.g. point B pending), shown prominently. */
  readonly pending: string | null;
  /** Live eye closure (0 open … 1 closed, user-normalised when an eye profile exists); null hides the meter. */
  readonly eyes?: Readonly<{ left: number; right: number; on: number }> | null;
  /** Short eye message: a detected gesture, the eye-check step or its result. */
  readonly eyeNote?: string | null;
  /** Partial text being heard now. */
  readonly listening: string | null;
  readonly last: WordsHeard | null;
  readonly history: readonly WordsHeard[];
  /** On-screen guide on (owner 2026-12-01): the example commands open; off collapses them (the user can still open). */
  readonly guide?: boolean;
}

export interface WordsCard {
  readonly el: HTMLElement;
  update(v: WordsCardView): void;
  destroy(): void;
}

export const WORDS_CSS = `
#gb-words{width:300px;padding:10px 12px;display:grid;gap:8px;font-size:13px}
#gb-words h2{margin:0;font-size:14px}
#gb-words ol{margin:0;padding:0;list-style:none;display:grid;gap:3px}
#gb-words ol li{display:flex;gap:6px;align-items:baseline;color:var(--vj-text-muted)}
#gb-words ol li::before{content:"○";width:14px;flex:none}
#gb-words ol li.done{color:var(--vj-text)}
#gb-words ol li.done::before{content:"✓";color:var(--vj-state-open);font-weight:700}
#gb-words ol li.now{color:var(--vj-text);font-weight:700}
#gb-words ol li.now::before{content:"▶";color:var(--vj-focus)}
.gb-wbox{border:2px solid var(--vj-edge);border-radius:var(--r-sm);padding:6px 8px;background:var(--vj-bg);min-height:56px}
.gb-wbox.live{border-color:var(--vj-focus)}
.gb-wbox.ok{border-color:var(--vj-state-open);border-width:3px}
.gb-wbox.bad{border-color:var(--vj-state-error);border-width:3px;border-style:double}
.gb-wbox.skip{border-style:dashed}
.gb-wbox b{display:block;font-size:20px;line-height:1.2}
.gb-wbox small{display:block;font-size:12px;color:var(--vj-text-muted)}
.gb-wblock{font-weight:700;color:var(--vj-state-warn)}
.gb-weyes{display:grid;grid-template-columns:auto 1fr;gap:2px 6px;align-items:center;font-size:12px}
.gb-weyes i{position:relative;display:block;height:8px;border-radius:4px;background:var(--vj-edge)}
.gb-weyes i u{position:absolute;inset:0 auto 0 0;border-radius:4px;background:var(--vj-focus)}
.gb-weyes i u.on{background:var(--vj-state-open)}
.gb-weyes i s{position:absolute;top:-2px;bottom:-2px;width:2px;background:var(--vj-text)}
.gb-wnote{font-weight:700;color:var(--vj-state-open)}
.gb-wnext{font-weight:700;font-size:15px;color:var(--vj-focus);border:2px solid var(--vj-focus);border-radius:var(--r-sm);padding:6px 8px}
#gb-words ul{margin:0;padding:0;list-style:none;display:grid;gap:2px;font-size:12px}
#gb-words ul li.ok::before{content:"✓ ";color:var(--vj-state-open);font-weight:700}
#gb-words ul li.bad::before{content:"✗ ";color:var(--vj-state-error);font-weight:700}
#gb-words ul li.skip{color:var(--vj-text-muted)}
#gb-words details summary{cursor:pointer;font-weight:700}
#gb-words details p{margin:4px 0 0;line-height:1.4}
.gb-wtable{margin:4px 0 0;display:grid;grid-template-columns:92px 1fr;gap:4px 8px;font-size:12.5px;line-height:1.35}
.gb-wtable dt{font-weight:700}
.gb-wtable dd{margin:0}
`;

const STEPS: readonly (readonly [WordsStep, string])[] = [
  ['devices', 'Bật camera và micro'],
  ['centre', 'Nhìn vào giữa màn hình 1 giây'],
  ['model', 'Tải bộ nhận giọng nói (lần đầu ~10 giây)'],
  ['ready', 'Trỏ đầu vào chỗ muốn vẽ rồi nói lệnh'],
];

const COLOUR_VI: Record<string, string> = {
  red: 'đỏ', orange: 'cam', yellow: 'vàng', green: 'xanh lá', blue: 'xanh dương', purple: 'tím', black: 'đen',
  white: 'trắng', pink: 'hồng', brown: 'nâu', grey: 'xám',
};

const len = (l: { value: number; unit: string } | undefined): string => (l === undefined ? '' : `${l.value} ${l.unit}`);

/** Vietnamese description of what a recognised command will do. */
export function describeIntent(i: VoiceIntent): string {
  switch (i.kind) {
    case 'shape':
      switch (i.shape) {
        case 'square': return i.side ? `hình vuông cạnh ${len(i.side)}` : 'hình vuông (chọn điểm thứ hai)';
        case 'circle': return i.radius ? `hình tròn bán kính ${len(i.radius)}` : 'hình tròn (chọn điểm thứ hai)';
        case 'rect': return i.width && i.height ? `hình chữ nhật ${len(i.width)} × ${len(i.height)}` : 'hình chữ nhật (chọn điểm thứ hai)';
        case 'curve': return 'đường cong (điểm đầu · điểm cuối · điểm uốn)';
        case 'line': return i.length ? `đường thẳng ${len(i.length)}` : 'đường thẳng (chọn điểm thứ hai)';
        default: {
          const names: Record<string, string> = { triangle: 'tam giác', ellipse: 'elip', star: 'ngôi sao', heart: 'trái tim',
            diamond: 'hình thoi', hexagon: 'lục giác', arrow: 'mũi tên', crescent: 'mặt trăng', cloud: 'đám mây',
            pumpkin: 'bí ngô', ghost: 'con ma', apple: 'quả táo', orange: 'quả cam' };
          const name = names[i.shape]!;
          return i.width && i.height ? `${name} rộng ${len(i.width)} cao ${len(i.height)}`
            : i.size ? `${name} cao ${len(i.size)}` : `${name} (chọn kích thước)`;
        }
      }
    case 'colour': return `đổi màu ${COLOUR_VI[i.colour] ?? i.colour}`;
    case 'undo': return 'hoàn tác';
    case 'redo': return 'làm lại';
    case 'cancel': return 'hủy';
    case 'place': return 'chốt điểm';
    case 'confirm': return 'xong — chốt hình';
    case 'width-thin': return 'nét mảnh (3 px)';
    case 'width-medium': return 'nét vừa (8 px)';
    case 'width-thick': return 'nét đậm (16 px)';
    case 'width-extra': return 'nét rất đậm (32 px)';
    case 'freehand': return 'bút chì (hạ bút)';
    case 'erase-shape': return 'tẩy hình (trỏ vào hình rồi chốt)';
    case 'erase-pen': return 'tẩy nét (hạ tẩy)';
    case 'shapes': return 'mở bảng hình mẫu';
    case 'eye-check': return 'kiểm tra mắt';
    case 'hold': return 'giữ con trỏ';
    case 'release': return 'thả con trỏ';
    case 'recentre': return 'căn giữa con trỏ';
    case 'rest': return 'tạm nghỉ';
    case 'guide-on': return 'bật hướng dẫn';
    case 'guide-off': return 'tắt hướng dẫn';
    case 'resume': return 'tiếp tục';
    default: return i.kind;
  }
  return '';
}

const REFUSAL_VI: Record<string, string> = {
  empty: 'Không nghe rõ',
  unknown: 'Không phải lệnh — bỏ qua',
  ambiguous: 'Lệnh chưa rõ, nói lại cụ thể hơn',
  'missing-dimension': 'Thiếu kích thước',
  'bad-number': 'Số chưa rõ, nói lại số',
};

/** Outcome line and tone for one utterance. */
export function outcomeOf(h: WordsHeard): Readonly<{ text: string; cls: 'ok' | 'bad' | 'skip' }> {
  if (h.outcome?.tone === 'bad') return { text: h.outcome.text, cls: 'bad' };
  if (h.parse.ok) {
    const what = describeIntent(h.parse.intent);
    return { text: h.outcome ? `${what} — ${h.outcome.text}` : what, cls: 'ok' };
  }
  if (h.unclear && (h.parse.reason === 'unknown' || h.parse.reason === 'empty')) {
    return { text: 'Nghe không rõ — nói chậm, rõ từng chữ, gần micro hơn', cls: 'skip' };
  }
  const missing = h.parse.reason === 'missing-dimension' && h.parse.detail?.startsWith('thiếu');
  const text = missing ? h.parse.detail!.replace(/^t/, 'T') : REFUSAL_VI[h.parse.reason] ?? 'Không hiểu';
  return { text, cls: h.parse.reason === 'unknown' || h.parse.reason === 'empty' ? 'skip' : 'bad' };
}

export function mountWordsCard(doc: Document): WordsCard {
  const mk = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const el = mk('section', 'gb-fl');
  el.id = 'gb-words';
  el.setAttribute('aria-label', 'Hướng dẫn');
  const title = mk('h2', '', 'Hướng dẫn');
  const steps = mk('ol');
  const stepEls = STEPS.map(([, text]) => { const li = mk('li', '', text); steps.append(li); return li; });
  const blocked = mk('div', 'gb-wblock');
  const next = mk('div', 'gb-wnext');
  const eyeBox = mk('div', 'gb-weyes');
  const bar = (label: string): { u: HTMLElement; s: HTMLElement } => {
    const i = mk('i'); const u = mk('u'); const s = mk('s'); i.append(u, s);
    eyeBox.append(mk('span', '', label), i);
    return { u, s };
  };
  const barL = bar('Mắt trái');
  const barR = bar('Mắt phải');
  const eyeNote = mk('div', 'gb-wnote');
  eyeNote.setAttribute('aria-live', 'polite');
  next.setAttribute('aria-live', 'assertive');
  const box = mk('div', 'gb-wbox');
  box.setAttribute('aria-live', 'polite');
  const main = mk('b');
  const sub = mk('small');
  box.append(main, sub);
  const histTitle = mk('small', '', 'Gần đây');
  const hist = mk('ul');
  // "Cách dùng" (owner 2026-12-01, docs/HUONG-DAN.md): the frozen interaction as a short table, open while the guide
  // is on; the spoken examples live in a second, closed section.
  const help = mk('details');
  help.open = true;
  const table = mk('dl', 'gb-wtable');
  const HOW: readonly (readonly [string, string])[] = [
    ['Trỏ', 'Quay đầu, con trỏ đi theo (quay phải → sang phải; ngược thì bấm “Đảo chiều” hoặc chốt “Căn giữa”)'],
    ['Chốt', 'Nhắm giữ mắt PHẢI tới khi thanh cạnh con trỏ đầy (0,5 giây), rồi mở mắt (= bấm chuột). Nếu chỉ nhắm được mắt trái thì dùng mắt trái'],
    ['Hủy / Hoàn tác', 'Nhắm giữ mắt TRÁI (0,5 giây): bỏ nét dở hoặc xoá hình vừa vẽ (không có nếu chỉ dùng mắt trái)'],
    ['Giữ con trỏ', 'Nhắm CẢ HAI mắt ~1 giây: con trỏ đứng yên dù đầu di chuyển; làm lại (hoặc nói “thả”) để thả'],
    ['Đường, tròn, chữ nhật', 'Chốt nút → chốt điểm đầu (tâm) → quay đầu → chốt'],
    ['Hình mẫu', 'Chốt “Hình mẫu” → chốt hình → chốt tâm → quay đầu chỉnh độ to → chốt'],
    ['Bút chì', 'Chốt “Bút chì” → chốt trong vùng vẽ (hạ bút) → quay đầu để vẽ → chốt (nhấc bút)'],
    ['Tẩy hình', 'Chốt “Tẩy hình” → trỏ vào hình (viền đỏ) → chốt để xoá (“Làm lại” khôi phục)'],
    ['Tẩy nét', 'Chốt “Tẩy nét” → chốt trong vùng vẽ (hạ tẩy) → quay đầu để tẩy → chốt (nhấc tẩy)'],
    ['Màu, độ dày', 'Chốt ô ở hàng dưới'],
    ['Nghỉ', 'Chốt “Nghỉ”; vẽ tiếp: chốt “Tiếp tục”'],
    ['Không nhắm được 1 mắt', 'Để yên con trỏ trên nút ~1 giây'],
  ];
  for (const [k, v] of HOW) table.append(mk('dt', '', k), mk('dd', '', v));
  help.append(mk('summary', '', 'Cách dùng'), table);
  const voice = mk('details');
  voice.append(
    mk('summary', '', 'Lệnh nói mẫu (không bắt buộc)'),
    mk('p', '', 'Có kích thước (vẽ ngay tại con trỏ): “hình vuông bốn phân”, “hình tròn bán kính hai phân”, “ngôi sao ba phân”, '
      + '“bí ngô bốn phân”, “elip rộng bốn phân cao hai phân”, “đường thẳng năm phân”.'),
    mk('p', '', 'Không kích thước: “hình tròn”, “tam giác”, “trái tim”, “quả táo”, “đường cong”… → quay đầu → “chốt” (hoặc “xong”).'),
    mk('p', '', 'Công cụ: “bút chì” … “xong”, “tẩy hình”, “tẩy nét” … “xong”, “hình mẫu”, “hủy”, “hoàn tác”, “làm lại” · Màu: “màu đỏ”… · Độ dày: “nét mảnh / vừa / đậm / rất đậm”.'),
    mk('p', '', 'Con trỏ: “giữ”, “thả”, “căn giữa” · “tạm nghỉ”, “tiếp tục” · “kiểm tra mắt” · “bật / tắt hướng dẫn”.'),
  );
  el.append(title, help, steps, blocked, next, eyeNote, eyeBox, box, histTitle, hist, voice);

  let lastKey = '';
  let lastGuide: boolean | undefined;
  return {
    el,
    update(v) {
      if (v.guide !== undefined && v.guide !== lastGuide) { lastGuide = v.guide; help.open = v.guide; }
      // Eye bars update every frame (cheap style writes), the rest only when its text changes.
      eyeBox.hidden = !v.eyes;
      if (v.eyes) {
        for (const [b, x] of [[barL, v.eyes.left], [barR, v.eyes.right]] as const) {
          b.u.style.width = `${Math.round(Math.max(0, Math.min(1, x)) * 100)}%`;
          b.u.className = x >= v.eyes.on ? 'on' : '';
          b.s.style.left = `${Math.round(v.eyes.on * 100)}%`;
        }
      }
      eyeNote.hidden = !v.eyeNote;
      eyeNote.textContent = v.eyeNote ?? '';
      const key = JSON.stringify([[...v.done], v.centreProgress, v.blocked, v.pending, v.listening, v.last, v.history]);
      if (key === lastKey) return;
      lastKey = key;
      const firstOpen = STEPS.findIndex(([s]) => !v.done.has(s));
      STEPS.forEach(([s, text], i) => {
        const li = stepEls[i]!;
        li.className = v.done.has(s) ? 'done' : i === firstOpen ? 'now' : '';
        li.textContent = s === 'centre' && v.centreProgress !== null && !v.done.has(s)
          ? `${text} — ${Math.round(v.centreProgress * 100)}%` : text;
      });
      blocked.hidden = v.blocked === null;
      blocked.textContent = v.blocked ?? '';
      next.hidden = v.pending === null;
      next.textContent = v.pending ?? '';
      if (v.listening) {
        box.className = 'gb-wbox live';
        main.textContent = `“${v.listening}…”`;
        sub.textContent = 'Đang nghe…';
      } else if (v.last) {
        const o = outcomeOf(v.last);
        box.className = `gb-wbox ${o.cls}`;
        main.textContent = `“${v.last.text}”`;
        sub.textContent = (o.cls === 'ok' ? '✓ ' : o.cls === 'bad' ? '✗ ' : '') + o.text;
      } else {
        box.className = 'gb-wbox';
        main.textContent = '—';
        sub.textContent = firstOpen === -1 || firstOpen === 3 ? 'Hãy nói một lệnh, ví dụ “hình vuông bốn phân”.' : 'Chưa nghe gì.';
      }
      hist.replaceChildren(...v.history.slice(0, 3).map((h) => {
        const o = outcomeOf(h);
        const li = mk('li', o.cls, `“${h.text}” — ${o.text}`);
        return li;
      }));
      histTitle.hidden = v.history.length === 0;
    },
    destroy() { el.remove(); },
  };
}
