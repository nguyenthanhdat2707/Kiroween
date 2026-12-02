# Owner test — interaction v3 (head settle, Words mode)

These are the checks an agent cannot do: your face, your voice, your comfort. Everything is recorded locally and
downloaded as JSON — nothing is sent over the network.

## 0. Setup (once)

```bash
scripts/fetch-vosk.sh          # downloads + patches vosk-browser and the Vietnamese model (~34 MB, git-ignored)
npm run dev                    # or: npm run build && (cd apps/web && npx vite preview --host 127.0.0.1)
```
Open the app in Chrome, calibrate as usual, go to Voice Studio, press Start. The first time, the speech model takes
~5–10 s to load ("Words mode on" appears). Add `?words=0` to the URL to turn Words mode off (Sounds mode only).

## 1. T-head — 60 s head trace (key T)

Press **T** once, then for 60 s:
- 0–20 s: look at one point, sit naturally (do not try to be a statue).
- 20–40 s: keep looking at that point and read a sentence aloud.
- 40–60 s: aim at 5 small things on screen, one after another, pausing on each.

A file `head-trace-*.json` downloads. Put it in `docs/evidence/owner/`. I replay it through the old filter and the
new settle filter and tune the thresholds from your real data instead of simulated jitter.

## 2. T-asr — speech commands (key L)

Point at an empty spot on the canvas and say each command once, normally, with a short pause between them:

| #   | Say                                                    | Expected                                                                      |
| --- | ------------------------------------------------------ | ----------------------------------------------------------------------------- |
| 1   | hình tròn                                              | Circle preview centred at the cursor; then say "chốt" to set the radius point |
| 2   | chốt                                                   | Circle placed                                                                 |
| 3   | hình vuông bốn phân                                    | 4 cm square centred at the cursor (no second point)                           |
| 4   | hình tròn bán kính hai xăng ti mét                     | circle radius 2 cm                                                            |
| 5   | hình chữ nhật rộng bốn xăng ti mét cao hai xăng ti mét | 4 × 2 cm rectangle                                                            |
| 6   | đường thẳng năm phân                                   | 5 cm horizontal line                                                          |
| 7   | màu đỏ                                                 | ink becomes red (next shapes)                                                 |
| 8   | hoàn tác                                               | last shape removed                                                            |
| 9   | làm lại                                                | it comes back                                                                 |
| 10  | hình vuông hai mươi lăm mi li mét                      | 2.5 cm square                                                                 |
| 11  | màu xanh dương                                         | blue                                                                          |
| 12  | hủy                                                    | cancels a preview / closes a menu                                             |
| 13  | giữ / thả                                              | cursor holds / releases                                                       |

Then talk normally for 1 minute (phone call voice, about anything). **Nothing should be drawn.**
Please also note anything that felt slow (how long between finishing the sentence and seeing the shape).

## 3. T-comfort — 10 minutes of drawing

Draw a small Halloween card using only head + voice for 10 minutes. Afterwards rate 1–5:
- neck strain, voice strain, frustration, "the cursor stayed where I aimed when I spoke".

## What is verified vs not

- Verified by agents: unit/property tests (parser, sizes, latch timing, settle properties), build with vendor hash and
  egress checks, Vosk loads and decodes in Chromium under the app CSP, speed (22× real time native).
- **Not verified**: recognition accuracy on a real Vietnamese voice, false triggers in real conversation, comfort,
  whether the settle thresholds suit your head and camera. These need the three tests above.
