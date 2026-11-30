// Task 2.2 (test-owned). Fixture_Recorder: records one owner take and writes WAV + Label_Track JSON as local downloads.
// Requirements: R5.1 (fixtures with label tracks), R5.7 (take sets and takeIds), R3.5 (fixture capture path).
// Privacy: no fetch/XHR/WebSocket/beacon in this file. Audio stays in memory until the owner saves the downloads.
//
// Label timing: cue windows are measured on the AUDIO clock (samples received / 16000), not wall time. A window
// [startMs, endMs) therefore contains the sound the owner makes in response to the cue, up to capture latency
// (a few render quanta) plus reaction time. Windows are cue-level labels, not burst-exact labels.
const SR = 16000;
const LEAD_SILENCE_MS = 2000;
const READY_MS = 1000;
const SAY_MS = 1500;
const SPEECH_SAY_MS = 4000;
const REST_MS = 800;
const COMMANDS = ['PLACE', 'MENU', 'CANCEL'];
const WORKLET_SOURCE =
  "class Tap extends AudioWorkletProcessor{process(i){const c=i[0]&&i[0][0];if(c)this.port.postMessage(c.slice(0));return true}}registerProcessor('tap',Tap);";

const $ = (id) => document.getElementById(id);

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(items, rand) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildPlan(labels, repeats, order, speech, rand) {
  const cues = [];
  for (let c = 0; c < 3; c++) for (let r = 0; r < repeats; r++) cues.push({ label: COMMANDS[c], prompt: labels[c], say: SAY_MS });
  const ordered = order === 'shuffled' ? shuffled(cues, rand) : cues;
  for (let s = 0; s < speech; s++) ordered.push({ label: 'speech-negative', prompt: 'say any sentence', say: SPEECH_SAY_MS });
  return ordered;
}

function wavBlob(blocks, total) {
  const buf = new ArrayBuffer(44 + total * 2);
  const v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + total * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, total * 2, true);
  let o = 44;
  for (const b of blocks) for (let i = 0; i < b.length; i++, o += 2) v.setInt16(o, Math.max(-32768, Math.min(32767, Math.round(b[i] * 32767))), true);
  return new Blob([buf], { type: 'audio/wav' });
}

function addDownload(parent, blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.textContent = `Save ${name}`;
  a.style.display = 'block';
  parent.appendChild(a);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function record(opts) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
  });
  const ctx = new AudioContext({ sampleRate: SR });
  if (ctx.sampleRate !== SR) throw new Error(`AudioContext runs at ${ctx.sampleRate} Hz, expected ${SR}`);
  await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET_SOURCE], { type: 'application/javascript' })));
  const src = ctx.createMediaStreamSource(stream);
  const node = new AudioWorkletNode(ctx, 'tap');
  const blocks = [];
  let samples = 0;
  node.port.onmessage = (e) => { blocks.push(e.data); samples += e.data.length; };
  const mute = ctx.createGain();
  mute.gain.value = 0; // keeps the graph pulled, no playback
  src.connect(node); node.connect(mute); mute.connect(ctx.destination);
  $('live').dataset.on = 'true';
  $('live').textContent = 'LIVE';
  const nowMs = () => (samples / SR) * 1000;

  const segments = [];
  const cueEl = $('cue');
  cueEl.textContent = 'Stay silent...';
  while (nowMs() < LEAD_SILENCE_MS) await sleep(20);
  segments.push({ startMs: 0, endMs: LEAD_SILENCE_MS, label: 'silence' });
  for (let i = 0; i < opts.plan.length; i++) {
    const cue = opts.plan[i];
    cueEl.textContent = `(${i + 1}/${opts.plan.length}) get ready: ${cue.prompt}`;
    await sleep(READY_MS);
    const startMs = Math.max(nowMs(), segments[segments.length - 1].endMs);
    cueEl.textContent = `(${i + 1}/${opts.plan.length}) NOW: ${cue.prompt}`;
    await sleep(cue.say);
    const endMs = Math.max(nowMs(), startMs + 1);
    segments.push({ startMs: Math.round(startMs), endMs: Math.round(endMs), label: cue.label });
    cueEl.textContent = 'rest';
    await sleep(REST_MS);
  }
  node.port.onmessage = null;
  for (const t of stream.getTracks()) t.stop();
  await ctx.close();
  $('live').dataset.on = 'false';
  $('live').textContent = 'off';
  cueEl.textContent = 'Done.';
  return { blocks, samples, segments };
}

$('form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const labels = $('labels').value.split(',').map((s) => s.trim());
  if (labels.length !== 3 || labels.some((s) => s === '')) { $('result').textContent = 'Enter exactly three sounds.'; return; }
  const takeSet = $('takeSet').value;
  const takeId = $('takeId').value.trim();
  const plan = buildPlan(labels, Number($('repeats').value), $('order').value, Number($('speech').value), mulberry32(Number($('seed').value)));
  $('start').disabled = true;
  $('result').textContent = '';
  try {
    const { blocks, samples, segments } = await record({ plan });
    const base = `${takeSet}-${takeId}`;
    const track = { meta: { fixtureId: base, source: 'owner', takeSet, takeId }, segments };
    addDownload($('result'), wavBlob(blocks, samples), `${base}.wav`);
    addDownload($('result'), new Blob([`${JSON.stringify(track, null, 2)}\n`], { type: 'application/json' }), `${base}.labels.json`);
  } catch (err) {
    $('result').textContent = `Recording failed: ${err instanceof Error ? err.message : String(err)}`;
    $('live').dataset.on = 'false';
    $('live').textContent = 'off';
  } finally {
    $('start').disabled = false;
  }
});
