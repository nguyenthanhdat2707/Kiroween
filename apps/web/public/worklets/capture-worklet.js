// Task 6.4 — capture-only AudioWorklet processor (ARCHITECTURE-v2 §2; R3.1). Served from 'self' (CSP forbids blob:).
// Plain JS because it runs in AudioWorkletGlobalScope; it posts batches of `processorOptions.batch` samples
// (WORKLET_BATCH_SAMPLES, passed in by mic.ts) with the worklet index of the first sample. No output, no DSP.
class VjCapture extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const batch = options && options.processorOptions && options.processorOptions.batch;
    this.batch = batch;
    this.buf = new Float32Array(batch);
    this.n = 0;
    this.first = 0;
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    let i = 0;
    while (i < ch.length) {
      if (this.n === 0) this.first = currentFrame + i;
      const k = Math.min(this.batch - this.n, ch.length - i);
      this.buf.set(ch.subarray(i, i + k), this.n);
      this.n += k;
      i += k;
      if (this.n === this.batch) {
        const pcm = this.buf;
        this.port.postMessage({ firstSample: this.first, pcm }, [pcm.buffer]);
        this.buf = new Float32Array(this.batch);
        this.n = 0;
      }
    }
    return true;
  }
}
registerProcessor('vj-capture', VjCapture);
