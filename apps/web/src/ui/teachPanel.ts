import type { VoiceLanguage } from '../model/voiceIntent.ts';
import {
  CORE_VOICE_COMMANDS, SPEAKER_GATE_MIN_COMMANDS, TEACH_TAKES_REQUIRED, coreCommandPhrase, type CoreVoiceCommand,
} from '../model/voiceTeach.ts';

export interface TeachRecordingView {
  readonly command: CoreVoiceCommand;
  readonly takeIndex: number; // 0..2
  readonly takesTotal: number;
  readonly speaking: boolean;
  readonly measuring?: boolean;
  readonly levelFraction: number; // 0..1
  readonly statusText: string;
}

export interface TeachPanelView {
  readonly open: boolean;
  readonly language: VoiceLanguage;
  readonly micLive: boolean;
  readonly taughtCommands: ReadonlySet<CoreVoiceCommand>;
  readonly recording: TeachRecordingView | null;
  readonly speakerOnly: boolean;
  readonly hasSpeakerProfile: boolean;
  readonly baseThreshold: number | null;
  readonly speakerMargin: number;
  readonly lastSpeakerScore: Readonly<{ distance: number; threshold: number; accepted: boolean }> | null;
}

export interface TeachPanelCallbacks {
  onClose(): void;
  onStartAll(): void;
  onTeachOne(command: CoreVoiceCommand): void;
  onCancelRecord(): void;
  onToggleSpeakerOnly(): void;
  onSpeakerMargin(margin: number): void;
  onDeleteAll(): void;
}

export interface TeachPanel {
  readonly el: HTMLElement;
  update(v: TeachPanelView): void;
  destroy(): void;
}

export const TEACH_CSS = `
#gb-teach{position:absolute;z-index:40;left:50%;top:50%;transform:translate(-50%,-50%);width:min(680px,calc(100% - 24px));
max-height:calc(100% - 36px);overflow-y:auto;padding:16px 20px;display:grid;gap:12px;background:var(--vj-surface);
border-radius:var(--r);box-shadow:var(--vj-shadow)}
.gb-thdr{display:flex;align-items:center;justify-content:space-between;gap:8px}
.gb-thdr h2{margin:0;font-size:18px}
.gb-trec{border:2px solid var(--vj-focus);border-radius:var(--r-sm);padding:10px 12px;background:var(--vj-bg);display:grid;gap:8px}
.gb-trec b{font-size:20px;line-height:1.2}
.gb-tbar{height:8px;border-radius:4px;background:var(--vj-edge);overflow:hidden}
.gb-tbar i{display:block;height:100%;background:var(--vj-state-open);transition:width 60ms linear}
.gb-tgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:8px}
.gb-titem{border:1px solid var(--vj-edge);border-radius:var(--r-sm);padding:8px 10px;background:var(--vj-bg);
display:flex;align-items:center;justify-content:space-between;gap:8px}
.gb-titem.done{border-color:var(--vj-state-open)}
.gb-titem.active{border-color:var(--vj-focus);border-width:2px}
.gb-titem strong{display:block;font-size:14px}
.gb-titem small{display:block;font-size:11px;color:var(--vj-text-muted)}
.gb-tspeaker{border:1px solid var(--vj-edge);border-radius:var(--r-sm);padding:10px 12px;background:var(--vj-bg);display:grid;gap:8px}
.gb-tsrow{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.gb-tfoot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.gb-tdel{border-color:var(--vj-state-error);color:var(--vj-state-error)}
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
  el.setAttribute('aria-label', 'Dạy giọng');
  el.hidden = true;

  const hdr = mk('div', 'gb-thdr');
  const title = mk('h2', '', 'Dạy giọng nói (Voice Teaching)');
  const btnClose = mk('button', '', 'Đóng');
  btnClose.addEventListener('click', () => cb.onClose());
  hdr.append(title, btnClose);

  const micNote = mk('div', 'gb-warn', 'Micro đang tắt — hãy bấm “Bật camera và micro” (hoặc Start) trước khi ghi âm.');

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
  const recStatus = mk('small', 'gb-muted');
  const btnCancelRec = mk('button', '', 'Huỷ ghi');
  btnCancelRec.addEventListener('click', () => cb.onCancelRecord());
  recRow.append(recStatus, btnCancelRec);
  recBox.append(recPrompt, recDots, recBar, recRow);

  const grid = mk('div', 'gb-tgrid');
  const rows = CORE_VOICE_COMMANDS.map((spec) => {
    const item = mk('div', 'gb-titem');
    const info = mk('div');
    const name = mk('strong');
    const desc = mk('small');
    info.append(name, desc);
    const btn = mk('button', '', 'Dạy');
    btn.addEventListener('click', () => cb.onTeachOne(spec.id));
    item.append(info, btn);
    grid.append(item);
    return { spec, item, name, desc, btn };
  });

  const speakerBox = mk('div', 'gb-tspeaker');
  const speakerTop = mk('div', 'gb-tsrow');
  const btnSpeaker = mk('button', '', 'Chỉ nghe giọng tôi');
  btnSpeaker.addEventListener('click', () => cb.onToggleSpeakerOnly());
  const speakerState = mk('small', 'gb-muted');
  speakerTop.append(btnSpeaker, speakerState);

  const threshRow = mk('label', 'gb-tsrow');
  const threshLabel = mk('span', '', 'Ngưỡng nhận giọng');
  const threshInput = doc.createElement('input');
  threshInput.type = 'range';
  threshInput.min = '0.6';
  threshInput.max = '1.8';
  threshInput.step = '0.05';
  threshInput.addEventListener('input', () => cb.onSpeakerMargin(Number(threshInput.value)));
  const threshVal = mk('small', 'gb-muted');
  threshRow.append(threshLabel, threshInput, threshVal);

  const scoreNote = mk('small', 'gb-muted');
  const honestNote = mk('small', 'gb-muted',
    'Giới hạn: đây là kiểm tra đơn giản theo màu âm giọng (MFCC), không phải sinh trắc học bảo mật. Dữ liệu chỉ gồm các con số mẫu lưu cục bộ trong trình duyệt.');
  speakerBox.append(speakerTop, threshRow, scoreNote, honestNote);

  const foot = mk('div', 'gb-tfoot');
  const btnAll = mk('button', 'pri', 'Bắt đầu dạy (9 lệnh)');
  btnAll.addEventListener('click', () => cb.onStartAll());
  const btnDelete = mk('button', 'gb-tdel', 'Xoá tất cả mẫu giọng');
  btnDelete.addEventListener('click', () => cb.onDeleteAll());
  foot.append(btnAll, btnDelete);

  el.append(hdr, micNote, recBox, grid, speakerBox, foot);

  return {
    el,
    update(v) {
      el.hidden = !v.open;
      if (!v.open) return;

      const langLabel = v.language === 'en' ? 'English' : 'Tiếng Việt';
      title.textContent = `Dạy giọng nói (${langLabel})`;
      micNote.hidden = v.micLive;

      const rec = v.recording;
      recBox.hidden = rec === null;
      if (rec !== null) {
        const phrase = coreCommandPhrase(rec.command, v.language);
        recPrompt.textContent = rec.measuring
          ? `Chờ… (lần ${rec.takeIndex + 1} / ${rec.takesTotal})`
          : `Hãy nói rõ: “${phrase}” (lần ${rec.takeIndex + 1} / ${rec.takesTotal})`;
        recDotEls.forEach((d, i) => d.classList.toggle('on', i < rec.takeIndex));
        recCount.textContent = `${rec.takeIndex} / ${rec.takesTotal}`;
        recBarFill.style.width = `${Math.round(Math.max(0, Math.min(1, rec.levelFraction)) * 100)}%`;
        recStatus.textContent = rec.statusText;
      }

      for (const row of rows) {
        const phrase = coreCommandPhrase(row.spec.id, v.language);
        const meaning = v.language === 'en' ? row.spec.enMeaning : row.spec.viMeaning;
        const taught = v.taughtCommands.has(row.spec.id);
        const isRec = rec?.command === row.spec.id;
        row.name.textContent = phrase;
        row.desc.textContent = `${meaning}${taught ? ' · ✓ Đã dạy' : ''}`;
        row.item.className = `gb-titem${isRec ? ' active' : taught ? ' done' : ''}`;
        row.btn.textContent = taught ? 'Dạy lại' : 'Dạy';
        row.btn.disabled = !v.micLive || rec !== null;
      }

      const canEnableSpeaker = v.hasSpeakerProfile && v.taughtCommands.size >= SPEAKER_GATE_MIN_COMMANDS;
      const effectiveSpeakerOnly = v.speakerOnly && canEnableSpeaker;
      btnSpeaker.setAttribute('aria-pressed', String(effectiveSpeakerOnly));
      btnSpeaker.disabled = !canEnableSpeaker;
      btnSpeaker.textContent = effectiveSpeakerOnly ? 'Chỉ nghe giọng tôi: BẬT' : 'Chỉ nghe giọng tôi: TẮT';
      speakerState.textContent = !canEnableSpeaker
        ? `Cần dạy ít nhất ${SPEAKER_GATE_MIN_COMMANDS} lệnh để bật (đã dạy ${v.taughtCommands.size}/${SPEAKER_GATE_MIN_COMMANDS} — hồ sơ cần nhiều nguyên âm)`
        : effectiveSpeakerOnly
          ? 'Đang lọc theo giọng của bạn'
          : 'Sẵn sàng lọc theo giọng của bạn';

      const margin = Number.isFinite(v.speakerMargin) ? v.speakerMargin : 1;
      threshInput.disabled = !v.hasSpeakerProfile;
      if (doc.activeElement !== threshInput) threshInput.value = String(margin);
      const eff = v.baseThreshold === null ? null : v.baseThreshold * margin;
      threshVal.textContent = eff === null
        ? `×${margin.toFixed(2)}`
        : `Ngưỡng ${eff.toFixed(2)} (×${margin.toFixed(2)})`;

      if (v.lastSpeakerScore) {
        const s = v.lastSpeakerScore;
        scoreNote.hidden = false;
        scoreNote.textContent = `Lần nghe gần nhất: độ lệch ${s.distance.toFixed(2)} / ngưỡng ${s.threshold.toFixed(2)} → ${s.accepted ? '✓ Đúng giọng' : '✗ Bỏ qua (giọng khác)'}`;
      } else {
        scoreNote.hidden = true;
      }

      const untaughtCount = CORE_VOICE_COMMANDS.length - v.taughtCommands.size;
      btnAll.textContent = untaughtCount === 0
        ? 'Dạy lại tất cả (9 lệnh)'
        : untaughtCount === CORE_VOICE_COMMANDS.length
          ? 'Bắt đầu dạy (9 lệnh)'
          : `Dạy tiếp (${untaughtCount} lệnh chưa dạy)`;
      btnAll.disabled = !v.micLive || rec !== null;
      btnDelete.disabled = v.taughtCommands.size === 0 && !v.hasSpeakerProfile;
    },
    destroy() { el.remove(); },
  };
}
