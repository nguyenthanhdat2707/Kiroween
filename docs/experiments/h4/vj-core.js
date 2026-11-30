// Spike VJ — shared browser core: streaming MFCC (identical maths to offline.py) + diagonal-Gaussian classifier.
// 16 kHz, 25 ms frame (400), 10 ms hop (160), FFT 512, 26 mel, 13 cepstra, c0 dropped for classification.
const VJ = (() => {
  const SR = 16000, FL = 400, HOP = 160, NFFT = 512, NMEL = 26, NCEP = 13;
  const hz2mel = h => 2595 * Math.log10(1 + h / 700), mel2hz = m => 700 * (10 ** (m / 2595) - 1);
  // mel filterbank (same as python mel_fb)
  const FB = []; {
    const m0 = hz2mel(0), m1 = hz2mel(SR / 2), bins = [];
    for (let i = 0; i < NMEL + 2; i++) bins.push(Math.floor((NFFT + 1) * mel2hz(m0 + (m1 - m0) * i / (NMEL + 1)) / SR));
    for (let i = 1; i <= NMEL; i++) {
      const f = new Float64Array(NFFT / 2 + 1), l = bins[i - 1], c = bins[i], r = bins[i + 1];
      for (let k = l; k < c; k++) f[k] = (k - l) / Math.max(c - l, 1);
      for (let k = c; k < r; k++) f[k] = (r - k) / Math.max(r - c, 1);
      FB.push(f);
    }
  }
  const DCT = []; for (let n = 0; n < NCEP; n++) { const row = new Float64Array(NMEL); for (let k = 0; k < NMEL; k++) row[k] = Math.cos(Math.PI * n * (2 * k + 1) / (2 * NMEL)); DCT.push(row); }
  const WIN = new Float64Array(FL); for (let i = 0; i < FL; i++) WIN[i] = 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (FL - 1));
  // radix-2 FFT
  const re = new Float64Array(NFFT), im = new Float64Array(NFFT), rev = new Uint16Array(NFFT);
  for (let i = 0; i < NFFT; i++) { let r = 0; for (let b = 0, x = i; b < 9; b++, x >>= 1) r = (r << 1) | (x & 1); rev[i] = r; }
  function fftPow(frame, out) {
    re.fill(0); im.fill(0);
    for (let i = 0; i < FL; i++) re[rev[i]] = frame[i];
    for (let size = 2; size <= NFFT; size <<= 1) {
      const half = size >> 1, ang = -2 * Math.PI / size;
      for (let s = 0; s < NFFT; s += size) for (let j = 0; j < half; j++) {
        const wr = Math.cos(ang * j), wi = Math.sin(ang * j), a = s + j, b = a + half;
        const tr = re[b] * wr - im[b] * wi, ti = re[b] * wi + im[b] * wr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
      }
    }
    for (let k = 0; k <= NFFT / 2; k++) out[k] = re[k] * re[k] + im[k] * im[k];
  }
  const P = new Float64Array(NFFT / 2 + 1), E = new Float64Array(NMEL), W = new Float64Array(FL);
  // frame: Float32Array(400) of PRE-EMPHASISED samples. returns Float64Array(13) cepstra (c0..c12)
  function mfcc(frame) {
    for (let i = 0; i < FL; i++) W[i] = frame[i] * WIN[i];
    fftPow(W, P);
    for (let m = 0; m < NMEL; m++) { let s = 0; const f = FB[m]; for (let k = 0; k <= NFFT / 2; k++) s += f[k] * P[k]; E[m] = Math.log(s + 1e-10); }
    const c = new Float64Array(NCEP); for (let n = 0; n < NCEP; n++) { let s = 0; for (let k = 0; k < NMEL; k++) s += DCT[n][k] * E[k]; c[n] = s; }
    return c;
  }
  // streaming framer: push raw samples, get callbacks per hop with pre-emphasised 400-sample frame
  function Framer(onFrame) {
    const buf = new Float32Array(FL + 4096); let fill = 0, prev = 0;
    return { push(x, meta) {
      for (let i = 0; i < x.length; i++) {
        const y = x[i] - 0.97 * prev; prev = x[i];
        buf[fill++] = y;
        if (fill === FL) { onFrame(buf.subarray(0, FL), meta, i); buf.copyWithin(0, HOP, FL); fill = FL - HOP; }
      }
    } };
  }
  // offline whole-signal features (for calibration from a decoded file): returns [{t_ms, c}]
  function featuresOf(x) {
    const out = []; const fr = Framer((b) => out.push({ t_ms: (out.length * HOP + FL / 2) / SR * 1000, c: mfcc(b) }));
    fr.push(x); return out;
  }
  function fitGauss(samples /* [{c, y}] */, nClass) {
    const D = NCEP - 1, mu = [], cnt = [], vars = new Float64Array(D);
    for (let k = 0; k < nClass; k++) { mu.push(new Float64Array(D)); cnt.push(0); }
    for (const s of samples) { cnt[s.y]++; for (let d = 0; d < D; d++) mu[s.y][d] += s.c[d + 1]; }
    for (let k = 0; k < nClass; k++) for (let d = 0; d < D; d++) mu[k][d] /= Math.max(cnt[k], 1);
    const vk = []; for (let k = 0; k < nClass; k++) vk.push(new Float64Array(D));
    for (const s of samples) for (let d = 0; d < D; d++) vk[s.y][d] += (s.c[d + 1] - mu[s.y][d]) ** 2;
    for (let d = 0; d < D; d++) { let v = 0; for (let k = 0; k < nClass; k++) v += vk[k][d] / Math.max(cnt[k], 1); vars[d] = v / nClass + 1e-3; }
    return { mu: mu.map(a => Array.from(a)), vars: Array.from(vars), cnt };
  }
  function classify(model, c) {
    let best = -1, bd = Infinity, second = Infinity;
    for (let k = 0; k < model.mu.length; k++) {
      let d = 0; for (let j = 0; j < model.vars.length; j++) d += (c[j + 1] - model.mu[k][j]) ** 2 / model.vars[j];
      if (d < bd) { second = bd; bd = d; best = k; } else if (d < second) second = d;
    }
    return { cls: best, margin: second - bd };
  }
  const WORKLET = `class Tap extends AudioWorkletProcessor{process(i){const c=i[0]&&i[0][0];if(c)this.port.postMessage({x:c.slice(0),t:currentTime});return true}}registerProcessor('tap',Tap);`;
  async function openMic(ctx, onFrame, deviceConstraints) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: Object.assign({ echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }, deviceConstraints || {}) });
    await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' })));
    const src = ctx.createMediaStreamSource(stream), node = new AudioWorkletNode(ctx, 'tap');
    const framer = Framer(onFrame);
    node.port.onmessage = (e) => framer.push(e.data.x, { tAudio: e.data.t, tRecv: ctx.currentTime, tPerf: performance.now() });
    const mute = ctx.createGain(); mute.gain.value = 0;
    src.connect(node); node.connect(mute); mute.connect(ctx.destination); // muted path keeps the graph pulled; no audible playback
    const s = stream.getAudioTracks()[0].getSettings();
    return { stream, settings: s };
  }
  return { SR, FL, HOP, mfcc, Framer, featuresOf, fitGauss, classify, openMic };
})();
if (typeof module !== 'undefined') module.exports = VJ;
