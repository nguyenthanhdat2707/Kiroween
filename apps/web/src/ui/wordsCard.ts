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

const len = (l: { value: number; unit: string } | undefined): string => (l === undefined ? '' : `${l.value} ${l.unit}`);

/** Description of what a recognised command will do (always English UI). */
export function describeIntent(i: VoiceIntent, _lang: VoiceLanguage = 'en'): string {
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
    case 'modal-select': return 'select';
    case 'confirm': return 'done — finish shape';
    case 'width-thin': return 'thin line (3 px)';
    case 'width-medium': return 'medium line (8 px)';
    case 'width-thick': return 'thick line (16 px)';
    case 'width-extra': return 'extra thick line (32 px)';
    case 'freehand': return 'pencil (pen down)';
    case 'move': return 'move (no drawing)';
    case 'fill': return 'fill (point and click)';
    case 'edit': return 'edit (grab a point and move it)';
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

const REFUSAL_EN: Record<string, string> = {
  empty: 'Did not hear clearly',
  unknown: 'Not a command — ignored',
  ambiguous: 'Ambiguous command, please repeat',
  'missing-dimension': 'Missing dimension',
  'bad-number': 'Unclear number, please repeat',
};

/** Outcome line and tone for one utterance. */
export function outcomeOf(h: WordsHeard, lang: VoiceLanguage = 'en'): Readonly<{ text: string; cls: 'ok' | 'bad' | 'skip' }> {
  if (h.gated === 'not-enough-voice') {
    return { text: 'Speaker filter blocked this command — turn off “Only my voice” in Settings', cls: 'skip' };
  }
  if (h.gated === 'other-speaker') {
    return { text: 'Ignored: another voice', cls: 'skip' };
  }
  if (h.outcome?.tone === 'bad') return { text: h.outcome.text, cls: 'bad' };
  if (h.parse.ok) {
    const what = describeIntent(h.parse.intent, lang);
    const tag = h.matchedBy === 'dtw' ? ' [voice]' : '';
    return { text: h.outcome ? `${what}${tag} — ${h.outcome.text}` : `${what}${tag}`, cls: 'ok' };
  }
  if (h.unclear && (h.parse.reason === 'unknown' || h.parse.reason === 'empty')) {
    return { text: 'Unclear — speak slowly, clearly, closer to the mic', cls: 'skip' };
  }
  if (h.parse.reason === 'missing-dimension' && h.parse.detail?.startsWith('missing')) {
    return { text: h.parse.detail.replace(/^m/, 'M'), cls: 'bad' };
  }
  const text = REFUSAL_EN[h.parse.reason] ?? 'Not understood';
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
  el.setAttribute('aria-label', 'Guide');
  const title = mk('h2', '', 'Guide');
  const status = mk('div', 'gb-wstatus');
  const face = mk('span');
  const language = mk('span');
  status.append(face, language);
  const basics = mk('div', 'gb-wbasics');
  const basicClick = mk('span');
  const basicBack = mk('span');
  basics.append(basicClick, basicBack, mk('span', '', 'Lock: close both eyes 1 s'));
  const current = mk('p', 'gb-wcurrent');
  current.setAttribute('aria-live', 'polite');
  const example = mk('p', 'gb-wexample');
  const eyeBox = mk('div', 'gb-weyes');
  const bar = (label: string): { u: HTMLElement; s: HTMLElement } => {
    const i = mk('i'); const u = mk('u'); const s = mk('s'); i.append(u, s);
    eyeBox.append(mk('span', '', label), i);
    return { u, s };
  };
  const barL = bar('Left eye');
  const barR = bar('Right eye');
  const box = mk('div', 'gb-wbox');
  box.setAttribute('aria-live', 'polite');
  const main = mk('b');
  box.append(main);
  const help = mk('section');
  help.setAttribute('aria-label', 'How to use');
  const table = mk('dl', 'gb-wtable');
  const HOW: readonly (readonly [GuideRowId, string, string])[] = [
    ['point', 'Point', 'Turn your head to point; turn right → moves right. Wrong direction: Recenter or Invert.'],
    ['click', 'Click', 'Hold your RIGHT eye closed 0.5 s until the bar fills, then open. Left-eye-only: click with left eye.'],
    ['back', 'Cancel / Undo', 'Hold your LEFT eye closed 0.5 s: drops an open draft or undoes the last shape.'],
    ['hold', 'Lock cursor', 'Close BOTH eyes 1 s until the beep, then open. Repeat to release; hold head still to unlock.'],
    ['geometry', 'Line, circle, rectangle', 'Click tool → click start (or center) → move head → click to finish.'],
    ['shapes', 'Shapes', 'Pick a shape → click center → move head → click. Curve: start → end → bend.'],
    ['pencil', 'Pencil', 'Click Pencil → click on canvas (1 s pen-down bar) → move head to draw → click to lift pen.'],
    ['fill', 'Fill', 'Click Fill → point inside a closed region → click to fill. Cancel to leave.'],
    ['edit', 'Edit', 'Click Edit → point near a shape → click to grab its nearest point (curve: ends or bend) → move head → click to drop. Undo restores it.'],
    ['erase-shape', 'Erase shape', 'Click Erase shape → point at a stroke or inside a colored area (red outline) → click to delete it. Redo restores it.'],
    ['erase-pen', 'Eraser pen', 'Click Eraser pen → click on canvas (1 s delay) → move head to erase → click to lift.'],
    ['style', 'Color, width', 'Click a color swatch or stroke width on the bottom row.'],
    ['rest', 'Rest', 'Click Rest to pause; point at Resume and click to continue drawing.'],
    ['dwell', 'No one-eye hold', 'Hold the cursor still on a button ~1 s; on canvas 1.2 s; Cancel, Export, Rest 1.5 s.'],
    ['centre', 'Recenter', 'Look straight ahead 1 s, then turn head RIGHT 1.5 s to set horizontal direction.'],
    ['redo', 'Redo', 'Click Redo to restore the last undone or erased shape.'],
    ['export', 'Export PNG', 'Click Export PNG to save the drawing on a white background.'],
    ['guide', 'Guide', 'Click Guide, press H, or say “guide on” / “guide off”.'],
    ['stop', 'Stop', 'Mouse only — ask a helper to click Stop to turn off camera and mic.'],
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
      const lang: VoiceLanguage = v.language ?? 'en';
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
      eyeBox.setAttribute('aria-label', v.eyes ? 'Left and right eye closure' : 'Eyes not readable yet');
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
        ? 'Hold cursor still on a button ~1 s; on canvas 1.2 s. Leave the button before clicking again.'
        : `Hold ${v.clickEye ?? 'RIGHT eye'} closed 0.5 s until the bar fills, then open before the next click.`;
      const backRow = rows.find((row) => row.id === 'back')!;
      backRow.dd.textContent = v.eyeBack === false
        ? 'Click Cancel to drop a draft; Undo to remove the last shape.'
        : 'Hold LEFT eye closed 0.5 s: drops an open draft or undoes the last shape.';
      help.setAttribute('aria-labelledby', `gb-how-${selection.focusedRowId}`);
      title.hidden = compact;
      help.hidden = compact;
      status.hidden = !compact;
      face.textContent = v.face ?? 'No face yet';
      language.textContent = lang === 'en' ? 'English' : 'Tiếng Việt';
      basics.hidden = presentation !== 'onboarding';
      basicClick.textContent = v.context?.dwelling ? 'Click: dwell ~1 s'
        : `Click: hold ${v.clickEye ?? 'RIGHT eye'} 0.5 s`;
      basicBack.textContent = v.eyeBack === false ? 'Cancel: Cancel button' : 'Back: hold LEFT eye 0.5 s';
      current.textContent = v.step ?? v.pending ?? v.blocked ?? 'Point at a tool to begin.';
      current.title = current.textContent;
      example.hidden = presentation !== 'guide';
      const label = HOW.find(([id]) => id === selection.focusedRowId)?.[1] ?? '';
      const examples: Readonly<Record<GuideRowId, readonly [string, string]>> = {
        point: ['căn giữa', 'recenter'], click: ['chốt', 'click'], back: ['hủy / hoàn tác', 'cancel / undo'],
        hold: ['giữ / thả', 'hold / release'], geometry: ['hình tròn … chốt', 'circle … click'],
        shapes: ['hình mẫu', 'shapes'], pencil: ['bút chì … xong', 'pencil … done'],
        fill: ['tô màu / đổ màu', 'fill / paint bucket'],
        'erase-pen': ['tẩy nét … xong', 'erase stroke … done'], 'erase-shape': ['tẩy hình / xóa màu', 'erase shape / erase color'], edit: ['sửa hình … chốt', 'edit … click'],
        style: ['màu đỏ / nét mảnh', 'color red / thin line'], rest: ['tạm nghỉ / tiếp tục', 'rest / resume'],
        dwell: ['chốt', 'click'], centre: ['căn giữa', 'recenter'], redo: ['làm lại', 'redo'],
        export: ['xuất ảnh / lưu ảnh', 'export png / save image'],
        guide: ['bật hướng dẫn / tắt hướng dẫn', 'guide on / guide off'], stop: ['mouse only', 'mouse only'],
      };
      example.textContent = selection.focusedRowId === 'stop' ? ''
        : `Voice (optional): “${examples[selection.focusedRowId][lang === 'en' ? 1 : 0]}”.`;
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
        main.textContent = 'Nothing heard yet.';
      }
      main.title = main.textContent;
    },
    destroy() { el.remove(); },
  };
}
