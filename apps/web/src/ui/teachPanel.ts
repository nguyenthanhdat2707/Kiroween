import type { Point } from '@vj/contracts';
import type { VoiceLanguage } from '../model/voiceIntent.ts';
import {
  CORE_VOICE_COMMANDS, SPEAKER_GATE_MIN_COMMANDS, TEACH_TAKES_REQUIRED, coreCommandPhrase, type CoreVoiceCommand,
} from '../model/voiceTeach.ts';
import { createModalNav, HEAD_FOCUS_CLASS } from './modalNav.ts';

export interface TeachRecordingView {
  readonly command: CoreVoiceCommand;
  readonly takeIndex: number; // 0..2
  readonly takesTotal: number;
  readonly speaking: boolean;
  readonly measuring?: boolean;
  readonly levelFraction: number; // 0..1
  readonly statusText: string;
  /** Always-visible line saying whether the app hears the user right now (updated every frame). */
  readonly liveText?: string;
  readonly liveTone?: 'idle' | 'hear' | 'ok' | 'warn';
}

export interface TeachPanelView {
  readonly open: boolean;
  readonly guideOpen: boolean;
  readonly language: VoiceLanguage;
  readonly micLive: boolean;
  readonly taughtCommands: ReadonlySet<CoreVoiceCommand>;
  readonly recording: TeachRecordingView | null;
  readonly speakerOnly: boolean;
  readonly hasSpeakerProfile: boolean;
  readonly baseThreshold: number | null;
  readonly speakerMargin: number;
  readonly lastSpeakerScore: Readonly<{ distance: number; threshold: number; accepted: boolean }> | null;
  /** "Heard: …" line (same text as the drawing-mode HUD), shown for ~1.5 s; null when nothing was heard recently. */
  readonly heard?: string | null;
}

export interface TeachPanelCallbacks {
  onClose(): void;
  onStartAll(): void;
  onTeachOne(command: CoreVoiceCommand): void;
  onCancelRecord(): void;
  onToggleSpeakerOnly(): void;
  onSpeakerMargin(margin: number): void;
  onDeleteAll(): void;
  onDismissGuide(): void;
  onOpenGuide(): void;
}

export interface TeachPanel {
  readonly el: HTMLElement;
  update(v: TeachPanelView): void;
  moveFocus(dx: -1 | 0 | 1, dy: -1 | 0 | 1): boolean;
  activateFocused(): boolean;
  focusedCenter(): Point | null;
  destroy(): void;
}

export const TEACH_CSS = `
#gb-teach{position:absolute;z-index:40;left:50%;top:50%;transform:translate(-50%,-50%);width:min(720px,calc(100% - 24px));
max-height:calc(100% - 36px);overflow-y:auto;padding:16px 20px;display:grid;gap:12px;background:var(--vj-surface);
border-radius:var(--r);box-shadow:var(--vj-shadow)}
.gb-thdr{display:flex;align-items:center;justify-content:space-between;gap:8px}
.gb-thdr h2{margin:0;font-size:18px}
.gb-thdr-actions{display:flex;gap:8px;align-items:center}
.gb-trec{border:2px solid var(--vj-focus);border-radius:var(--r-sm);padding:10px 12px;background:var(--vj-bg);display:grid;gap:8px}
.gb-trec b{font-size:20px;line-height:1.2}
.gb-tbar{height:8px;border-radius:4px;background:var(--vj-edge);overflow:hidden}
.gb-tbar i{display:block;height:100%;background:var(--vj-state-open);transition:width 60ms linear}
.gb-tgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}
.gb-titem{border:1px solid var(--vj-edge);border-radius:var(--r-sm);padding:8px 10px;background:var(--vj-bg);
display:flex;align-items:center;justify-content:space-between;gap:8px}
.gb-titem.done{border-color:var(--vj-state-open)}
.gb-titem.active{border-color:var(--vj-focus);border-width:2px}
.gb-titem strong{display:block;font-size:14px}
.gb-titem small{display:block;font-size:11px;color:var(--vj-text-muted)}
.gb-tspeaker{border:1px solid var(--vj-edge);border-radius:var(--r-sm);padding:10px 12px;background:var(--vj-bg);display:grid;gap:8px}
.gb-tsrow{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.gb-tthresh{width:100%;justify-content:space-between;text-align:left;background:var(--vj-surface)}
.gb-tpop{padding:8px 10px;border-radius:var(--r-xs);background:var(--vj-focus-soft);border:1px solid var(--vj-focus);font-size:12.5px;line-height:1.4}
.gb-theard{padding:6px 10px;border-radius:var(--r-xs);background:var(--vj-focus-soft);border:1px solid var(--vj-focus);font-size:12.5px}
.gb-tlive{font-size:15px;min-height:22px}
.gb-tlive[data-tone="hear"]{color:var(--vj-state-open)}
.gb-tlive[data-tone="ok"]{color:var(--vj-state-open)}
.gb-tlive[data-tone="warn"]{color:var(--vj-state-warn)}
.gb-tfoot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.gb-tdel{border-color:var(--vj-state-error);color:var(--vj-state-error)}
.gb-tguide{border:2px solid var(--vj-focus);border-radius:var(--r);padding:14px 16px;background:var(--vj-bg);display:grid;gap:10px;box-shadow:var(--vj-shadow)}
.gb-tguide h3{margin:0;font-size:16px}
.gb-tguide p{margin:0;font-size:13px;line-height:1.45}
.gb-tguide-phrases{margin:0;padding-left:18px;display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:4px 12px;font-size:12.5px}
.gb-tguide-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
#gb-teach button.${HEAD_FOCUS_CLASS}{outline:3px solid var(--vj-focus);outline-offset:2px;background:var(--vj-focus-soft);border-color:var(--vj-focus);box-shadow:0 0 0 2px #FFFFFF,0 4px 12px rgb(37 99 235/.22)}
#gb-teach button.pri.${HEAD_FOCUS_CLASS}{background:var(--vj-accent);color:var(--vj-on-accent);border-color:var(--vj-accent)}
`;

export function mountTeachPanel(doc: Document, cb: TeachPanelCallbacks): TeachPanel {
  const mk = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };

  const el = mk('section', 'gb-fl');
  el.id = 'gb-teach';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Teach voice');
  el.hidden = true;

  const hdr = mk('div', 'gb-thdr');
  const title = mk('h2', '', 'Teach voice');
  const hdrActions = mk('div', 'gb-thdr-actions');
  const btnGuide = mk('button', '', 'Guide');
  btnGuide.addEventListener('click', () => cb.onOpenGuide());
  const btnClose = mk('button', '', 'Close');
  btnClose.addEventListener('click', () => cb.onClose());
  hdrActions.append(btnGuide, btnClose);
  hdr.append(title, hdrActions);

  const navHint = mk('small', 'gb-muted',
    'Turn your head to move · hold the right eye or say “select” to choose · say “start teaching” to begin · “cancel” (when idle) or left eye to stop');

  const guideBox = mk('div', 'gb-tguide');
  guideBox.setAttribute('role', 'region');
  guideBox.setAttribute('aria-label', 'Teach voice guide');
  const guideTitle = mk('h3', '', 'How Teach voice works');
  const guideWhat = mk('p', '',
    `Teach each of the 9 core commands any short sound you will remember: a word in any language, a click or a hum. It does not have to match the suggested phrase. Each phrase takes ${TEACH_TAKES_REQUIRED} short recordings, and they only have to sound about the same. Your samples also build a personal voice profile for “Only my voice”. Everything stays locally in this browser.`);
  const guideListTitle = mk('p', '', 'The 9 phrases:');
  const guideList = mk('ul', 'gb-tguide-phrases');
  const guideListItems = CORE_VOICE_COMMANDS.map((spec) => {
    const li = mk('li');
    guideList.append(li);
    return { spec, li };
  });
  const guideHow = mk('p', '',
    'To start: say “start teaching”, or focus “Start teaching” and hold the right eye. To stop while idle: say “cancel” or focus “Close” (or hold the left eye). While recording, voice commands are paused so phrases (including “cancel”) are recorded cleanly — focus “Cancel recording” or “Close” and hold the right eye, or hold the left eye.');
  const guideActions = mk('div', 'gb-tguide-actions');
  const btnGuideStart = mk('button', 'pri', 'Start teaching');
  btnGuideStart.addEventListener('click', () => {
    cb.onDismissGuide();
    cb.onStartAll();
  });
  const btnGuideClose = mk('button', '', 'Got it');
  btnGuideClose.addEventListener('click', () => cb.onDismissGuide());
  guideActions.append(btnGuideClose, btnGuideStart);
  guideBox.append(guideTitle, guideWhat, guideListTitle, guideList, guideHow, guideActions);

  const micNote = mk('div', 'gb-warn', 'Microphone is off — click “Start camera and mic” (or Start) before recording.');

  const recBox = mk('div', 'gb-trec');
  const recPrompt = mk('b');
  const recDots = mk('div', 'gb-dots');
  const recDotEls = Array.from({ length: TEACH_TAKES_REQUIRED }, () => mk('i'));
  const recCount = mk('span');
  recDots.append(...recDotEls, recCount);
  const recBar = mk('div', 'gb-tbar');
  const recBarFill = mk('i');
  recBar.append(recBarFill);
  const recRow = mk('div', 'gb-tsrow');
  const recLive = mk('b', 'gb-tlive');
  recLive.setAttribute('role', 'status');
  const recStatus = mk('small', 'gb-muted');
  const recHeard = mk('small', 'gb-theard');
  recHeard.setAttribute('role', 'status');
  const btnCancelRec = mk('button', '', 'Cancel recording');
  btnCancelRec.addEventListener('click', () => cb.onCancelRecord());
  recRow.append(recStatus, btnCancelRec);
  recBox.append(recPrompt, recDots, recBar, recLive, recRow);

  const grid = mk('div', 'gb-tgrid');
  const rows = CORE_VOICE_COMMANDS.map((spec) => {
    const item = mk('div', 'gb-titem');
    const info = mk('div');
    const name = mk('strong');
    const desc = mk('small');
    info.append(name, desc);
    const btn = mk('button', '', 'Teach');
    btn.addEventListener('click', () => cb.onTeachOne(spec.id));
    item.append(info, btn);
    grid.append(item);
    return { spec, item, name, desc, btn };
  });

  const speakerBox = mk('div', 'gb-tspeaker');
  const speakerTop = mk('div', 'gb-tsrow');
  const btnSpeaker = mk('button', '', 'Only my voice');
  btnSpeaker.addEventListener('click', () => cb.onToggleSpeakerOnly());
  const speakerState = mk('small', 'gb-muted');
  speakerTop.append(btnSpeaker, speakerState);

  let currentMargin = 1;
  let threshPopupOpen = false;
  const btnThresh = mk('button', 'gb-tthresh');
  const threshLabel = mk('span', '', 'Voice match threshold');
  const threshVal = mk('small', 'gb-muted');
  btnThresh.append(threshLabel, threshVal);
  const threshPop = mk('div', 'gb-tpop',
    'Lower = stricter (fewer false triggers), higher = accepts more. Focus this control and turn your head left/right, or say “higher” / “lower” (step 0.05, range 0.60–1.80).');
  const threshRow = mk('label', 'gb-tsrow');
  const threshSliderLabel = mk('small', 'gb-muted', 'Adjust (0.60–1.80)');
  const threshInput = doc.createElement('input');
  threshInput.type = 'range';
  threshInput.min = '0.6';
  threshInput.max = '1.8';
  threshInput.step = '0.05';
  threshInput.setAttribute('aria-label', 'Voice match threshold');
  threshInput.addEventListener('input', () => cb.onSpeakerMargin(Number(threshInput.value)));
  threshRow.append(threshSliderLabel, threshInput);
  btnThresh.addEventListener('click', () => {
    threshPopupOpen = !threshPopupOpen;
    threshPop.hidden = !threshPopupOpen && nav.focusedElement() !== btnThresh;
  });

  const scoreNote = mk('small', 'gb-muted');
  const honestNote = mk('small', 'gb-muted',
    'Note: this is a lightweight timbre check (MFCC), not security biometrics. Only numeric templates are stored locally in this browser.');
  speakerBox.append(speakerTop, btnThresh, threshPop, threshRow, scoreNote, honestNote);

  const foot = mk('div', 'gb-tfoot');
  const btnAll = mk('button', 'pri', 'Start teaching (9 phrases)');
  btnAll.addEventListener('click', () => cb.onStartAll());
  const btnDelete = mk('button', 'gb-tdel', 'Delete all voice samples');
  btnDelete.addEventListener('click', () => cb.onDeleteAll());
  foot.append(btnAll, btnDelete);

  el.append(hdr, navHint, guideBox, micNote, recBox, recHeard, grid, speakerBox, foot);

  let lastView: TeachPanelView | null = null;
  const nav = createModalNav(el, {
    getItems: () => {
      if (lastView?.guideOpen) return [btnGuideStart, btnGuideClose];
      const all = [
        btnGuide, btnClose,
        ...(recBox.hidden ? [] : [btnCancelRec]),
        ...rows.map((r) => r.btn),
        btnSpeaker, btnThresh, btnAll, btnDelete,
      ];
      return all.filter((b) => !b.disabled && !b.hidden);
    },
    isRangeItem: (b) => b === btnThresh,
    onStepRange: (_b, delta) => {
      const next = Math.round(Math.max(0.6, Math.min(1.8, currentMargin + delta)) * 100) / 100;
      cb.onSpeakerMargin(next);
    },
    onFocusChange: (b) => {
      threshPop.hidden = !(threshPopupOpen || b === btnThresh);
    },
  });

  let wasOpen = false;
  let wasGuideOpen = false;

  return {
    el,
    update(v) {
      lastView = v;
      el.hidden = !v.open;
      if (!v.open) {
        wasOpen = false;
        wasGuideOpen = false;
        threshPopupOpen = false;
        nav.clear();
        return;
      }

      const langLabel = v.language === 'en' ? 'English' : 'Tiếng Việt';
      title.textContent = `Teach voice (${langLabel})`;
      micNote.hidden = v.micLive;

      guideBox.hidden = !v.guideOpen;
      if (v.guideOpen) {
        for (const { spec, li } of guideListItems) {
          li.textContent = `“${coreCommandPhrase(spec.id, v.language)}” (${spec.enMeaning})`;
        }
        btnGuideStart.disabled = !v.micLive;
      }

      // The Heard line lives outside the recording box: it also shows ASR text while idle and the last take's notice
      // after the recording has finished.
      recHeard.hidden = !v.heard;
      recHeard.textContent = v.heard ?? '';

      const rec = v.recording;
      recBox.hidden = rec === null;
      if (rec !== null) {
        const phrase = coreCommandPhrase(rec.command, v.language);
        const meaning = CORE_VOICE_COMMANDS.find((c) => c.id === rec.command)?.enMeaning ?? phrase;
        recPrompt.textContent = rec.measuring
          ? `Wait… (take ${rec.takeIndex + 1} / ${rec.takesTotal})`
          : `Say any short word you will remember for “${meaning}” — three times, about the same (take ${rec.takeIndex + 1} / ${rec.takesTotal}). Suggestion: “${phrase}”`;
        recDotEls.forEach((d, i) => d.classList.toggle('on', i < rec.takeIndex));
        recCount.textContent = `${rec.takeIndex} / ${rec.takesTotal}`;
        recBarFill.style.width = `${Math.round(Math.max(0, Math.min(1, rec.levelFraction)) * 100)}%`;
        recStatus.textContent = rec.statusText;
        const tone = rec.liveTone ?? 'idle';
        recLive.textContent = rec.liveText ?? '';
        recLive.hidden = !rec.liveText;
        recLive.setAttribute('data-tone', tone);
      }

      for (const row of rows) {
        const phrase = coreCommandPhrase(row.spec.id, v.language);
        const taught = v.taughtCommands.has(row.spec.id);
        const isRec = rec?.command === row.spec.id;
        row.name.textContent = phrase;
        row.desc.textContent = `${row.spec.enMeaning}${taught ? ' · ✓ Taught' : ''}`;
        row.item.className = `gb-titem${isRec ? ' active' : taught ? ' done' : ''}`;
        row.btn.textContent = taught ? 'Reteach' : 'Teach';
        row.btn.disabled = !v.micLive || rec !== null;
      }

      const canEnableSpeaker = v.hasSpeakerProfile && v.taughtCommands.size >= SPEAKER_GATE_MIN_COMMANDS;
      const effectiveSpeakerOnly = v.speakerOnly && canEnableSpeaker;
      btnSpeaker.setAttribute('aria-pressed', String(effectiveSpeakerOnly));
      btnSpeaker.disabled = !canEnableSpeaker;
      btnSpeaker.textContent = effectiveSpeakerOnly ? 'Only my voice: ON' : 'Only my voice: OFF';
      speakerState.textContent = !canEnableSpeaker
        ? `Teach at least ${SPEAKER_GATE_MIN_COMMANDS} phrases to enable (${v.taughtCommands.size}/${SPEAKER_GATE_MIN_COMMANDS} taught)`
        : effectiveSpeakerOnly
          ? 'Filtering by your voice profile'
          : 'Ready to filter by your voice';

      currentMargin = Number.isFinite(v.speakerMargin) ? v.speakerMargin : 1;
      threshInput.disabled = !v.hasSpeakerProfile;
      if (doc.activeElement !== threshInput) threshInput.value = String(currentMargin);
      const eff = v.baseThreshold === null ? null : v.baseThreshold * currentMargin;
      threshVal.textContent = eff === null
        ? `×${currentMargin.toFixed(2)}`
        : `${eff.toFixed(2)} (×${currentMargin.toFixed(2)})`;

      if (v.lastSpeakerScore) {
        const s = v.lastSpeakerScore;
        scoreNote.hidden = false;
        scoreNote.textContent = `Last heard: distance ${s.distance.toFixed(2)} / threshold ${s.threshold.toFixed(2)} → ${s.accepted ? '✓ Accepted' : '✗ Ignored (other voice)'}`;
      } else {
        scoreNote.hidden = true;
      }

      const untaughtCount = CORE_VOICE_COMMANDS.length - v.taughtCommands.size;
      btnAll.textContent = untaughtCount === 0
        ? 'Reteach all (9 phrases)'
        : untaughtCount === CORE_VOICE_COMMANDS.length
          ? 'Start teaching (9 phrases)'
          : `Continue teaching (${untaughtCount} left)`;
      btnAll.disabled = !v.micLive || rec !== null;
      btnDelete.disabled = v.taughtCommands.size === 0 && !v.hasSpeakerProfile;

      if (!wasOpen || wasGuideOpen !== v.guideOpen) {
        nav.reset(el);
      } else {
        nav.sync();
      }
      wasOpen = true;
      wasGuideOpen = v.guideOpen;
    },
    moveFocus: (dx, dy) => nav.move(dx, dy),
    activateFocused: () => nav.activateFocused(),
    focusedCenter: () => nav.focusedCenter(),
    destroy() { el.remove(); },
  };
}
