// Same processor as the WORKLET string in vj-core.js, but served from 'self'.
// Reason: the required CSP (script-src 'self' 'wasm-unsafe-eval', no blob:) is expected to block the blob: module that VJ.openMic loads.
class Tap extends AudioWorkletProcessor {
  process(inputs) {
    const c = inputs[0] && inputs[0][0];
    if (c) this.port.postMessage({ x: c.slice(0), t: currentTime });
    return true;
  }
}
registerProcessor('tap', Tap);
