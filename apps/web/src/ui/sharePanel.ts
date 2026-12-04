// Send drawing: a small dialog that saves the drawing as a PNG and hands it to WhatsApp, Telegram or any other app.
// Browser rule: the share sheet, the clipboard and a new tab all need a real click, tap or Enter on the button.
// A head-pointer or eye "select" produces a synthetic click, so the final step may need a helper to press it.
import {
  MESSENGERS, canShareFile, copyPng, openMessenger, pasteHint, pngFileName, shareFile, toPngFile,
  type ClipboardItemCtor, type MessengerId, type OpenerWindow, type ShareNavigator,
} from './shareImage.ts';
import { isConfigured, isValidChatId, isValidToken, type TelegramChat, type TelegramConfig, type TelegramFindResult, type TelegramSendResult } from './telegramSend.ts';

/** Telegram bot delivery, supplied by the shell (it owns fetch and storage). */
export interface TelegramDeps {
  load(): TelegramConfig | null;
  save(c: TelegramConfig): boolean;
  clear(): void;
  send(blob: Blob, fileName: string): Promise<TelegramSendResult>;
  find(token: string): Promise<TelegramFindResult>;
}

export interface SharePanelDeps {
  /** Renders the committed ink on a white background (the same image as Export PNG). */
  readonly getPng: () => Promise<Blob>;
  readonly nav: ShareNavigator | null;
  readonly win: OpenerWindow | null;
  readonly clipboardItem?: ClipboardItemCtor;
  readonly mac?: boolean;
  readonly now?: () => Date;
  /** Save an editable .excalidraw file of the drawing (shell-owned). */
  readonly onExcalidraw?: () => void;
  readonly telegram?: TelegramDeps;
  /** Called after the bot settings are saved or forgotten, so the Settings button can follow. */
  readonly onTelegramChange?: () => void;
  readonly onOpenChange?: (open: boolean) => void;
}

export interface SharePanel {
  readonly el: HTMLElement;
  open(): Promise<void>;
  close(): void;
  isOpen(): boolean;
  destroy(): void;
}

export const SHARE_CSS = `
#gb-share-backdrop{position:fixed;z-index:70;inset:0;background:rgb(24 24 28/.45)}
#gb-share{position:fixed;z-index:71;left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100vw - 24px));
max-height:calc(100vh - 32px);overflow-y:auto;padding:16px 18px;display:grid;gap:12px;background:var(--vj-surface);
border-radius:var(--r);box-shadow:var(--vj-shadow)}
#gb-share[hidden],#gb-share-backdrop[hidden]{display:none}
#gb-share header{display:flex;align-items:center;justify-content:space-between;gap:8px}
#gb-share h2{margin:0;font-size:20px}
#gb-share .gb-share-preview{display:block;max-width:100%;max-height:200px;margin:0 auto;background:#FFFFFF;border:1px solid var(--vj-edge);border-radius:var(--r-sm)}
#gb-share .gb-share-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#gb-share .gb-share-actions .wide{grid-column:1/-1}
#gb-share .gb-share-actions button{padding:10px 12px;font-size:15px}
#gb-share details{border:1px solid var(--vj-edge);border-radius:var(--r-sm);padding:8px 10px;background:var(--vj-bg)}
#gb-share summary{cursor:pointer;font-weight:600}
#gb-share .gb-tg-form{display:grid;gap:8px;margin-top:8px}
#gb-share .gb-tg-form ol{margin:0;padding-left:18px;font-size:13px;display:grid;gap:2px}
#gb-share .gb-tg-form label{display:grid;gap:3px;font-size:13px}
#gb-share .gb-tg-form input{font:inherit;padding:8px;border:1px solid var(--vj-border);border-radius:var(--r-xs);background:#FFFFFF;color:var(--vj-text)}
#gb-share .gb-tg-row{display:flex;gap:8px;flex-wrap:wrap}
#gb-share .gb-share-note{margin:0;font-size:13px;color:var(--vj-text-muted)}
#gb-share .gb-share-status{margin:0;min-height:20px;font-size:14px}
#gb-share .gb-share-status[data-tone="ok"]{color:var(--vj-state-open)}
#gb-share .gb-share-status[data-tone="warn"]{color:var(--vj-state-warn)}
#gb-share .gb-share-status[data-tone="bad"]{color:var(--vj-state-error)}
`;

export function mountSharePanel(doc: Document, deps: SharePanelDeps): SharePanel {
  const mk = <K extends keyof HTMLElementTagNameMap>(tag: K, text = ''): HTMLElementTagNameMap[K] => {
    const e = doc.createElement(tag);
    if (text) e.textContent = text;
    return e;
  };
  const now = deps.now ?? ((): Date => new Date());

  const backdrop = mk('div');
  backdrop.id = 'gb-share-backdrop';
  backdrop.hidden = true;
  const el = mk('section');
  el.id = 'gb-share';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Send drawing');
  el.hidden = true;

  const title = mk('h2', 'Send drawing');
  const btnClose = mk('button', 'Close');
  const head = mk('header');
  head.append(title, btnClose);

  const preview = mk('img');
  preview.className = 'gb-share-preview';
  preview.alt = 'Preview of your drawing';
  preview.hidden = true;

  const btnTgSend = mk('button', 'Send to Telegram bot');
  btnTgSend.className = 'pri wide';
  btnTgSend.hidden = deps.telegram === undefined;
  const btnShare = mk('button', 'Share to any app…');
  btnShare.className = 'wide';
  const btnTelegram = mk('button', 'Telegram');
  const btnWhatsApp = mk('button', 'WhatsApp');
  const btnCopy = mk('button', 'Copy image');
  const btnSave = mk('button', 'Save PNG');
  const btnExcalidraw = mk('button', 'Save for Excalidraw');
  btnExcalidraw.hidden = deps.onExcalidraw === undefined;
  btnExcalidraw.title = 'An editable .excalidraw file: open it at excalidraw.com, edit shapes, or start Live collaboration';
  const actions = mk('div');
  actions.className = 'gb-share-actions';
  actions.append(btnTgSend, btnShare, btnTelegram, btnWhatsApp, btnCopy, btnSave, btnExcalidraw);

  const status = mk('p');
  status.className = 'gb-share-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  const note = mk('p', 'PNG opens on every phone, computer and chat app, so the other person can use any platform. '
    + 'Only the image you see here is sent, and only through the app you choose.');
  note.className = 'gb-share-note';
  // ---- Telegram bot setup (one-time; afterwards one select sends, no paste) ----
  const tgBox = mk('details');
  tgBox.hidden = deps.telegram === undefined;
  const tgSummary = mk('summary', 'Telegram bot: send in one step');
  const tgForm = mk('div');
  tgForm.className = 'gb-tg-form';
  const tgSteps = mk('ol');
  for (const t of [
    'In Telegram open @BotFather, send /newbot, and copy the token it gives you.',
    'The person who will receive drawings opens your bot and presses Start.',
    'Paste the token here, press Find chat, then Save.',
  ]) tgSteps.append(mk('li', t));
  const tokenLabel = mk('label', 'Bot token');
  const tokenInput = mk('input');
  tokenInput.type = 'password';
  tokenInput.autocomplete = 'off';
  tokenInput.spellcheck = false;
  tokenInput.placeholder = '123456789:AA…';
  tokenLabel.append(tokenInput);
  const chatLabel = mk('label', 'Chat id');
  const chatInput = mk('input');
  chatInput.type = 'text';
  chatInput.autocomplete = 'off';
  chatInput.spellcheck = false;
  chatInput.placeholder = 'number, or @channelname';
  chatLabel.append(chatInput);
  const tgFound = mk('div');
  tgFound.className = 'gb-tg-row';
  const btnFind = mk('button', 'Find chat');
  const btnTgSave = mk('button', 'Save bot');
  const btnTgForget = mk('button', 'Forget bot');
  const tgRow = mk('div');
  tgRow.className = 'gb-tg-row';
  tgRow.append(btnFind, btnTgSave, btnTgForget);
  const tgNote = mk('small', 'The token stays in this browser only. A drawing is sent to Telegram only when you press Send to Telegram bot (or its Settings twin). Nothing else is sent.');
  tgForm.append(tgSteps, tokenLabel, chatLabel, tgFound, tgRow, tgNote);
  tgBox.append(tgSummary, tgForm);
  el.append(head, preview, actions, tgBox, status, note);
  const wrap = mk('div');
  wrap.append(backdrop, el);

  const say = (text: string, tone: 'info' | 'ok' | 'warn' | 'bad' = 'info'): void => {
    status.textContent = text;
    status.dataset.tone = tone;
  };

  let blob: Blob | null = null;
  let file: File | null = null;
  let previewUrl: string | null = null;
  let isOpen = false;
  let busy = false;
  let returnFocus: Element | null = null;

  let syncTelegramRef: () => void = () => undefined;
  const setBusy = (b: boolean): void => {
    busy = b;
    for (const x of [btnShare, btnTelegram, btnWhatsApp, btnCopy, btnSave]) x.disabled = b || blob === null;
    syncTelegramRef();
  };
  const freePreview = (): void => {
    if (previewUrl !== null) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    preview.removeAttribute('src');
    preview.hidden = true;
  };

  const download = (): void => {
    if (blob === null || file === null) return;
    const url = URL.createObjectURL(blob);
    const a = doc.createElement('a');
    a.href = url;
    a.download = file.name;
    doc.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const viaMessenger = async (id: MessengerId): Promise<void> => {
    if (blob === null || busy) return;
    setBusy(true);
    // Start the copy in the click's own turn; the new tab opens straight after it finishes.
    const copied = await copyPng(deps.nav, deps.clipboardItem, blob);
    if (!copied) download();
    const opened = openMessenger(deps.win, id);
    if (copied && opened) say(pasteHint(id, deps.mac === true), 'ok');
    else if (copied) say(`Image copied, but the browser blocked the ${MESSENGERS[id].label} tab. Open ${MESSENGERS[id].url} yourself and paste.`, 'warn');
    else if (opened) say(`Image saved as ${file?.name ?? 'a PNG'}. In ${MESSENGERS[id].label} attach that file (paperclip) and send.`, 'ok');
    else say(`Image saved as ${file?.name ?? 'a PNG'}. Open ${MESSENGERS[id].url} and attach it.`, 'warn');
    setBusy(false);
  };

  btnShare.addEventListener('click', () => {
    if (file === null || busy) return;
    setBusy(true);
    void shareFile(deps.nav, file, 'My Ghostbrush drawing').then((r) => {
      if (r === 'shared') say('Sent to the app you chose.', 'ok');
      else if (r === 'cancelled') say('Sharing cancelled. Nothing was sent.', 'info');
      else if (r === 'unsupported') say('This browser or this kind of click cannot open the share sheet. Use Telegram, WhatsApp or Copy image.', 'warn');
      else say('Sharing failed. Use Copy image or Save PNG instead.', 'bad');
      setBusy(false);
    });
  });
  btnTelegram.addEventListener('click', () => { void viaMessenger('telegram'); });
  btnWhatsApp.addEventListener('click', () => { void viaMessenger('whatsapp'); });
  btnCopy.addEventListener('click', () => {
    if (blob === null || busy) return;
    setBusy(true);
    void copyPng(deps.nav, deps.clipboardItem, blob).then((ok) => {
      say(ok ? `Image copied. Paste it in any chat (${deps.mac === true ? '⌘V' : 'Ctrl+V'}).` : 'This browser blocked copying. Use Save PNG.', ok ? 'ok' : 'warn');
      setBusy(false);
    });
  });
  btnExcalidraw.addEventListener('click', () => { deps.onExcalidraw?.(); say('Excalidraw file saved. Open it at excalidraw.com.', 'ok'); });
  btnSave.addEventListener('click', () => { download(); say(`Saved ${file?.name ?? 'PNG'}. Attach it in any chat.`, 'ok'); });

  // ---- Telegram bot ----
  const tg = deps.telegram;
  const syncTelegram = (): void => {
    const cfg = tg?.load() ?? null;
    const ready = isConfigured(cfg);
    btnTgSend.disabled = busy || blob === null || !ready;
    btnTgSend.title = ready ? 'Send this drawing to your Telegram bot chat' : 'Set up the Telegram bot below first';
    btnTgForget.disabled = cfg === null;
    tokenInput.placeholder = ready ? 'saved (hidden)' : '123456789:AA…';
    if (cfg !== null && chatInput.value === '') chatInput.value = cfg.chatId;
  };
  const showChats = (chats: readonly TelegramChat[]): void => {
    tgFound.replaceChildren();
    for (const c of chats) {
      const b = mk('button', c.label);
      b.addEventListener('click', () => { chatInput.value = c.id; say(`Chat ${c.label} chosen. Press Save bot.`, 'ok'); });
      tgFound.append(b);
    }
  };
  btnFind.addEventListener('click', () => {
    const token = tokenInput.value.trim() || tg?.load()?.token || '';
    if (tg === undefined) return;
    if (!isValidToken(token)) { say('Paste the bot token from @BotFather first.', 'warn'); return; }
    say('Looking for the chat…');
    void tg.find(token).then((r) => {
      if (!r.ok) { say(r.detail, 'bad'); return; }
      if (r.chats.length === 0) { say('Nothing yet. Open your bot in Telegram, press Start, then press Find chat again.', 'warn'); return; }
      showChats(r.chats);
      if (r.chats.length === 1 && r.chats[0] !== undefined) chatInput.value = r.chats[0].id;
      say(r.chats.length === 1 ? 'Chat found. Press Save bot.' : 'Pick the chat to send to.', 'ok');
    });
  });
  btnTgSave.addEventListener('click', () => {
    if (tg === undefined) return;
    const token = tokenInput.value.trim() || tg.load()?.token || '';
    const chatId = chatInput.value.trim();
    if (!isValidToken(token)) { say('That token does not look right. Copy it again from @BotFather.', 'warn'); return; }
    if (!isValidChatId(chatId)) { say('Chat id must be a number (or @channelname). Use Find chat.', 'warn'); return; }
    if (!tg.save({ token, chatId })) { say('Could not save in this browser.', 'bad'); return; }
    tokenInput.value = '';
    say('Telegram bot saved. Send to Telegram bot is ready.', 'ok');
    syncTelegram();
    deps.onTelegramChange?.();
  });
  btnTgForget.addEventListener('click', () => {
    tg?.clear();
    tokenInput.value = '';
    chatInput.value = '';
    tgFound.replaceChildren();
    say('Telegram bot forgotten.', 'info');
    syncTelegram();
    deps.onTelegramChange?.();
  });
  btnTgSend.addEventListener('click', () => {
    if (tg === undefined || blob === null || file === null || busy) return;
    setBusy(true);
    void tg.send(blob, file.name).then((r) => {
      say(r.ok ? 'Sent to Telegram.' : r.detail, r.ok ? 'ok' : 'bad');
      setBusy(false);
    });
  });

  const close = (): void => {
    if (!isOpen) return;
    isOpen = false;
    el.hidden = true;
    backdrop.hidden = true;
    freePreview();
    blob = null;
    file = null;
    (returnFocus as HTMLElement | null)?.focus?.();
    deps.onOpenChange?.(false);
  };
  syncTelegramRef = syncTelegram;
  btnClose.addEventListener('click', close);
  backdrop.addEventListener('click', close);
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && isOpen) { e.preventDefault(); e.stopPropagation(); close(); }
  };
  el.addEventListener('keydown', onKey);

  const open = async (): Promise<void> => {
    if (isOpen) return;
    isOpen = true;
    returnFocus = doc.activeElement;
    blob = null;
    file = null;
    el.hidden = false;
    backdrop.hidden = false;
    setBusy(true);
    say('Preparing your drawing…');
    deps.onOpenChange?.(true);
    tgBox.open = !isConfigured(tg?.load() ?? null);
    btnClose.focus();
    try {
      const made = await deps.getPng();
      if (!isOpen) return;
      blob = made;
      file = toPngFile(made, pngFileName(now()));
      previewUrl = URL.createObjectURL(made);
      preview.src = previewUrl;
      preview.hidden = false;
      btnShare.hidden = !canShareFile(deps.nav, file);
      setBusy(false);
      say(btnShare.hidden
        ? 'Pick Telegram or WhatsApp: the image is copied for you to paste. Or save the PNG.'
        : 'Pick an app to send it to, or save the PNG.');
      syncTelegram();
      (btnTgSend.hidden || btnTgSend.disabled ? (btnShare.hidden ? btnTelegram : btnShare) : btnTgSend).focus();
    } catch {
      if (isOpen) { say('Could not prepare the image. Your drawing is unchanged.', 'bad'); setBusy(false); }
    }
  };

  return {
    el: wrap,
    open,
    close,
    isOpen: () => isOpen,
    destroy: () => { close(); wrap.remove(); },
  };
}
