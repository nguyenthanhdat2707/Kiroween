// Task 6.4 — loader for the self-hosted Face Landmarker (ADR-013; R13.1, R16.1–R16.3).
// The runtime is the exact-pinned `@mediapipe/tasks-vision` (the only runtime dependency; task 6.5 resolves it to the
// vendored, usage-logger-patched copy). Wasm and model load from `vendor/mediapipe/` on the app's own origin.
// One face, VIDEO mode, blendshapes and transformation matrix on; GPU delegate with a CPU fallback (H4 provenance).

export interface LandmarkerLike {
  detectForVideo(video: HTMLVideoElement, timestampMs: number): unknown;
  close(): void;
}

export const VENDOR_DIR = 'vendor/mediapipe/';

export function landmarkerOptions(base: URL, delegate: 'GPU' | 'CPU') {
  return {
    baseOptions: { modelAssetPath: new URL('face_landmarker.task', base).href, delegate },
    runningMode: 'VIDEO' as const,
    numFaces: 1,
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: true,
  };
}

export async function loadVendoredLandmarker(): Promise<LandmarkerLike> {
  const base = new URL(VENDOR_DIR, document.baseURI);
  const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
  const fileset = await FilesetResolver.forVisionTasks(new URL('wasm', base).href);
  try {
    return await FaceLandmarker.createFromOptions(fileset, landmarkerOptions(base, 'GPU'));
  } catch {
    return FaceLandmarker.createFromOptions(fileset, landmarkerOptions(base, 'CPU'));
  }
}
