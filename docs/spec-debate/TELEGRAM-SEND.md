# Send drawing to Telegram — owner request, 2026-12-04

The owner asked for a way to send the finished drawing to another person on WhatsApp or Telegram, without a click on the final step so that a head, eye or voice "select" can trigger it.

## Implemented scope

- **Send drawing…** (Settings): a dialog with the PNG preview, Web Share (system share sheet, where the browser supports files), copy-to-clipboard plus a Telegram / WhatsApp web tab, and Save PNG. No network call of ours.
- **Send to Telegram** (Settings): one step, no dialog, no click needed. `fetch` POST of the PNG to `https://api.telegram.org/bot<token>/sendPhoto`. The bot token and chat id are entered once in the dialog and stored only in browser storage (`ghostbrush.telegram`). `getUpdates` is used once to find the chat id.
- WhatsApp has no equivalent: `wa.me` links carry text only, and the Cloud API needs a server and a secret token.

## Conflict with the current spec (needs owner decision)

- **R16.3** requires CSP `connect-src 'self' blob:` and a test on the served build. The build now allows `https://api.telegram.org` as well (`vercel.json`, `apps/web/vercel.json`, `apps/web/vite.config.ts`).
- **R16.4 / privacy.md** say no request leaves the origin. Now exactly one kind of request can: the PNG of the committed drawing, to Telegram, only when the user presses Send to Telegram. No audio, MFCC frame, landmark, head sample or profile is ever in that request. R16.4's 60 s steady-state run still sees zero cross-origin requests because nothing is sent until the user acts.
- **R16.1** is untouched: no new dependency.
- `docs/submission/DEVPOST.md`, `VIDEO-SCRIPT.md` and `SUMMARY-VI.md` quote `connect-src 'self'`. They need rewording before submission, for example: "audio and camera data never leave the browser; the only optional outbound request is the drawing PNG to Telegram, on the user's command".

## Risk

The bot token lives in the user's browser. Anyone with the page open on that profile can read it from storage. Use a bot made only for this, and do not put a shared token into a public deployment.

## Test/spec follow-up

- Spec owner: amend R16.3 and R16.4 (allow the one named host for the drawing image only) or reject the feature and revert the CSP lines.
- Test owner: unit tests for `ui/telegramSend.ts` (token and chat validation, error text never contains the token, network failure, Telegram error description) and `storage/telegramConfig.ts`; extend `e2e/send.spec.ts` with a stubbed `fetch` to `api.telegram.org` and a check that the request body has the PNG and no other field than `chat_id` and `photo`.
