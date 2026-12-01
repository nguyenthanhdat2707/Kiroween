// Words-mode guide card (interaction v3, owner request 2026-12-01): step-by-step setup with ticks, what the recogniser
// hears right now, the last utterance with its outcome (so the user knows whether it was understood), a short
// history and example commands. Vietnamese, because the commands are Vietnamese. Pure DOM; paints only on change.
import type { ParseResult, VoiceIntent, VoiceLanguage } from '../model/voiceIntent.ts';

export type WordsStep = 'devices' | 'centre' | 'model' | 'ready';

export interface WordsHeard {
  readonly text: string;
  readonly parse: ParseResult;
  /** Outcome reported by the app after executing (overrides the parse description), e.g. "kích thước không hợp lệ". */
  readonly outcome?: Readonly<{ text: string; tone: 'ok' | 'info' | 'bad' }>;
  /** Some words were dropped for low recogniser confidence. */
  readonly unclear?: boolean;
  /** Gated by "Chỉ nghe giọng tôi". */
  readonly gated?: 'other-speaker' | 'not-enough-voice';
  readonly matchedBy?: 'asr' | 'dtw';
}

export interface WordsCardView {
  /** Active spoken command language ('vi' | 'en'). */
  readonly language?: VoiceLanguage;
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
#gb-words{width:308px;padding:12px 14px;display:grid;gap:9px;font-size:13px}
#gb-words h2{margin:0;font-size:15px;font-weight:700;letter-spacing:-0.01em;padding-bottom:6px;border-bottom:1px solid var(--vj-edge)}
#gb-words ol{margin:0;padding:0;list-style:none;display:grid;gap:4px;font-size:12.5px}
#gb-words ol li{display:flex;gap:7px;align-items:baseline;color:var(--vj-text-muted);line-height:1.35}
#gb-words ol li::before{content:"○";width:14px;flex:none;text-align:center}
#gb-words ol li.done{color:var(--vj-text)}
#gb-words ol li.done::before{content:"✓";color:var(--vj-state-open);font-weight:700}
#gb-words ol li.now{color:var(--vj-text);font-weight:600}
#gb-words ol li.now::before{content:"▶";color:var(--vj-focus);font-size:11px}
.gb-wbox{border:1.5px solid var(--vj-edge);border-radius:var(--r-sm);padding:8px 10px;background:var(--vj-bg);min-height:54px;display:grid;gap:2px}
.gb-wbox.live{border-color:var(--vj-focus);background:var(--vj-focus-soft)}
.gb-wbox.ok{border-color:var(--vj-state-open);border-width:2px;background:var(--vj-state-open-soft)}
.gb-wbox.bad{border-color:var(--vj-state-error);border-width:2px;border-style:dashed;background:var(--vj-state-error-soft)}
.gb-wbox.skip{border-style:dashed;background:var(--vj-surface)}
.gb-wbox b{display:block;font-size:17px;font-weight:700;line-height:1.25}
.gb-wbox small{display:block;font-size:12px;color:var(--vj-text-muted);line-height:1.35}
.gb-wblock{font-weight:600;font-size:12.5px;color:var(--vj-state-warn);background:var(--vj-state-warn-soft);border:1px solid #E7C88B;border-radius:var(--r-sm);padding:6px 9px}
.gb-weyes{display:grid;grid-template-columns:auto 1fr;gap:4px 8px;align-items:center;font-size:12px;color:var(--vj-text-muted)}
.gb-weyes i{position:relative;display:block;height:8px;border-radius:999px;background:var(--vj-surface-raised);border:1px solid var(--vj-edge)}
.gb-weyes i u{position:absolute;inset:0 auto 0 0;border-radius:999px;background:var(--vj-focus)}
.gb-weyes i u.on{background:var(--vj-state-open)}
.gb-weyes i s{position:absolute;top:-3px;bottom:-3px;width:2px;border-radius:1px;background:var(--vj-text)}
.gb-wnote{font-weight:600;font-size:12.5px;color:var(--vj-state-open)}
.gb-wnext{font-weight:600;font-size:13.5px;line-height:1.35;color:#1E40AF;background:var(--vj-focus-soft);border:1.5px solid var(--vj-focus);border-radius:var(--r-sm);padding:7px 10px}
#gb-words ul{margin:0;padding:0;list-style:none;display:grid;gap:3px;font-size:12px;line-height:1.35}
#gb-words ul li.ok::before{content:"✓ ";color:var(--vj-state-open);font-weight:700}
#gb-words ul li.bad::before{content:"✗ ";color:var(--vj-state-error);font-weight:700}
#gb-words ul li.skip{color:var(--vj-text-muted)}
#gb-words details{border:1px solid var(--vj-edge);border-radius:var(--r-sm);background:var(--vj-bg);overflow:hidden}
#gb-words details summary{cursor:pointer;font-weight:600;font-size:13px;padding:7px 10px;background:var(--vj-surface);color:var(--vj-text);
list-style:none;display:flex;align-items:center;justify-content:space-between;gap:8px;user-select:none}
#gb-words details summary::-webkit-details-marker{display:none}
#gb-words details summary::after{content:"▸";font-size:12px;color:var(--vj-text-muted);transition:transform 150ms ease}
#gb-words details summary:hover{background:var(--vj-hover)}
#gb-words details[open] summary{border-bottom:1px solid var(--vj-edge)}
#gb-words details[open] summary::after{transform:rotate(90deg)}
#gb-words details p{margin:0;padding:7px 10px;font-size:12px;line-height:1.45;color:var(--vj-text-muted);border-top:1px solid var(--vj-surface-raised)}
#gb-words details p:first-of-type{border-top:0}
.gb-wtable{margin:0;display:grid;grid-template-columns:88px 1fr;gap:0;font-size:12px;line-height:1.38}
.gb-wtable dt{font-weight:600;color:var(--vj-text);padding:6px 8px 6px 10px;background:var(--vj-surface);border-top:1px solid var(--vj-surface-raised)}
.gb-wtable dd{margin:0;color:var(--vj-text-muted);padding:6px 10px 6px 8px;background:var(--vj-bg);border-top:1px solid var(--vj-surface-raised)}
.gb-wtable dt:nth-of-type(even){background:#EFEFF5}
.gb-wtable dd:nth-of-type(even){background:#FAFAFC}
.gb-wtable dt:first-of-type,.gb-wtable dd:first-of-type{border-top:0}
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

/** Description of what a recognised command will do, in the active spoken language. */
export function describeIntent(i: VoiceIntent, lang: VoiceLanguage = 'vi'): string {
  if (lang === 'en') {
    switch (i.kind) {
      case 'shape':
        switch (i.shape) {
          case 'square': return i.side ? `square side ${len(i.side)}` : 'square (choose second point)';
          case 'circle': return i.radius ? `circle radius ${len(i.radius)}` : 'circle (choose second point)';
          case 'rect': return i.width && i.height ? `rectangle ${len(i.width)} × ${len(i.height)}` : 'rectangle (choose second point)';
          case 'curve': return 'curve (start · end · bend point)';
          case 'line': return i.length ? `line ${len(i.length)}` : 'line (choose second point)';
          default:
            return i.width && i.height ? `${i.shape} width ${len(i.width)} height ${len(i.height)}`
              : i.size ? `${i.shape} height ${len(i.size)}` : `${i.shape} (choose size)`;
        }
      case 'colour': return `color ${i.colour}`;
      case 'undo': return 'undo';
      case 'redo': return 'redo';
      case 'cancel': return 'cancel';
      case 'place': return 'click';
      case 'confirm': return 'done — finish shape';
      case 'width-thin': return 'thin line (3 px)';
      case 'width-medium': return 'medium line (8 px)';
      case 'width-thick': return 'thick line (16 px)';
      case 'width-extra': return 'extra thick line (32 px)';
      case 'freehand': return 'pencil (pen down)';
      case 'erase-shape': return 'erase shape (point and click)';
      case 'erase-pen': return 'erase stroke (eraser down)';
      case 'shapes': return 'open shapes panel';
      case 'eye-check': return 'eye check';
      case 'hold': return 'hold cursor';
      case 'release': return 'release cursor';
      case 'recentre': return 'recenter cursor';
      case 'rest': return 'rest';
      case 'guide-on': return 'guide on';
      case 'guide-off': return 'guide off';
      case 'resume': return 'resume';
      default: return i.kind;
    }
  }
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

const REFUSAL_EN: Record<string, string> = {
  empty: 'Did not hear clearly',
  unknown: 'Not a command — ignored',
  ambiguous: 'Ambiguous command, please repeat',
  'missing-dimension': 'Missing dimension',
  'bad-number': 'Unclear number, please repeat',
};

/** Outcome line and tone for one utterance. */
export function outcomeOf(h: WordsHeard, lang: VoiceLanguage = 'vi'): Readonly<{ text: string; cls: 'ok' | 'bad' | 'skip' }> {
  if (h.gated === 'not-enough-voice') {
    return { text: 'Không đủ tiếng để nhận giọng — nói rõ hơn', cls: 'skip' };
  }
  if (h.gated === 'other-speaker') {
    return { text: lang === 'en' ? 'Bỏ qua: giọng khác (other voice)' : 'Bỏ qua: giọng khác', cls: 'skip' };
  }
  if (h.outcome?.tone === 'bad') return { text: h.outcome.text, cls: 'bad' };
  if (h.parse.ok) {
    const what = describeIntent(h.parse.intent, lang);
    const tag = h.matchedBy === 'dtw' ? (lang === 'en' ? ' [voice]' : ' [mẫu giọng]') : '';
    return { text: h.outcome ? `${what}${tag} — ${h.outcome.text}` : `${what}${tag}`, cls: 'ok' };
  }
  if (h.unclear && (h.parse.reason === 'unknown' || h.parse.reason === 'empty')) {
    return {
      text: lang === 'en' ? 'Unclear — speak slowly, clearly, closer to the mic' : 'Nghe không rõ — nói chậm, rõ từng chữ, gần micro hơn',
      cls: 'skip',
    };
  }
  if (lang === 'en') {
    const text = REFUSAL_EN[h.parse.reason] ?? 'Not understood';
    return { text, cls: h.parse.reason === 'unknown' || h.parse.reason === 'empty' ? 'skip' : 'bad' };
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
  const voiceSummary = mk('summary', '', 'Lệnh nói mẫu (không bắt buộc)');
  const voiceLines = [mk('p'), mk('p'), mk('p'), mk('p')] as const;
  const setVoiceExamples = (lang: VoiceLanguage): void => {
    if (lang === 'en') {
      voiceSummary.textContent = 'Example voice commands (English, optional)';
      voiceLines[0].textContent = 'With size (draws at cursor): “square four centimeters”, “circle radius two centimeters”, “star three centimeters”, “pumpkin four centimeters”, “ellipse width four centimeters height two centimeters”, “line five centimeters”.';
      voiceLines[1].textContent = 'Without size: “circle”, “triangle”, “heart”, “apple”, “orange”, “curve”… → move head → “click” (or “done”).';
      voiceLines[2].textContent = 'Tools: “pencil” … “done”, “erase shape”, “erase stroke” … “done”, “shapes”, “cancel”, “undo”, “redo” · Color: “color red”… · Width: “thin / medium / thick / extra thick line”.';
      voiceLines[3].textContent = 'Cursor: “hold”, “release”, “recenter” · “rest”, “resume” · “eye check” · “guide on / guide off”.';
      return;
    }
    voiceSummary.textContent = 'Lệnh nói mẫu (không bắt buộc)';
    voiceLines[0].textContent = 'Có kích thước (vẽ ngay tại con trỏ): “hình vuông bốn phân”, “hình tròn bán kính hai phân”, “ngôi sao ba phân”, “bí ngô bốn phân”, “elip rộng bốn phân cao hai phân”, “đường thẳng năm phân”.';
    voiceLines[1].textContent = 'Không kích thước: “hình tròn”, “tam giác”, “trái tim”, “quả táo”, “đường cong”… → quay đầu → “chốt” (hoặc “xong”).';
    voiceLines[2].textContent = 'Công cụ: “bút chì” … “xong”, “tẩy hình”, “tẩy nét” … “xong”, “hình mẫu”, “hủy”, “hoàn tác”, “làm lại” · Màu: “màu đỏ”… · Độ dày: “nét mảnh / vừa / đậm / rất đậm”.';
    voiceLines[3].textContent = 'Con trỏ: “giữ”, “thả”, “căn giữa” · “tạm nghỉ”, “tiếp tục” · “kiểm tra mắt” · “bật / tắt hướng dẫn”.';
  };
  setVoiceExamples('vi');
  voice.append(voiceSummary, ...voiceLines);
  el.append(title, help, steps, blocked, next, eyeNote, eyeBox, box, histTitle, hist, voice);

  let lastKey = '';
  let lastGuide: boolean | undefined;
  let lastLang: VoiceLanguage = 'vi';
  return {
    el,
    update(v) {
      const lang: VoiceLanguage = v.language ?? 'vi';
      if (lang !== lastLang) { lastLang = lang; setVoiceExamples(lang); }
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
      const key = JSON.stringify([lang, [...v.done], v.centreProgress, v.blocked, v.pending, v.listening, v.last, v.history]);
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
        sub.textContent = lang === 'en' ? 'Listening…' : 'Đang nghe…';
      } else if (v.last) {
        const o = outcomeOf(v.last, lang);
        box.className = `gb-wbox ${o.cls}`;
        main.textContent = `“${v.last.text}”`;
        sub.textContent = (o.cls === 'ok' ? '✓ ' : o.cls === 'bad' ? '✗ ' : '') + o.text;
      } else {
        box.className = 'gb-wbox';
        main.textContent = '—';
        sub.textContent = firstOpen === -1 || firstOpen === 3
          ? (lang === 'en' ? 'Say a command, e.g. “square four centimeters”.' : 'Hãy nói một lệnh, ví dụ “hình vuông bốn phân”.')
          : (lang === 'en' ? 'Nothing heard yet.' : 'Chưa nghe gì.');
      }
      hist.replaceChildren(...v.history.slice(0, 3).map((h) => {
        const o = outcomeOf(h, lang);
        const li = mk('li', o.cls, `“${h.text}” — ${o.text}`);
        return li;
      }));
      histTitle.hidden = v.history.length === 0;
    },
    destroy() { el.remove(); },
  };
}
