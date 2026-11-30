// Task 6.4 — stall rule (design Property 8; R3.8): stalled iff now − last > timeout, never before the first block.
export function isStalled(lastBlockMs: number | null, nowMs: number, timeoutMs: number): boolean {
  return lastBlockMs !== null && nowMs - lastBlockMs > timeoutMs;
}
