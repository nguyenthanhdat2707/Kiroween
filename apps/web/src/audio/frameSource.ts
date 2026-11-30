// Task 6.4 — audio frame sources entry (design "apps/web/src": isStalled, createMicFrameSource, createArrayFrameSource).
export { isStalled } from './stall.ts';
export { createMicFrameSource, mediaErrorReason, MIC_CONSTRAINTS, type MicDeps } from './mic.ts';
export { createArrayFrameSource, type ArrayAudioOptions } from './array.ts';
export type { AudioSource, AudioStartOptions, DeviceErrorListener } from './types.ts';
