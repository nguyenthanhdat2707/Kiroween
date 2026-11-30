// Task 13.1 — live "what is heard" model and voice-load HUD (public surface of hud/).
export { computeHud } from './compute.ts';
export type { HudReport, HudSample } from './compute.ts';
export { REJECTION_TEXT, heardStep, hopFromReading, initialHeardState, rejectionText } from './heard.ts';
export type {
  HeardDecision, HeardDiag, HeardHop, HeardInput, HeardResult, HeardState, SignalTier, TickerRow,
} from './heard.ts';
