// Owner-approved camera overlay: clean webcam and observational eye feedback, never commands.
import { DEFAULT_EYE_PARAMS, type Eyes, type HeadSample } from '@vj/vision';

export interface DemoPreview {
  paint(source: HTMLVideoElement, sample: HeadSample, eyes: Eyes | undefined): void;
  clear(): void;
  dispose(): void;
}

export function createDemoPreview(doc: Document): DemoPreview | null {
  const win = doc.defaultView;
  if (!win) return null;
  const panel = doc.createElement('aside');
  panel.setAttribute('aria-label', 'Live camera with eye tracking');
  panel.style.cssText = 'position:fixed;right:12px;bottom:112px;width:clamp(120px,14vw,176px);z-index:19;pointer-events:none;overflow:hidden;border:1px solid #d9dce5;border-radius:12px;background:#fff;box-shadow:0 4px 16px #0002;color:#303746;font:11px/1.4 system-ui';
  const canvas = doc.createElement('canvas');
  canvas.width = 352; canvas.height = 264;
  canvas.style.cssText = 'display:block;width:100%;aspect-ratio:4/3;background:#eef0f4';
  const label = doc.createElement('div');
  label.style.cssText = 'padding:6px 8px 2px;font-weight:600;min-height:24px';
  const row = doc.createElement('div');
  row.style.cssText = 'display:flex;gap:5px;padding:4px 7px 8px';
  const eyeBadge = (name: string) => {
    const el = doc.createElement('span');
    el.style.cssText = 'display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px;flex:1;min-width:0;padding:4px 2px;border-radius:7px;background:#f1f3f7';
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 16'); svg.setAttribute('width', '19'); svg.setAttribute('height', '14');
    svg.setAttribute('aria-hidden', 'true');
    const lid = doc.createElementNS(svg.namespaceURI, 'path');
    lid.setAttribute('fill', 'none'); lid.setAttribute('stroke', 'currentColor'); lid.setAttribute('stroke-width', '1.7');
    const pupil = doc.createElementNS(svg.namespaceURI, 'circle');
    pupil.setAttribute('cx', '12'); pupil.setAttribute('cy', '8'); pupil.setAttribute('r', '2.4'); pupil.setAttribute('fill', 'currentColor');
    svg.append(lid, pupil);
    const text = doc.createElement('span');
    el.append(svg, text); row.append(el);
    return (closed: boolean | null): void => {
      text.textContent = `${name}: ${closed === null ? '—' : closed ? 'closed' : 'open'}`;
      lid.setAttribute('d', closed ? 'M3 6 Q12 15 21 6' : 'M2 8 Q12 -3 22 8 Q12 19 2 8Z');
      pupil.setAttribute('visibility', closed === false ? 'visible' : 'hidden');
      svg.style.opacity = closed === null ? '0.35' : '1';
      el.style.color = closed ? '#9b5a15' : '#4b5565';
      el.style.background = closed ? '#fff0db' : '#f1f3f7';
    };
  };
  const leftBadge = eyeBadge('L'); const rightBadge = eyeBadge('R');
  row.title = 'Your left / right eye · status only, does not confirm commands';
  panel.append(canvas, label, row);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  doc.body.append(panel);
  let lastFrame = 0;
  let disposed = false;
  let left = false; let right = false;
  let closure: { side: 'left' | 'right' | 'both'; start: number } | null = null;
  let recent = ''; let recentUntil = 0;
  const resetEyes = (): void => {
    left = false; right = false; closure = null; recent = ''; recentUntil = 0;
    leftBadge(null); rightBadge(null);
  };
  const clear = (): void => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    label.textContent = 'Waiting for camera'; resetEyes();
  };
  clear();
  const timer = win.setInterval(() => {
    if (win.performance.now() - lastFrame > 1000) clear();
  }, 500);
  return {
    paint(source, sample, eyes) {
      if (disposed) return;
      const now = win.performance.now(); lastFrame = now;
      // Preserve the camera's aspect ratio, with the same mirrored view as a selfie.
      if (source.videoWidth && source.videoHeight) {
        const height = Math.round(canvas.width * source.videoHeight / source.videoWidth);
        if (canvas.height !== height) {
          canvas.height = height;
          canvas.style.aspectRatio = `${source.videoWidth}/${source.videoHeight}`;
        }
      }
      ctx.save();
      try {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.translate(canvas.width, 0); ctx.scale(-1, 1);
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      } finally { ctx.restore(); }
      if (!sample.faceFound || !eyes || !Number.isFinite(eyes.left) || !Number.isFinite(eyes.right)) {
        resetEyes(); label.textContent = sample.faceFound ? 'Eyes not read yet' : 'No face yet'; return;
      }
      const closed = (score: number, before: boolean): boolean => score > DEFAULT_EYE_PARAMS.closedAbove
        || (before && score >= DEFAULT_EYE_PARAMS.openBelow);
      left = closed(eyes.left, left); right = closed(eyes.right, right);
      const side = left && right ? 'both' : left ? 'left' : right ? 'right' : null;
      if (side) {
        if (!closure) closure = { side, start: now };
        else if (side === 'both' || (closure.side !== side && closure.side !== 'both')) closure.side = 'both';
        recent = '';
      } else if (closure) {
        const brief = now - closure.start < DEFAULT_EYE_PARAMS.longCloseMinMs;
        recent = brief ? closure.side === 'both' ? 'Just blinked' : `Just winked ${closure.side === 'left' ? 'left' : 'right'} eye` : 'Eyes open again';
        recentUntil = now + 1100; closure = null;
      }
      leftBadge(left); rightBadge(right);
      label.textContent = side === 'both' ? 'Both eyes closed'
        : side ? `${side === 'left' ? 'Left' : 'Right'} eye closed`
        : recent && now < recentUntil ? recent : 'Both eyes open';
    },
    clear,
    dispose() { disposed = true; win.clearInterval(timer); panel.remove(); },
  };
}
