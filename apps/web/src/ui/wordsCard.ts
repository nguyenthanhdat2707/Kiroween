// Hands-free contextual help and compact status (owner decision 2026-12-01, guide-card rules 1–6).
import { selectGuideRows, type GuideContext, type GuideRowId } from '../model/guide.ts';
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
  readonly context?: GuideContext;
  readonly presentation?: 'onboarding' | 'status' | 'guide';
  readonly face?: string;
  readonly step?: string;
  readonly clickEye?: string;
  readonly eyeBack?: boolean;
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
  /** Guide-line preference; card presentation is controlled separately. */
  readonly guide?: boolean;
}

export interface WordsCard {
  readonly el: HTMLElement;
  update(v: WordsCardView): void;
  destroy(): void;
}

export const WORDS_CSS = `
#gb-words{width:300px;padding:10px 12px;display:grid;gap:6px;font-size:13px;overflow:hidden;pointer-events:none;z-index:22}
#gb-words [hidden]{display:none!important}
#gb-words[data-presentation="onboarding"],#gb-words[data-presentation="guide"]{max-height:260px}
#gb-words[data-presentation="status"]{height:110px;padding:8px 10px;gap:3px}
#gb-words h2{margin:0;font-size:15px;font-weight:700;letter-spacing:-0.01em;padding-bottom:6px;border-bottom:1px solid var(--vj-edge)}
.gb-wstatus{display:flex;justify-content:space-between;gap:8px;font-size:12px;font-weight:600;line-height:16px}
.gb-wbasics{display:grid;gap:2px;font-size:12px;line-height:1.4;color:var(--vj-text-muted)}
.gb-wcurrent{margin:0;font-size:12px;line-height:1.4;color:var(--vj-text);overflow-wrap:anywhere}
#gb-words[data-presentation="status"] .gb-wcurrent{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gb-wexample{margin:0;font-size:12px;line-height:1.4;color:var(--vj-text-muted)}
.gb-wtable{margin:0;display:grid;grid-template-columns:1fr;font-size:12px;line-height:1.38;border:1px solid var(--vj-focus);border-radius:var(--r-sm);overflow:hidden}
.gb-wtable dt{font-weight:600;padding:5px 8px 2px}
.gb-wtable dd{margin:0;padding:2px 8px 5px}
.gb-wtable .focused{background:var(--vj-focus-soft);color:var(--vj-text)}
.gb-weyes{display:grid;grid-template-columns:auto 1fr;gap:3px 8px;align-items:center;font-size:12px;line-height:14px;color:var(--vj-text-muted)}
.gb-weyes i{position:relative;display:block;height:8px;border-radius:999px;background:var(--vj-surface-raised);border:1px solid var(--vj-edge)}
.gb-weyes i u{position:absolute;inset:0 auto 0 0;border-radius:999px;background:var(--vj-focus)}
.gb-weyes i u.on{background:var(--vj-state-open)}
.gb-weyes i s{position:absolute;top:-3px;bottom:-3px;width:2px;border-radius:1px;background:var(--vj-text)}
.gb-wbox{min-width:0;font-size:12px;line-height:16px;color:var(--vj-text-muted)}
.gb-wbox b{display:block;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gb-wbox.ok{color:var(--vj-state-open)}
.gb-wbox.bad{color:var(--vj-state-error)}
`;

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
      case 'move': return 'move (no drawing)';
      case 'fill': return 'fill (point and click)';
      case 'erase-shape': return 'erase shape (point and click)';
      case 'erase-pen': return 'erase stroke (eraser down)';
      case 'shapes': return 'open shapes panel';
      case 'export': return 'export PNG';
      case 'eye-check': return 'eye check';
      case 'hold': return 'hold cursor';
      case 'release': return 'release cursor';
      case 'recentre': return 'recenter cursor';
      case 'rest': return 'rest';
      case 'guide-on': return 'guide on';
      case 'guide-off': return 'guide off';
      case 'symmetry-on': return 'symmetry on';
      case 'symmetry-off': return 'symmetry off';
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
    case 'move': return 'di chuyển (không vẽ)';
    case 'fill': return 'tô màu (trỏ vào vùng rồi chốt)';
    case 'erase-shape': return 'tẩy hình (trỏ vào hình rồi chốt)';
    case 'erase-pen': return 'tẩy nét (hạ tẩy)';
    case 'shapes': return 'mở bảng hình mẫu';
    case 'export': return 'xuất ảnh PNG';
    case 'eye-check': return 'kiểm tra mắt';
    case 'hold': return 'giữ con trỏ';
    case 'release': return 'thả con trỏ';
    case 'recentre': return 'căn giữa con trỏ';
    case 'rest': return 'tạm nghỉ';
    case 'guide-on': return 'bật hướng dẫn';
    case 'guide-off': return 'tắt hướng dẫn';
    case 'symmetry-on': return 'bật đối xứng';
    case 'symmetry-off': return 'tắt đối xứng';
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
  const status = mk('div', 'gb-wstatus');
  const face = mk('span');
  const language = mk('span');
  status.append(face, language);
  const basics = mk('div', 'gb-wbasics');
  const basicClick = mk('span');
  const basicBack = mk('span');
  basics.append(basicClick, basicBack, mk('span', '', 'Giữ: nhắm 2 mắt 1,5 s'));
  const current = mk('p', 'gb-wcurrent');
  current.setAttribute('aria-live', 'polite');
  const example = mk('p', 'gb-wexample');
  const eyeBox = mk('div', 'gb-weyes');
  const bar = (label: string): { u: HTMLElement; s: HTMLElement } => {
    const i = mk('i'); const u = mk('u'); const s = mk('s'); i.append(u, s);
    eyeBox.append(mk('span', '', label), i);
    return { u, s };
  };
  const barL = bar('Mắt trái');
  const barR = bar('Mắt phải');
  const box = mk('div', 'gb-wbox');
  box.setAttribute('aria-live', 'polite');
  const main = mk('b');
  box.append(main);
  const help = mk('section');
  help.setAttribute('aria-label', 'Cách dùng');
  const table = mk('dl', 'gb-wtable');
  const HOW: readonly (readonly [GuideRowId, string, string])[] = [
    ['point', 'Trỏ', 'Quay đầu để trỏ; quay phải → sang phải. Ngược chiều: Căn giữa hoặc Đảo chiều.'],
    ['click', 'Chốt', 'Nhắm giữ mắt PHẢI 0,5 giây tới khi thanh đầy, rồi mở. Chỉ dùng được mắt trái: chốt bằng mắt trái.'],
    ['back', 'Hủy / Hoàn tác', 'Nhắm giữ mắt TRÁI 0,5 giây: bỏ nét dở hoặc hoàn tác. Chỉ dùng mắt trái để chốt: chọn nút Hủy.'],
    ['hold', 'Giữ con trỏ', 'Nhắm CẢ HAI mắt 1,5 giây, nghe tít rồi mở. Làm lại để thả; giữ đầu yên lúc thả.'],
    ['geometry', 'Đường, tròn, chữ nhật', 'Chốt nút → chốt điểm đầu (tâm) → quay đầu → chốt để xong hình.'],
    ['shapes', 'Hình mẫu', 'Chọn hình → chốt tâm → quay đầu → chốt. Đường cong: đầu → cuối → uốn.'],
    ['pencil', 'Bút chì', 'Chốt Bút chì → chốt trong giấy để hạ bút → quay đầu vẽ → chốt để nhấc bút.'],
    ['fill', 'Tô màu', 'Chốt Tô màu → trỏ vào vùng kín muốn tô → chốt để tô. Dùng Hủy để bỏ.'],
    ['erase-shape', 'Tẩy hình', 'Chốt Tẩy hình → trỏ vào nét (viền đỏ) → chốt để xoá. Làm lại để khôi phục.'],
    ['erase-pen', 'Tẩy nét', 'Chốt Tẩy nét → chốt trong giấy để hạ tẩy → quay đầu tẩy → chốt để nhấc tẩy.'],
    ['style', 'Màu, độ dày', 'Chốt ô màu hoặc độ dày ở hàng dưới.'],
    ['rest', 'Nghỉ', 'Chốt Nghỉ để tạm dừng; trỏ vào Tiếp tục rồi chốt để vẽ tiếp.'],
    ['dwell', 'Không nhắm được 1 mắt', 'Để yên con trỏ trên nút ~1 giây; trên giấy 1,2 giây; Hủy, Xuất PNG, Nghỉ 1,5 giây.'],
    ['centre', 'Căn giữa', 'Nhìn thẳng 1 giây, rồi quay đầu sang PHẢI 1,5 giây để đặt chiều con trỏ.'],
    ['redo', 'Làm lại', 'Chốt Làm lại để khôi phục hình vừa hoàn tác hoặc bị tẩy.'],
    ['export', 'Xuất PNG', 'Chốt Xuất PNG để lưu ảnh nền trắng trên máy.'],
    ['guide', 'Hướng dẫn', 'Chốt Hướng dẫn, bấm H hoặc nói “bật hướng dẫn” / “tắt hướng dẫn”.'],
    ['stop', 'Stop', 'Nhờ người giúp bấm bằng chuột để tắt camera và micro.'],
  ];
  const rows = HOW.map(([id, label, text]) => {
    const dt = mk('dt', '', label); const dd = mk('dd', '', text);
    dt.id = `gb-how-${id}`;
    table.append(dt, dd);
    return { id, dt, dd };
  });
  help.append(table);
  el.append(title, help, status, basics, current, example, eyeBox, box);

  let lastKey = '';
  return {
    el,
    update(v) {
      const lang: VoiceLanguage = v.language ?? 'vi';
      const presentation = v.presentation ?? 'onboarding';
      el.setAttribute('data-presentation', presentation);
      const compact = presentation === 'status';
      const selection = selectGuideRows(v.context ?? {
        hovered: null, phase: { kind: 'Move' }, pointer: 'Tracking', rest: false, shapesOpen: false, dwelling: false,
      });
      for (const [b, x] of [[barL, v.eyes?.left ?? 0], [barR, v.eyes?.right ?? 0]] as const) {
        b.u.style.width = `${Math.round(Math.max(0, Math.min(1, x)) * 100)}%`;
        b.u.className = v.eyes && x >= v.eyes.on ? 'on' : '';
        b.s.hidden = !v.eyes;
        b.s.style.left = `${Math.round((v.eyes?.on ?? 0) * 100)}%`;
      }
      eyeBox.setAttribute('aria-label', v.eyes ? 'Độ nhắm mắt trái và phải của bạn' : 'Chưa đọc được mắt');
      const key = JSON.stringify([presentation, selection.focusedRowId, lang, v.face, v.step, v.pending,
        v.blocked, v.clickEye, v.eyeBack, v.context?.dwelling, v.listening, v.last]);
      if (key === lastKey) return;
      lastKey = key;
      for (const row of rows) {
        const visible = selection.visibleRows.includes(row.id);
        row.dt.hidden = row.dd.hidden = !visible;
        row.dt.className = row.dd.className = row.id === selection.focusedRowId ? 'focused' : '';
      }
      const clickRow = rows.find((row) => row.id === 'click')!;
      clickRow.dd.textContent = v.context?.dwelling
        ? 'Dừng con trỏ trên nút ~1 giây; trên giấy 1,2 giây. Rời nút trước lần chọn tiếp.'
        : `Nhắm giữ ${v.clickEye ?? 'mắt PHẢI'} 0,5 giây tới khi thanh đầy, rồi mở trước lần chốt tiếp.`;
      const backRow = rows.find((row) => row.id === 'back')!;
      backRow.dd.textContent = v.eyeBack === false
        ? 'Chọn nút Hủy để bỏ nét dở; Hoàn tác để xoá hình vừa vẽ.'
        : 'Nhắm giữ mắt TRÁI 0,5 giây: bỏ nét dở hoặc hoàn tác hình vừa vẽ.';
      help.setAttribute('aria-labelledby', `gb-how-${selection.focusedRowId}`);
      title.hidden = compact;
      help.hidden = compact;
      status.hidden = !compact;
      face.textContent = v.face ?? 'Chưa thấy mặt';
      language.textContent = lang === 'en' ? 'English' : 'Tiếng Việt';
      basics.hidden = presentation !== 'onboarding';
      basicClick.textContent = v.context?.dwelling ? 'Chốt: dừng trỏ ~1 s'
        : `Chốt: giữ ${v.clickEye ?? 'mắt PHẢI'} 0,5 s`;
      basicBack.textContent = v.eyeBack === false ? 'Hủy: chọn nút Hủy' : 'Hủy: giữ mắt TRÁI 0,5 s';
      current.textContent = v.step ?? v.pending ?? v.blocked ?? 'Trỏ vào một công cụ để bắt đầu.';
      current.title = current.textContent;
      example.hidden = presentation !== 'guide';
      const label = HOW.find(([id]) => id === selection.focusedRowId)?.[1] ?? '';
      const examples: Readonly<Record<GuideRowId, readonly [string, string]>> = {
        point: ['căn giữa', 'recenter'], click: ['chốt', 'click'], back: ['hủy / hoàn tác', 'cancel / undo'],
        hold: ['giữ / thả', 'hold / release'], geometry: ['hình tròn … chốt', 'circle … click'],
        shapes: ['hình mẫu', 'shapes'], pencil: ['bút chì … xong', 'pencil … done'],
        fill: ['tô màu / đổ màu', 'fill / paint bucket'],
        'erase-pen': ['tẩy nét … xong', 'erase stroke … done'], 'erase-shape': ['tẩy hình', 'erase shape'],
        style: ['màu đỏ / nét mảnh', 'color red / thin line'], rest: ['tạm nghỉ / tiếp tục', 'rest / resume'],
        dwell: ['chốt', 'click'], centre: ['căn giữa', 'recenter'], redo: ['làm lại', 'redo'],
        export: ['xuất ảnh / lưu ảnh', 'export png / save image'],
        guide: ['bật hướng dẫn / tắt hướng dẫn', 'guide on / guide off'], stop: ['chỉ bấm bằng chuột', 'mouse only'],
      };
      example.textContent = selection.focusedRowId === 'stop' ? ''
        : `${lang === 'en' ? 'Voice (optional)' : 'Nói (tuỳ chọn)'}: “${examples[selection.focusedRowId][lang === 'en' ? 1 : 0]}”.`;
      example.hidden = presentation !== 'guide' || example.textContent === '';
      current.setAttribute('aria-label', `${label}: ${current.textContent}`);
      eyeBox.hidden = !compact;
      box.hidden = !compact;
      if (v.listening) {
        box.className = 'gb-wbox live';
        main.textContent = `“${v.listening}…”`;
      } else if (v.last) {
        const o = outcomeOf(v.last, lang);
        box.className = `gb-wbox ${o.cls}`;
        main.textContent = v.last.gated ? o.text : `“${v.last.text}” — ${o.text}`;
        main.title = main.textContent;
      } else {
        box.className = 'gb-wbox';
        main.textContent = lang === 'en' ? 'Nothing heard yet.' : 'Chưa nghe gì.';
      }
      main.title = main.textContent;
    },
    destroy() { el.remove(); },
  };
}
