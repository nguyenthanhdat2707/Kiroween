// Task 2.2 (test-owned). Playwright configuration for browser regression.
// Requirements: R3.5 (latency budget measured in Chromium), R5.1 (fixtures), R5.7 (take separation), R6.1 (parity fixture lives elsewhere).
// Chromium flags per .kiro/steering/tech.md:
//   --use-fake-device-for-media-stream --use-fake-ui-for-media-stream --use-file-for-fake-audio-capture=<wav>
// plus --use-file-for-fake-video-capture=<y4m> for the real-face project (ARCHITECTURE-v2 §5).
//
// Projects
//   chromium-fake-mic  specs WITHOUT the "@face" title tag. Standard faceless fake camera. Audio file from
//                      VJ_FAKE_AUDIO_WAV when set, otherwise Chromium's built-in fake audio.
//   chromium-face      specs WITH the "@face" title tag. Cleared-face y4m plus the aligned WAV from
//                      fixtures/face/. A missing file is NOT skipped: Chromium is still pointed at it so the spec fails.
//
// The web server serves the production build (`vite preview`). Run `npm run build` first; the build itself is owned by task 6.5.
import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const cwd = process.cwd();
const e2eRoot =
  [join(cwd, 'e2e'), join(cwd, 'apps', 'web', 'e2e')].find((p) => existsSync(join(p, 'playwright.config.ts'))) ??
  join(cwd, 'e2e');
const repoRoot = join(e2eRoot, '..', '..', '..');
const faceDir = join(e2eRoot, 'fixtures', 'face');

export const FACE_Y4M = join(faceDir, 'cleared-face.y4m');
export const FACE_WAV = join(faceDir, 'cleared-face.wav');

const PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const noLoop = process.env['VJ_FAKE_AUDIO_NOLOOP'] === '1' ? '%noloop' : '';

const baseArgs: readonly string[] = [
  '--use-fake-device-for-media-stream',
  '--use-fake-ui-for-media-stream',
];

const fakeMicWav = process.env['VJ_FAKE_AUDIO_WAV'];
const fakeMicArgs: readonly string[] =
  fakeMicWav !== undefined && fakeMicWav !== ''
    ? [...baseArgs, `--use-file-for-fake-audio-capture=${fakeMicWav}${noLoop}`]
    : baseArgs;

const faceArgs: readonly string[] = [
  ...baseArgs,
  `--use-file-for-fake-audio-capture=${FACE_WAV}${noLoop}`,
  `--use-file-for-fake-video-capture=${FACE_Y4M}`,
];

const serverCommand =
  process.env['VJ_E2E_SERVER_COMMAND'] ??
  `npm run preview --workspace apps/web -- --host 127.0.0.1 --port ${PORT} --strictPort`;

export default defineConfig({
  testDir: e2eRoot,
  testMatch: '**/*.spec.ts',
  testIgnore: ['unit/**'],
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 120_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    headless: true,
    acceptDownloads: true,
    permissions: ['camera', 'microphone'],
  },
  projects: [
    {
      name: 'chromium-fake-mic',
      grepInvert: /@face/,
      use: { browserName: 'chromium', launchOptions: { args: [...fakeMicArgs] } },
    },
    {
      name: 'chromium-face',
      grep: /@face/,
      use: { browserName: 'chromium', launchOptions: { args: [...faceArgs] } },
    },
  ],
  webServer: {
    command: serverCommand,
    cwd: repoRoot,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
