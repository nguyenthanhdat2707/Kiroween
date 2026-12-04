// Send-drawing helpers: turn the exported PNG into something another person can receive on WhatsApp or Telegram.
// Everything is injected (navigator, window, ClipboardItem) so it can be tested without a browser. The image never
// goes to a server of ours: it leaves the device only through the browser share sheet, the clipboard, or the file
// the user attaches in the messenger's own page.

export type MessengerId = 'telegram' | 'whatsapp';

export interface Messenger {
  readonly id: MessengerId;
  readonly label: string;
  /** Web client that accepts a pasted or attached PNG. Opened in a new tab with no opener. */
  readonly url: string;
}

export const MESSENGERS: Readonly<Record<MessengerId, Messenger>> = {
  telegram: { id: 'telegram', label: 'Telegram', url: 'https://web.telegram.org/a/' },
  whatsapp: { id: 'whatsapp', label: 'WhatsApp', url: 'https://web.whatsapp.com/' },
};

/** The one format every receiver can open: PNG (WhatsApp, Telegram, Zalo, Messenger, mail, iOS, Android, desktop). */
export const SHARE_MIME = 'image/png';

export type ShareOutcome = 'shared' | 'cancelled' | 'unsupported' | 'failed';

export interface ShareNavigator {
  canShare?(data: { files?: File[] }): boolean;
  share?(data: { files?: File[]; title?: string; text?: string }): Promise<void>;
  readonly clipboard?: { write?(items: unknown[]): Promise<void> };
}

export type ClipboardItemCtor = new (items: Record<string, Blob | Promise<Blob>>) => unknown;

export interface OpenerWindow {
  open(url: string, target: string, features: string): unknown;
}

/** `ghostbrush-2026-12-03T10-20-30-123Z.png`, same stamp the plain Export PNG download uses. */
export function pngFileName(now: Date): string {
  return `ghostbrush-${now.toISOString().replace(/[:.]/g, '-')}.png`;
}

export function toPngFile(blob: Blob, name: string): File {
  return new File([blob], name, { type: SHARE_MIME });
}

/** True when the browser can hand this file to the system share sheet (phones, Windows, macOS, ChromeOS). */
export function canShareFile(nav: ShareNavigator | null | undefined, file: File): boolean {
  if (!nav || typeof nav.share !== 'function' || typeof nav.canShare !== 'function') return false;
  try { return nav.canShare({ files: [file] }); } catch { return false; }
}

/** Opens the system share sheet with the PNG attached. Must be called from a real click or tap. */
export async function shareFile(nav: ShareNavigator | null | undefined, file: File, title: string): Promise<ShareOutcome> {
  if (!canShareFile(nav, file) || !nav?.share) return 'unsupported';
  try {
    await nav.share({ files: [file], title });
    return 'shared';
  } catch (e) {
    const name = e instanceof Error ? e.name : '';
    if (name === 'AbortError') return 'cancelled';
    if (name === 'NotAllowedError' || name === 'TypeError') return 'unsupported';
    return 'failed';
  }
}

/** Puts the PNG on the clipboard so it can be pasted into a chat (Ctrl+V / Cmd+V). */
export async function copyPng(nav: ShareNavigator | null | undefined, Item: ClipboardItemCtor | undefined, blob: Blob): Promise<boolean> {
  const write = nav?.clipboard?.write;
  if (typeof write !== 'function' || Item === undefined) return false;
  try {
    await write.call(nav?.clipboard, [new Item({ [SHARE_MIME]: blob })]);
    return true;
  } catch {
    return false;
  }
}

/** Opens the messenger's web client in a new tab. Returns false when the browser blocked the tab. */
export function openMessenger(win: OpenerWindow | null | undefined, id: MessengerId): boolean {
  if (!win) return false;
  try { return win.open(MESSENGERS[id].url, '_blank', 'noopener,noreferrer') != null; } catch { return false; }
}

/** Instruction shown after the image is on the clipboard and the messenger tab is open. */
export function pasteHint(id: MessengerId, mac: boolean): string {
  return `Image copied. In ${MESSENGERS[id].label} open a chat, press ${mac ? '⌘V' : 'Ctrl+V'} and send.`;
}
