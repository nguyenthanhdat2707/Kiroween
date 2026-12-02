// Task 6.7 — Calibrate & Check and Voice Studio views (R1.4–R1.7, R1.14, R1.15, R7.1–R7.3, R12.3, R12.6, R12.8).
// Look: the H4 v3b light theme (docs/experiments/h4/style.css tokens) in an Excalidraw-like layout — dot-grid paper,
// floating panels with one soft shadow, a top toolbar. Every head-pointer target is drawn exactly at its
// `layoutTargets` rectangle, so hit testing and what the user sees agree; the page never scrolls (1366 × 768).
// Styles go in through a constructed stylesheet (CSSOM), so the CSP needs no inline-style allowance for them.
// Import rule (ARCHITECTURE-v2 §3): ui/ reads only model/ and public package APIs; the shell (app.ts) hands it
// the control faces, the calibration progress and the canvas painters.
import { GUIDES } from '../model/guideConstants.ts';
import type { Point, TargetId } from '@vj/contracts';
import { CONSTANTS } from '@vj/dsp';
import type { AppMode, DrawTool, DrawOperation, Rect, UiAction } from '../model/index.ts';
import type { VoiceLanguage } from '../model/voiceIntent.ts';
import { SPEAKER_GATE_MIN_COMMANDS } from '../model/voiceTeach.ts';
import { DOCK_CSS, mountStatusDock } from './statusDock.ts';
import { LISTEN_CSS, mountListenCard, type ListenView } from './listen.ts';
import { TEACH_CSS, mountTeachPanel, type TeachPanelCallbacks, type TeachPanelView } from './teachPanel.ts';
import { WORDS_CSS, mountWordsCard, type WordsCardView } from './wordsCard.ts';
import { paintOverlay } from './overlay.ts';
import { isUserGesture } from './start.ts';
import { EXTRA_ORDER, extraAction, extraFaces, keyAction, placeExtras, type ExtraId } from './toolbar.ts';

const { TEACH_BURSTS } = CONSTANTS.calibration;

export type IconName = 'play' | 'line' | 'undo' | 'image' | 'pause' | 'target' | 'stop' | 'lock' | 'menu' | 'redo' | 'history'
  | 'move' | 'circle' | 'rect' | 'free' | 'unlock' | 'help' | 'shapes' | 'curve' | 'fill' | 'eraseShape' | 'erasePen';

/** What a head-pointer target shows; the shell derives it from the mode (Start/Resume, Undo count, ...). */
export type ControlFace = Readonly<{
  label: string; hint: string; icon: IconName; cls?: 'pri' | 'stop'; pressed?: boolean; disabled?: boolean;
  /** Bottom-row colour cell: a swatch of this colour replaces the icon (debate v5). */
  swatch?: string;
  /** Bottom-row width cell: a stroke sample of this width (CSS px) replaces the icon. */
  stroke?: number;
  thumbnail?: DrawTool;
}>;

/** Structural view of the calibration controller's progress. */
export interface CalibrationView {
  readonly step: 'silence' | 'countdown' | 'capture' | 'rest' | 'done' | 'failed';
  readonly classIndex: 0 | 1 | 2 | null;
  readonly attempt: 1 | 2;
  readonly accepted: number;
  readonly target: number;
  readonly remainingMs: number;
  readonly elapsedMs: number;
  readonly message: string;
  readonly noisyWarning: boolean;
}

/** Canvas painters supplied by the shell (draw/render is not a ui/ import). */
export interface Painters {
  thumbnail?(g: CanvasRenderingContext2D, tool: DrawTool, width: number, height: number, dpr: number): void;
  ink(g: CanvasRenderingContext2D, width: number, height: number, dpr: number): void;
  /** Dashed preview toward `cursorLocal` (canvas-local); nothing when no point A is placed. */
  preview(g: CanvasRenderingContext2D, cursorLocal: Point, width: number, height: number, dpr: number): void;
}

export interface ScreenView {
  readonly mode: AppMode;
  readonly cursor: Point | null;
  readonly hovered: TargetId | null;
  readonly micLive: boolean;
  readonly cameraLive: boolean;
  readonly face: 'waiting' | 'ok' | 'locked' | 'rest' | 'off';
  /** Progress of a running (or just finished) calibration; null when none ran this session. */
  readonly calibration: CalibrationView | null;
  readonly calibrationRunning: boolean;
  /** Latest message for the user (device error, profile discarded, save failed, PNG saved). */
  readonly notice: Readonly<{ text: string; tone: 'info' | 'warn' | 'bad' | 'ok' }> | null;
  /** Labels of the three taught sounds, for the stepper. */
  readonly labels: readonly [string, string, string];
  /** Face of each control target by id; a target without a face is not drawn. */
  readonly controls: ReadonlyMap<TargetId, ControlFace>;
  readonly operationBounds?: (op: DrawOperation) => Rect;
  // ---- Day-2 feedback (task 10.4); all optional so a shell that does not supply them still renders ----
  /** Live "what is heard" state (hud/ heardStep); null or absent hides the listen card. */
  readonly heard?: ListenView | null;
  /** Voice-load HUD (hud/ computeHud). */
  readonly hud?: Readonly<{ secondsOpenPerMin: number; commandsPerMin: number; warn: boolean }> | null;
  readonly redoCount?: number;
  /** Words mode active: hints name spoken words instead of calibrated sounds. */
  readonly words?: boolean;
  /** Interaction v3 overlay feedback (see OverlayView). */
  readonly centre?: Readonly<{ target: Point; progress: number; label?: string }> | null;
  readonly latch?: Point | null;
  readonly listening?: string | null;
  readonly cursorTag?: Readonly<{ text: string; tone: 'warn' | 'error' | 'closed' }> | null;
  /** Words-mode guide card; null hides it. */
  readonly wordsCard?: WordsCardView | null;
  readonly chainRemainingMs?: number | null;
  /** Head direction relative to the anchor pose, each axis in [-1, 1]; drawn while Held or Reanchor. */
  readonly headDirection?: Readonly<{ x: number; y: number }> | null;
  readonly neckWarn?: boolean;
  readonly reanchorProgress?: number | null;
  readonly jawProgress?: number | null;
  /** Dwell selection in progress (debate v5): where and how far, in [0, 1]. */
  readonly dwell?: Readonly<{ point: Point; progress: number }> | null;
  /** One-eye hold bar beside the cursor (see OverlayView.hold). */
  readonly hold?: Readonly<{ side: 'left' | 'right'; progress: number; done: boolean; action?: 'click' | 'back' | 'lock' | 'unlock' }> | null;
  /** Shape under cursor while Tẩy hình is armed; highlighted on overlay. */
  readonly eraseHover?: Readonly<{ index: number; op: DrawOperation }> | null;
  /** Horizontal head-to-cursor invert flag (shown on Đảo chiều in status band). */
  readonly invertX?: boolean;
  readonly shapeAssist?: boolean;
  readonly suggestions?: boolean;
  readonly dotGrid?: boolean;
  readonly symmetry?: boolean;
  /** Fine-drawing sensitivity label shown in Cài đặt ▾ (Thấp / Vừa / Như thường). */
  readonly drawSensitivityLabel?: string;
  /** Manual left/right eye swap (owner 2026-12-01): shown pressed on “Đổi mắt T/P”. */
  readonly eyeSwapFlip?: boolean;
  /** Spoken command language ('vi' | 'en'). */
  readonly language?: VoiceLanguage;
  /** Only-my-voice speaker gate switch state and availability. */
  readonly speakerOnly?: boolean;
  readonly hasSpeakerProfile?: boolean;
  readonly taughtCount?: number;
  readonly teach?: TeachPanelView | null;
  /** On-screen guide line at the top of the canvas (owner 2026-12-01): what to do next; null hides it. */
  readonly guide?: Readonly<{ text: string; sub?: string; tone?: 'info' | 'warn' }> | null;
  readonly projectStatus?: string;
  readonly projectBusy?: boolean;
  readonly projectUnreadable?: boolean;
}

export interface ScreenCallbacks {
  onSaveProject?(): void;
  onOpenProject?(file: File): void;
  onRestoreProject?(): void;
  onDiscardProject?(): void;
  /** `gesture` is true only for a trusted pointer/keyboard activation (R12.2: devices start only on one). */
  onControl(id: TargetId, gesture: boolean): void;
  onQuickCalibrate(gesture: boolean): void;
  /** Interaction v3: enter Voice Studio in Words mode without the vowel calibration. */
  onWordsOnly?(): void;
  onDeleteProfile(): void;
  /** Flip horizontal head-to-cursor direction from the status band. */
  onToggleInvertX?(): void;
  onToggleShapeAssist?(): void;
  onToggleSuggestions?(): void;
  onToggleDotGrid?(): void;
  onToggleSymmetry?(): void;
  onCycleDrawSensitivity?(): void;
  onResetGuide?(): void;
  /** Swap which eye is left and which is right (escape hatch when a camera reports them mirrored). */
  onToggleEyeSwap?(): void;
  /** The settings window opened or closed (by click, voice, double blink or Escape). */
  onSettingsToggle?(open: boolean): void;
  onLanguage?(lang: VoiceLanguage): void;
  onOpenTeach?(): void;
  onToggleSpeakerOnly?(): void;
  teach?: TeachPanelCallbacks;
  /** The user typed a sound or word for a Command (R1.1); index 0 PLACE, 1 CLUTCH, 2 CANCEL. */
  onLabel(index: 0 | 1 | 2, label: string): void;
  readonly paint: Painters;
  /**
   * Native actions of the Day-2 toolbar, history strip and HUD (clutch, menu, redo, history, back-to-mark,
   * input mode). When absent those buttons are shown disabled.
   */
  onAction?(action: UiAction): void;
}

export type SettingsItem =
  | 'guide-reset' | 'teach' | 'speaker' | 'invert' | 'assist' | 'suggest' | 'grid' | 'sensitivity' | 'eyeswap'
  | 'recal' | 'delete' | 'save';

export interface ScreensHandle {
  render(v: ScreenView): void;
  /** Stage size the layout must use (the viewport). */
  stage(): Readonly<{ width: number; height: number }>;
  /** Settings window controls for the shell (voice, double blink, head tilt). */
  readonly settings: Readonly<{
    isOpen(): boolean;
    open(): void;
    close(): void;
    /** Presses the named item; false when the item is unavailable. */
    activate(item: SettingsItem): boolean;
    /** Scrolls the list by `px` (positive = down); returns whether it moved. */
    scrollBy(px: number): boolean;
  }>;
  destroy(): void;
}

export const NOT_MEDICAL_NOTICE = 'Not a medical device. Ghostbrush makes no clinical or efficacy claim.';
export const NOT_CALIBRATED_BANNER = 'Calibration is not done. Voice and mouth commands are off until you calibrate.';

// ---- styles (light default; tokens copied from H4 v3b) ------------------------------------------------

const CSS = `
:root{color-scheme:light;--vj-bg:#FFFFFF;--vj-stage:#F3F3F7;--vj-surface:#FAFAFC;--vj-surface-raised:#EFEFF4;
--vj-border:#6C6C78;--vj-edge:#D4D4DE;--hair:#D4D4DE;--vj-dot:#D4D4DF;--vj-hover:#E6E6EE;
--vj-text:#18181C;--vj-text-muted:#52525E;
--vj-accent:#C2410C;--vj-accent-ink:#9A3412;--vj-accent-soft:#FFF3EB;--vj-on-accent:#FFFFFF;
--vj-focus:#2563EB;--vj-focus-soft:#EFF6FF;
--vj-state-open:#15803D;--vj-state-open-soft:#F0FDF4;
--vj-state-closed:#5E5E6B;
--vj-state-warn:#8A5700;--vj-state-warn-soft:#FEF9EC;
--vj-state-error:#B91C1C;--vj-state-error-soft:#FEF2F2;
--vj-font-sans:system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Liberation Sans",Arial,sans-serif;
--vj-shadow:0 0 0 1px var(--vj-edge),0 2px 4px rgb(24 24 28/.05),0 8px 22px rgb(24 24 28/.09);
--vj-shadow-sm:0 0 0 1px var(--vj-edge),0 1px 2px rgb(24 24 28/.05);
--r:12px;--r-sm:8px;--r-xs:6px}
@media (prefers-contrast:more){:root{--vj-border:#40404B;--vj-text-muted:#18181C;--hair:#6C6C78;--vj-edge:#6C6C78}}
*,*::before,*::after{box-sizing:border-box}
html,body{height:100%;margin:0;overflow:hidden}
body{color:var(--vj-text);background:radial-gradient(circle,var(--vj-dot) 1px,transparent 1.5px) 0 0/24px 24px,var(--vj-stage);
font:14px/1.4 var(--vj-font-sans);-webkit-font-smoothing:antialiased}
[hidden]{display:none!important}
:focus-visible{outline:3px solid var(--vj-focus);outline-offset:2px}
#app{position:fixed;inset:0;overflow:hidden}
.gb-startcta{position:absolute;z-index:30;left:50%;top:50%;transform:translate(-50%,-50%);font-size:19px;padding:15px 28px;border-radius:12px;
box-shadow:0 8px 24px rgb(194 65 12/.28)}
.gb-startcta[hidden]{display:none}
.gb-fl{position:absolute;z-index:20;background:var(--vj-surface);border-radius:var(--r);box-shadow:var(--vj-shadow)}
.gb-ico{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.85;stroke-linecap:round;stroke-linejoin:round}
button{font:inherit;color:var(--vj-text);background:var(--vj-surface-raised);border:1px solid var(--vj-border);border-radius:var(--r-sm);
min-height:32px;padding:4px 12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;
transition:background-color 120ms ease,border-color 120ms ease,box-shadow 120ms ease}
button:hover:not(:disabled){background:var(--vj-hover)}
button:disabled{opacity:.42;cursor:default}
button.pri{background:var(--vj-accent);color:var(--vj-on-accent);border-color:var(--vj-accent);font-weight:700}
button.pri:hover:not(:disabled){background:#A93709;border-color:#A93709}
.gb-tgt{position:absolute;z-index:25;margin:0;padding:5px 4px;flex-direction:column;gap:2px;background:var(--vj-surface);
border:1px solid var(--vj-edge);box-shadow:0 1px 2px rgb(24 24 28/.05);border-radius:10px;
transition:background-color 120ms ease,border-color 120ms ease,box-shadow 120ms ease,transform 120ms ease,scale 90ms ease-out}
.gb-tgt:hover:not(:disabled):not(.pri):not([aria-pressed="true"]):not(.stop){background:var(--vj-bg);border-color:var(--vj-border)}
.gb-tgt[data-group-start="1"]:not(.hov)::before{content:"";position:absolute;left:-6px;top:14px;bottom:14px;width:1px;background:var(--vj-edge);pointer-events:none}
.gb-tgt .lbl{font-size:12px;font-weight:600;line-height:1.1;letter-spacing:-0.02em;text-align:center;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gb-tgt:not(.shape-cell) .gb-ico{width:19px;height:19px}
.gb-tgt .hint{font-size:10.5px;font-weight:400;letter-spacing:-0.03em;line-height:1.1;color:var(--vj-text-muted);max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gb-tgt[aria-pressed="true"]{background:var(--vj-accent-soft);color:var(--vj-accent-ink);border:2px solid var(--vj-accent);box-shadow:0 1px 4px rgb(194 65 12/.12)}
.gb-tgt[aria-pressed="true"] .lbl{font-weight:700}
.gb-tgt[aria-pressed="true"] .hint{color:var(--vj-accent-ink)}
.gb-tgt[aria-pressed="true"]::after{content:"";position:absolute;left:26%;right:26%;bottom:3px;height:3px;border-radius:999px;background:var(--vj-accent)}
.gb-tgt[data-id="control:clutch"][aria-pressed="true"],.gb-tgt[data-id="control:lock"][aria-pressed="true"]{background:var(--vj-focus-soft);color:var(--vj-text);border:1.5px solid var(--vj-focus);box-shadow:0 1px 3px rgb(37 99 235/.10)}
.gb-tgt[data-id="control:clutch"][aria-pressed="true"] .hint,.gb-tgt[data-id="control:lock"][aria-pressed="true"] .hint{color:var(--vj-text-muted)}
.gb-tgt[data-id="control:clutch"][aria-pressed="true"]::after,.gb-tgt[data-id="control:lock"][aria-pressed="true"]::after{background:var(--vj-focus)}
.gb-tgt.pri{background:var(--vj-accent);color:var(--vj-on-accent);border:1.5px solid var(--vj-accent);font-weight:700}
.gb-tgt.pri:hover:not(:disabled){background:#A93709;border-color:#A93709}
.gb-tgt.pri .hint{color:var(--vj-on-accent)}
.gb-tgt.stop{background:#FFF8F8;border:1.5px solid #E2A3A3;color:var(--vj-state-error)}
.gb-tgt.stop:hover:not(:disabled){background:var(--vj-state-error-soft);border-color:var(--vj-state-error)}
.gb-tgt.hov{outline:3px solid var(--vj-focus);outline-offset:2px;z-index:28;transform:translateY(-1px);
box-shadow:0 0 0 2px #FFFFFF,0 6px 16px rgb(37 99 235/.22)}
.gb-tgt.hov:not(.pri):not([aria-pressed="true"]):not(.stop):not(.cell){background:var(--vj-focus-soft);border-color:var(--vj-focus)}
.gb-tgt:disabled{opacity:.42;background:var(--vj-surface-raised);border-style:dashed;border-color:var(--vj-border);box-shadow:none}
.gb-tgt .sw{width:74%;height:24px;border-radius:7px;border:1px solid rgb(24 24 28/.26);box-shadow:inset 0 1px 0 rgb(255 255 255/.24)}
.gb-tgt .st-wrap{width:74%;height:24px;display:flex;align-items:center;justify-content:center;flex:none}
.gb-tgt .st{width:100%;border-radius:999px;background:currentColor}
.gb-tgt.cell[aria-pressed="true"]{background:var(--vj-bg);color:var(--vj-text);border:2.5px solid var(--vj-text);box-shadow:0 2px 8px rgb(24 24 28/.12)}
.gb-tgt.cell[aria-pressed="true"] .lbl{font-weight:700}
.gb-tgt.cell[aria-pressed="true"] .hint{color:var(--vj-text);font-weight:700}
.gb-tgt.cell[aria-pressed="true"]::after{content:"✓";position:absolute;top:3px;right:5px;left:auto;bottom:auto;width:auto;height:auto;background:none;
font-size:11px;font-weight:800;line-height:1;color:var(--vj-text)}
.gb-shapes-bg{position:absolute;inset:0;z-index:21;background:rgb(243 243 247/.94)}
.gb-tgt.shape-cell{background:var(--vj-bg);border:1px solid var(--vj-edge);border-radius:var(--r);padding:10px 8px;gap:4px;
box-shadow:0 2px 8px rgb(24 24 28/.07)}
.gb-tgt.shape-cell .thumb{width:96px;height:54px;flex:none}
.gb-tgt.shape-cell .lbl{font-size:14px;font-weight:600}
.gb-tgt.shape-cell .hint{font-size:11px}
#gb-guide{position:absolute;z-index:22;pointer-events:none;padding:10px 14px;display:flex;align-items:flex-start;gap:11px;
background:rgb(255 255 255/.96);border:1px solid var(--vj-edge);border-left:4px solid var(--vj-focus);border-radius:var(--r);
box-shadow:0 4px 16px rgb(24 24 28/.08);max-width:760px;
transition:opacity 180ms ease,transform 180ms ease,background-color 180ms ease,border-color 180ms ease}
@starting-style{#gb-guide{opacity:0;transform:translateY(-4px)}}
#gb-guide.warn{background:var(--vj-state-warn-soft);border-color:#E7C88B;border-left-color:var(--vj-state-warn)}
#gb-guide .g-ico{width:28px;height:28px;padding:5px;border-radius:var(--r-sm);flex:none;fill:none;stroke:var(--vj-focus);stroke-width:2;
stroke-linecap:round;stroke-linejoin:round;background:var(--vj-focus-soft);margin-top:1px}
#gb-guide.warn .g-ico{stroke:var(--vj-state-warn);background:rgb(138 87 0/.12)}
#gb-guide .g-body{display:grid;gap:2px;min-width:0;transition:opacity 160ms ease}
#gb-guide .g-body.swap{opacity:.52;transition:none}
#gb-guide .gt{font-size:17px;font-weight:600;line-height:1.35;letter-spacing:-0.01em;color:var(--vj-text)}
#gb-guide .gs{font-size:13px;color:var(--vj-text-muted);line-height:1.4}
#gb-ink[data-grid="off"]{background-image:none}
[data-theme="dark"] #gb-ink{--vj-grid-dot:${GUIDES.dotDark}}
#gb-ink{position:absolute;z-index:1;background-color:var(--vj-bg);border:0;outline:1px solid var(--vj-edge);background-origin:content-box;background-clip:content-box;background-image:radial-gradient(circle at center,var(--vj-grid-dot,${GUIDES.dotLight}) ${GUIDES.dotRadiusPx}px,transparent ${GUIDES.dotRadiusPx}px);background-size:${GUIDES.spacingPx}px ${GUIDES.spacingPx}px;background-position:${-GUIDES.spacingPx / 2}px ${-GUIDES.spacingPx / 2}px;border-radius:var(--r);box-shadow:0 2px 10px rgb(24 24 28/.06)}
#gb-ov{position:absolute;inset:0;z-index:90;pointer-events:none}
#gb-band{display:flex;align-items:center;gap:8px;padding:0 12px;overflow:visible;white-space:nowrap;z-index:26}
#gb-project-status{position:absolute;z-index:27;box-sizing:border-box;padding:8px 12px;
background:var(--vj-bg);border:1px solid var(--vj-edge);border-radius:var(--r-sm);
white-space:normal;overflow-wrap:anywhere;font-size:12.5px;line-height:1.4;pointer-events:none}
.gb-chips{display:flex;gap:6px;flex-wrap:nowrap;flex-shrink:0;align-items:center}
.gb-chip{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border-radius:999px;border:1px solid var(--hair);
background:var(--vj-bg);font-size:12.5px;font-weight:500;line-height:1;color:var(--vj-text)}
.gb-chip::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--vj-state-open);flex:none}
.gb-chip.live::before{background:var(--vj-state-error)}
.gb-chip.off::before{background:transparent;border:2px solid var(--vj-state-closed)}
.gb-chip.warn::before{background:var(--vj-state-warn);border-radius:2px}
.gb-chip.bad::before{background:var(--vj-state-error);border-radius:2px;transform:rotate(45deg)}
.gb-sep{width:1px;height:20px;background:var(--vj-edge);flex:none}
.gb-spacer{flex:1;min-width:6px}
.gb-notice-med{font-size:11.5px;color:var(--vj-text-muted);overflow:hidden;text-overflow:ellipsis;min-width:0;flex:0 2 28ch}
#gb-band button{height:28px;min-height:28px;padding:0 10px;font-size:12.5px;font-weight:500;border-radius:var(--r-xs);
background:var(--vj-bg);border:1px solid var(--vj-border);flex-shrink:0}
#gb-band button:hover:not(:disabled):not([aria-pressed="true"]){background:var(--vj-hover)}
#gb-band button.gb-band-toggle[aria-pressed="true"]{background:var(--vj-accent-soft);color:var(--vj-accent-ink);border:1.5px solid var(--vj-accent);font-weight:700}
#gb-band button.gb-band-toggle[aria-pressed="true"]::before{content:"✓ ";font-weight:800}
.gb-lang{display:inline-flex;border:1px solid var(--vj-border);border-radius:var(--r-xs);overflow:hidden;flex-shrink:0;background:var(--vj-bg)}
#gb-band .gb-lang button{border:0;border-radius:0;height:26px;min-height:26px;padding:0 9px;background:transparent}
#gb-band .gb-lang button+button{border-left:1px solid var(--vj-edge)}
#gb-band .gb-lang button[aria-pressed="true"]{background:var(--vj-accent);color:var(--vj-on-accent);font-weight:700}
.gb-msg{font-size:12.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;min-width:18ch;flex:1 1 30ch;
padding:2px 8px;border-radius:var(--r-xs)}
.gb-msg.ok{color:var(--vj-state-open);background:var(--vj-state-open-soft)}
.gb-msg.warn{color:var(--vj-state-warn);background:var(--vj-state-warn-soft)}
.gb-msg.bad{color:var(--vj-state-error);background:var(--vj-state-error-soft)}
.gb-msg.info{color:var(--vj-text-muted)}
.gb-settings{position:relative;flex:none}
#gb-settings-backdrop{position:fixed;inset:0;z-index:60;background:rgb(24 24 28/.45)}
#gb-settings-modal{position:fixed;z-index:61;left:50%;top:50%;transform:translate(-50%,-50%);width:min(620px,calc(100vw - 32px));
max-height:calc(100vh - 48px);display:flex;flex-direction:column;gap:10px;padding:16px;background:var(--vj-surface);
border:1px solid var(--vj-edge);border-radius:16px;box-shadow:var(--vj-shadow)}
#gb-settings-modal[hidden],#gb-settings-backdrop[hidden]{display:none}
#gb-settings-modal header{display:flex;align-items:center;justify-content:space-between;gap:12px}
#gb-settings-modal h2{margin:0;font-size:24px}
#gb-settings-modal .gb-settings-tip{margin:0;font-size:14px;color:var(--vj-text-muted)}
#gb-settings-list{flex:1;min-height:0;overflow:auto;display:grid;gap:8px;padding:2px;margin:0;list-style:none;scroll-behavior:auto}
#gb-settings-list button{width:100%;height:auto;min-height:56px;font-size:18px;justify-content:flex-start;white-space:normal;text-align:left}
#gb-settings-list button .gb-say-hint{margin-left:auto;font-size:13px;color:var(--vj-text-muted)}
#gb-card{left:50%;transform:translateX(-50%);width:min(620px,calc(100% - 24px));padding:20px 24px;display:grid;gap:12px;overflow:auto}
#gb-card h1{margin:0;font-size:22px;font-weight:700;letter-spacing:-0.01em;line-height:1.2}
.gb-banner{padding:10px 14px;border:1px solid #E7C88B;border-left:4px solid var(--vj-state-warn);background:var(--vj-bg);border-radius:var(--r-sm);
display:flex;align-items:center;gap:12px;justify-content:space-between}
.gb-banner b{color:var(--vj-state-warn)}
.gb-stepper{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:0;padding:0;list-style:none}
.gb-stepper li{padding:7px 8px;border-radius:var(--r-sm);background:var(--vj-bg);border:1px solid var(--hair);font-size:13px;text-align:center;color:var(--vj-text-muted)}
.gb-stepper li.act{border:2px solid var(--vj-accent);background:var(--vj-accent-soft);color:var(--vj-accent-ink);font-weight:700}
.gb-stepper li.done{background:var(--vj-state-open);color:#fff;border-color:var(--vj-state-open);font-weight:600}
.gb-say{font-size:25px;font-weight:700;line-height:1.25;min-height:2.4em}
.gb-dots{display:flex;gap:8px;align-items:center}
.gb-dots i{width:22px;height:22px;border-radius:50%;border:2px solid var(--vj-border);background:var(--vj-bg)}
.gb-dots i.on{background:var(--vj-state-open);border-color:var(--vj-state-open)}
.gb-dots span{font-variant-numeric:tabular-nums;font-weight:700;margin-left:6px}
.gb-time{font-variant-numeric:tabular-nums;color:var(--vj-text-muted);font-size:13px}
.gb-warn{color:var(--vj-state-warn);font-size:13px}
.gb-fail{color:var(--vj-state-error);font-weight:700}
.gb-muted{color:var(--vj-text-muted);font-size:13px}
.gb-sounds{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.gb-sounds label{display:grid;gap:4px;font-size:12px;font-weight:600;color:var(--vj-text-muted)}
.gb-sounds input{font:inherit;font-size:15px;padding:7px 9px;border:1px solid var(--vj-border);border-radius:var(--r-sm);background:var(--vj-bg);color:var(--vj-text);min-width:0}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important}}
`;

function installStyles(doc: Document): () => void {
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(CSS + LISTEN_CSS + DOCK_CSS + WORDS_CSS + TEACH_CSS);
    doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
    return () => { doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter((s) => s !== sheet); };
  } catch {
    const el = doc.createElement('style');
    el.textContent = CSS + LISTEN_CSS + DOCK_CSS + WORDS_CSS + TEACH_CSS;
    doc.head.append(el);
    return () => el.remove();
  }
}

// ---- icons (H4 sprite, one outline family) ----------------------------------------------------------

const ICONS: Readonly<Record<IconName, string>> = {
  shapes: '<path d="M4 10l5-7 5 7z"/><circle cx="17" cy="16" r="5"/><path d="M3 14h7v7H3z"/>',
  curve: '<path d="M3 19Q12-8 21 19"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  line: '<path d="M6.5 17.5l11-11"/><circle cx="5" cy="19" r="1.7"/><circle cx="19" cy="5" r="1.7"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4.5 17.5l5-5 3.5 3.5 2.5-2.5 4 4"/>',
  pause: '<path d="M9 5v14M15 5v14"/>',
  target: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.8"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  menu: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 000 11H13"/>',
  history: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
  move: '<path d="M5 3.5l13 7.5-5.5 1.5L10 18z"/>',
  circle: '<circle cx="12" cy="12" r="7.5"/>',
  rect: '<rect x="4" y="6" width="16" height="12" rx="1.5"/>',
  free: '<path d="M3.5 16c2.5-6 5-8 7-5s3.5 5 5.5 1.5S19 6 20.5 7"/>',
  unlock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 017.5-2"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-1 .7-1.5 1.2-1.5 2.5"/><circle cx="12" cy="17" r=".6"/>',
  fill: '<path d="M3 12l7.5-7.5 6.5 6.5-7.5 7.5z"/><path d="M7.5 7.5L6 3"/><path d="M4.5 11.5h11"/><path d="M19.5 14.5c1.2 1.5 1.7 2.5 1.7 3.3a1.7 1.7 0 01-3.4 0c0-.8.5-1.8 1.7-3.3z"/>',
  eraseShape: '<rect x="4" y="4" width="12" height="12" rx="1.5" stroke-dasharray="3 2"/><path d="M14 14l6 6M20 14l-6 6"/>',
  erasePen: '<path d="M7 20h13"/><path d="M4.5 14.5L13 6l5 5-8.5 8.5H6z"/><path d="M10 9l5 5"/>',
};

const SVG_NS = 'http://www.w3.org/2000/svg';

function icon(doc: Document, name: IconName): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'gb-ico');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = ICONS[name];
  return svg;
}

/**
 * Dock-style magnification (owner 2026-12-02): the control under the cursor grows to 1.3x and its neighbours grow a
 * little less, falling off with the distance from the control's centre. Visual only: hit areas come from the layout.
 */
export function dockScale(r: Rect, cursor: Point | null): number {
  if (cursor === null) return 1;
  const reach = 1.5 * Math.max(r.width, r.height);
  const d = Math.hypot(cursor.x - (r.x + r.width / 2), cursor.y - (r.y + r.height / 2));
  if (d >= reach) return 1;
  const k = Math.cos((d / reach) * Math.PI / 2);
  return 1 + 0.3 * k * k;
}
const applyDock = (b: HTMLElement, r: Rect, cursor: Point | null, disabled: boolean): void => {
  const s = disabled ? 1 : dockScale(r, cursor);
  if (s === 1) b.style.removeProperty('scale');
  else b.style.setProperty('scale', s.toFixed(3));
};

const place = (el: HTMLElement, r: Rect): void => {
  el.style.left = `${r.x}px`;
  el.style.top = `${r.y}px`;
  el.style.width = `${r.width}px`;
  el.style.height = `${r.height}px`;
};

function sizeCanvas(c: HTMLCanvasElement, w: number, h: number, dpr: number): boolean {
  const bw = Math.max(1, Math.round(w * dpr));
  const bh = Math.max(1, Math.round(h * dpr));
  if (c.width === bw && c.height === bh) return false;
  c.width = bw;
  c.height = bh;
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  return true;
}

// ---- mount -------------------------------------------------------------------------------------------

export function mountScreens(root: HTMLElement, cb: ScreenCallbacks): ScreensHandle {
  const doc = root.ownerDocument;
  const win = doc.defaultView;
  const uninstall = installStyles(doc);
  doc.documentElement.dataset.theme = 'light';
  root.replaceChildren();

  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<{ id: string; className: string; text: string }> = {}): HTMLElementTagNameMap[K] => {
    const e = doc.createElement(tag);
    if (props.id) e.id = props.id;
    if (props.className) e.className = props.className;
    if (props.text !== undefined) e.textContent = props.text;
    return e;
  };

  const ink = el('canvas', { id: 'gb-ink' });
  ink.setAttribute('aria-label', 'Drawing canvas');
  const ov = el('canvas', { id: 'gb-ov' });
  ov.setAttribute('aria-hidden', 'true');
  const targets = el('div', { id: 'gb-targets' });
  targets.setAttribute('role', 'toolbar');
  targets.setAttribute('aria-label', 'Controls');

  // Status band between the toolbar and the canvas: devices | voice | head/profile | messages | notice.
  const band = el('section', { id: 'gb-band', className: 'gb-fl' });
  band.setAttribute('aria-label', 'Status');
  const sep = (): HTMLSpanElement => {
    const s = el('span', { className: 'gb-sep' });
    s.setAttribute('aria-hidden', 'true');
    return s;
  };
  const chips = el('div', { className: 'gb-chips' });
  const chipMic = el('span', { className: 'gb-chip off', text: 'Microphone off' });
  const chipCam = el('span', { className: 'gb-chip off', text: 'Camera off' });
  const chipFace = el('span', { className: 'gb-chip off', text: 'No face yet' });
  const chipCal = el('span', { className: 'gb-chip warn', text: 'Not calibrated' });
  chips.append(chipMic, chipCam, chipFace, chipCal);
  const langGroup = el('span', { className: 'gb-lang' });
  langGroup.setAttribute('role', 'group');
  langGroup.setAttribute('aria-label', 'Tiếng Việt / English');
  const btnLangVi = el('button', { className: 'gb-lang-btn', text: 'Tiếng Việt' });
  const btnLangEn = el('button', { className: 'gb-lang-btn', text: 'English' });
  btnLangVi.addEventListener('click', () => cb.onLanguage?.('vi'));
  btnLangEn.addEventListener('click', () => cb.onLanguage?.('en'));
  langGroup.append(btnLangVi, btnLangEn);
  const btnTeach = el('button', { className: 'gb-band-toggle', text: 'Dạy giọng' });
  btnTeach.title = 'Dạy 9 lệnh cốt lõi bằng chính giọng của bạn';
  btnTeach.addEventListener('click', () => cb.onOpenTeach?.());
  const btnSpeakerOnly = el('button', { className: 'gb-band-toggle', text: 'Chỉ nghe giọng tôi' });
  btnSpeakerOnly.title = `Bỏ qua giọng nói của người khác (cần dạy ít nhất ${SPEAKER_GATE_MIN_COMMANDS} lệnh để hồ sơ đủ nguyên âm)`;
  btnSpeakerOnly.addEventListener('click', () => cb.onToggleSpeakerOnly?.());
  const btnInvert = el('button', { className: 'gb-band-toggle', text: 'Đảo chiều' });
  btnInvert.title = 'Đảo chiều ngang con trỏ theo đầu (chuột / bàn phím)';
  btnInvert.addEventListener('click', () => cb.onToggleInvertX?.());
  const btnAssist = el('button', { className: 'gb-band-toggle', text: 'Tự chỉnh hình' });
  btnAssist.title = 'Tự chỉnh nét bút và bắt dính hình (lưu trên trình duyệt)';
  btnAssist.addEventListener('click', () => cb.onToggleShapeAssist?.());
  const btnSuggestions = el('button', { text: 'Gợi ý hoàn thiện' });
  btnSuggestions.title = 'Gợi ý hình từ nét đang vẽ; chốt rồi Hoàn tác để giữ nét tay';
  btnSuggestions.addEventListener('click', () => cb.onToggleSuggestions?.());
  const btnGrid = el('button', { text: 'Lưới chấm' });
  btnGrid.addEventListener('click', () => cb.onToggleDotGrid?.());
  const btnSymmetry = el('button', { className: 'gb-band-toggle', text: 'Vẽ đối xứng' });
  btnSymmetry.title = 'Vẽ đối xứng hai bên qua trục dọc giữa vùng vẽ (lưu trên trình duyệt)';
  btnSymmetry.addEventListener('click', () => cb.onToggleSymmetry?.());
  const btnSensitivity = el('button', { text: 'Độ nhạy khi vẽ: Vừa' });
  btnSensitivity.title = 'Giảm độ nhạy đầu khi vẽ trong vùng vẽ: Thấp / Vừa / Như thường (lưu trên trình duyệt)';
  btnSensitivity.addEventListener('click', () => cb.onCycleDrawSensitivity?.());
  const btnEyeSwap = el('button', { className: 'gb-band-toggle', text: 'Đổi mắt T/P' });
  btnEyeSwap.title = 'Đổi mắt trái / mắt phải nếu app nhận ngược (chuột / bàn phím)';
  btnEyeSwap.addEventListener('click', () => cb.onToggleEyeSwap?.());
  const btnResetGuide = el('button', { className: 'gb-band-toggle', text: 'Xem lại hướng dẫn' });
  btnResetGuide.title = 'Người giúp: đặt lại tiến độ hướng dẫn trên trình duyệt này';
  btnResetGuide.addEventListener('click', () => cb.onResetGuide?.());
  const btnRecal = el('button', { text: 'Recalibrate' });
  const btnDelete = el('button', { text: 'Delete profile' });
  btnRecal.addEventListener('click', (e) => cb.onQuickCalibrate(isUserGesture(e)));
  btnDelete.addEventListener('click', () => cb.onDeleteProfile());
  // Helper-only disclosure: native buttons retain their callbacks, availability and pressed states.
  const settings = el('div', { className: 'gb-settings' });
  const btnSettings = el('button', { text: 'Cài đặt ▾' });
  const settingsList = el('ul', { id: 'gb-settings-list' });
  settingsList.setAttribute('aria-label', 'Cài đặt');
  settingsList.hidden = true;
  btnSettings.setAttribute('aria-controls', settingsList.id);
  btnSettings.setAttribute('aria-expanded', 'false');
  const settingsButtons = [btnResetGuide, btnTeach, btnSpeakerOnly, btnInvert, btnAssist, btnSuggestions, btnGrid, btnSymmetry, btnSensitivity, btnEyeSwap, btnRecal, btnDelete];
  const btnSaveProject = el('button', { text: 'Save Project' });
  const btnOpenProject = el('button', { text: 'Open Project' });
  const btnRestoreProject = el('button', { text: 'Restore previous drawing' });
  const btnDiscardProject = el('button', { text: 'Discard unreadable autosave' });
  const projectInput = el('input');
  projectInput.type = 'file';
  projectInput.accept = '.ghostbrush.json,application/json';
  projectInput.setAttribute('aria-label', 'Open Project file');
  projectInput.hidden = true;
  btnSaveProject.addEventListener('click', () => cb.onSaveProject?.());
  btnOpenProject.addEventListener('click', () => projectInput.click());
  btnRestoreProject.addEventListener('click', () => cb.onRestoreProject?.());
  btnDiscardProject.addEventListener('click', () => cb.onDiscardProject?.());
  projectInput.addEventListener('change', () => {
    const file = projectInput.files?.[0];
    projectInput.value = '';
    if (file) cb.onOpenProject?.(file);
  });
  settingsButtons.push(btnSaveProject, btnOpenProject, btnRestoreProject, btnDiscardProject);
  for (const button of settingsButtons) {
    const item = el('li');
    item.append(button);
    settingsList.append(item);
  }
  settingsList.append(projectInput);
  const projectStatus = el('span', { id: 'gb-project-status' });
  projectStatus.setAttribute('role', 'status');
  projectStatus.setAttribute('aria-live', 'polite');
  const settingsBackdrop = el('div', { id: 'gb-settings-backdrop' });
  settingsBackdrop.hidden = true;
  const settingsModal = el('section', { id: 'gb-settings-modal' });
  settingsModal.setAttribute('role', 'dialog');
  settingsModal.setAttribute('aria-modal', 'true');
  settingsModal.setAttribute('aria-label', 'Cài đặt');
  settingsModal.hidden = true;
  const closeSettings = (restoreFocus = false): void => {
    const wasOpen = !settingsModal.hidden;
    settingsList.hidden = true;
    settingsModal.hidden = true;
    settingsBackdrop.hidden = true;
    btnSettings.setAttribute('aria-expanded', 'false');
    if (restoreFocus) btnSettings.focus();
    if (wasOpen) cb.onSettingsToggle?.(false);
  };
  const openSettings = (): void => {
    const wasOpen = !settingsModal.hidden;
    settingsList.hidden = false;
    settingsModal.hidden = false;
    settingsBackdrop.hidden = false;
    btnSettings.setAttribute('aria-expanded', 'true');
    if (!wasOpen) { settingsList.scrollTop = 0; cb.onSettingsToggle?.(true); }
  };
  const itemButtons: Record<SettingsItem, HTMLButtonElement> = {
    'guide-reset': btnResetGuide, teach: btnTeach, speaker: btnSpeakerOnly, invert: btnInvert, assist: btnAssist,
    suggest: btnSuggestions, grid: btnGrid, sensitivity: btnSensitivity, eyeswap: btnEyeSwap, recal: btnRecal,
    delete: btnDelete, save: btnSaveProject,
  };
  const availableSettings = (): HTMLButtonElement[] => settingsButtons.filter((b) => !b.disabled && !b.hidden);
  btnSettings.addEventListener('click', () => {
    if (settingsList.hidden) openSettings();
    else closeSettings();
  });
  const onSettingsKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && !settingsList.hidden) {
      e.preventDefault();
      e.stopPropagation();
      closeSettings(true);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || (!settingsList.hidden && (e.key === 'Home' || e.key === 'End'))) {
      e.preventDefault();
      e.stopPropagation();
      openSettings();
      const buttons = availableSettings();
      const index = buttons.findIndex((b) => b === doc.activeElement);
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1
        : index < 0 ? (e.key === 'ArrowUp' ? buttons.length - 1 : 0)
          : (index + (e.key === 'ArrowUp' ? -1 : 1) + buttons.length) % buttons.length;
      buttons[next]?.focus();
    }
  };
  settings.addEventListener('keydown', onSettingsKey);
  settingsModal.addEventListener('keydown', onSettingsKey);
  // Close before an action opens another panel, so its own focus handling takes precedence.
  settingsList.addEventListener('click', (e) => {
    if ([btnResetGuide, btnTeach, btnRecal, btnDelete].some((b) => b === e.target)) closeSettings(true);
  }, true);
  const onSettingsOutside = (e: PointerEvent): void => {
    const at = e.target as Node | null;
    if (!settings.contains(at) && !settingsModal.contains(at)) closeSettings();
  };

  doc.addEventListener('pointerdown', onSettingsOutside);
  const btnSettingsClose = el('button', { text: 'Đóng' });
  btnSettingsClose.title = 'Nói “đóng cài đặt”';
  btnSettingsClose.addEventListener('click', () => closeSettings(true));
  settingsBackdrop.addEventListener('click', () => closeSettings(true));
  const settingsHead = el('header');
  settingsHead.append(el('h2', { text: 'Cài đặt' }), btnSettingsClose);
  settingsModal.append(settingsHead, el('p', {
    className: 'gb-settings-tip',
    text: 'Gật đầu lên / xuống để cuộn. Nói tên mục để bật tắt: “lưới chấm”, “đảo chiều”, “độ nhạy”… Nói “đóng cài đặt” để thoát.',
  }), settingsList);
  settings.append(btnSettings);
  const sepMsg = sep();
  sepMsg.hidden = true;
  const msg = el('span', { className: 'gb-msg info' });
  msg.setAttribute('role', 'status');
  msg.hidden = true;
  const spacer = el('span', { className: 'gb-spacer' });
  const medical = el('span', { className: 'gb-notice-med', text: NOT_MEDICAL_NOTICE });
  band.append(chips, sep(), langGroup, sepMsg, msg, spacer, medical, settings);

  // Calibrate & Check card.
  const card = el('section', { id: 'gb-card', className: 'gb-fl' });
  card.setAttribute('aria-labelledby', 'gb-card-title');
  const title = el('h1', { id: 'gb-card-title', text: 'Calibrate & Check' });
  const banner = el('div', { className: 'gb-banner' });
  banner.setAttribute('role', 'status');
  const bannerText = el('span');
  bannerText.append(el('b', { text: 'Voice commands need no calibration. ' }),
    doc.createTextNode('Sound commands (ah / ee / oo) and mouth commands need a 30 s calibration.'));
  const btnQuick = el('button', { text: 'Sound commands: calibrate (30 s)' });
  btnQuick.addEventListener('click', (e) => cb.onQuickCalibrate(isUserGesture(e)));
  // Interaction v3: Words mode needs no vowel recording, only a 1 s look at the screen centre.
  const btnWords = el('button', { className: 'pri', text: 'Start voice commands' });
  btnWords.addEventListener('click', () => cb.onWordsOnly?.());
  btnWords.hidden = cb.onWordsOnly === undefined;
  banner.append(bannerText, btnWords, btnQuick);
  const stepper = el('ol', { className: 'gb-stepper' });
  stepper.setAttribute('aria-label', 'Calibration steps');
  const steps = [el('li', { text: 'Silence' }), el('li'), el('li'), el('li')];
  stepper.append(...steps);
  const say = el('div', { className: 'gb-say' });
  say.setAttribute('aria-live', 'polite');
  const dots = el('div', { className: 'gb-dots' });
  dots.setAttribute('aria-label', 'Accepted sounds');
  const dotEls = Array.from({ length: TEACH_BURSTS }, () => el('i'));
  const dotText = el('span');
  dots.append(...dotEls, dotText);
  const time = el('div', { className: 'gb-time' });
  const noisy = el('div', { className: 'gb-warn', text: 'The room is noisy (for example rain or a fan). Calibration continues, but commands may be less reliable.' });
  const intro = el('div', { className: 'gb-muted' });
  // R1.1: any short, distinct sound or word per Command — vowels are only the suggestion.
  const sounds = el('div', { className: 'gb-sounds' });
  sounds.setAttribute('role', 'group');
  sounds.setAttribute('aria-label', 'Sound or word for each action');
  const ACTIONS = ['Place / select', 'Lock cursor', 'Cancel / undo'] as const;
  const inputs = ([0, 1, 2] as const).map((i) => {
    const lab = el('label', { text: ACTIONS[i] });
    const inp = el('input');
    inp.type = 'text';
    inp.maxLength = 16;
    inp.autocomplete = 'off';
    inp.spellcheck = false;
    inp.addEventListener('input', () => cb.onLabel(i, inp.value));
    lab.append(inp);
    sounds.append(lab);
    return inp;
  });
  const soundsHint = el('div', { className: 'gb-muted', text: 'Any short sound or word works (for example “ah”, “chọn”, “ba”): keep it under half a second and voiced, and make the three clearly different.' });
  card.append(title, banner, intro, sounds, soundsHint, stepper, say, dots, time, noisy);

  const sr = el('div', { className: 'sr-only' });
  sr.setAttribute('role', 'status');
  sr.setAttribute('aria-live', 'polite');

  // Day-2 panels: listen card (top right) and status dock (bottom left), both floating over the canvas.
  const listen = mountListenCard(doc);
  const words = mountWordsCard(doc);
  const teach = cb.teach ? mountTeachPanel(doc, cb.teach) : null;
  // Voice Studio opened without live devices (e.g. Words mode remembered on reload): browsers only allow the camera
  // after a click, so show one big, obvious button instead of relying on the small toolbar Start.
  // Guide line (owner 2026-12-01): the next step in big text at the top of the canvas; never a pointer target.
  const GUIDE_ICON_INFO = '<circle cx="12" cy="12" r="9"/><path d="M12 10.5v5.5"/><circle cx="12" cy="7.5" r=".7" fill="currentColor"/>';
  const GUIDE_ICON_WARN = '<path d="M12 3.5L2.8 19.5h18.4z"/><path d="M12 9.5v4.5"/><circle cx="12" cy="16.8" r=".7" fill="currentColor"/>';
  const guide = el('div', { id: 'gb-guide', className: 'gb-fl' });
  guide.setAttribute('role', 'status');
  guide.setAttribute('aria-live', 'polite');
  const guideIcon = doc.createElementNS(SVG_NS, 'svg');
  guideIcon.setAttribute('viewBox', '0 0 24 24');
  guideIcon.setAttribute('class', 'g-ico');
  guideIcon.setAttribute('aria-hidden', 'true');
  guideIcon.setAttribute('focusable', 'false');
  guideIcon.innerHTML = GUIDE_ICON_INFO;
  let lastGuideWarn = false;
  let guideSwapRaf = 0;
  const guideBody = el('div', { className: 'g-body' });
  const guideText = el('div', { className: 'gt' });
  const guideSub = el('div', { className: 'gs' });
  guideBody.append(guideText, guideSub);
  guide.append(guideIcon, guideBody);
  const startCta = el('button', { className: 'pri gb-startcta', text: 'Bật camera và micro' });
  startCta.addEventListener('click', (e) => cb.onControl('control:start' as TargetId, isUserGesture(e)));
  let removalFrom: number | null = null;
  let lastView: ScreenView | null = null;
  const dock = mountStatusDock(doc, {
    onAction: (a) => cb.onAction?.(a),
    onPreview: (from) => { removalFrom = from; },
  });

  const shapesBg = el('div', { className: 'gb-shapes-bg' });
  shapesBg.hidden = true;
  root.append(ink, shapesBg, targets, band, settingsBackdrop, settingsModal, card, listen.el, words.el, dock.el, guide, projectStatus, ov, sr, startCta, ...(teach ? [teach.el] : []));

  const extraButtons = new Map<ExtraId, HTMLButtonElement>();
  const ensureExtra = (id: ExtraId): HTMLButtonElement => {
    let b = extraButtons.get(id);
    if (b === undefined) {
      b = el('button', { className: 'gb-tgt' });
      b.dataset.id = id;
      b.addEventListener('click', () => {
        const m = lastView?.mode;
        if (m === undefined || cb.onAction === undefined) return;
        const anchor = lastView?.cursor ?? { x: m.layout.canvas.x + m.layout.canvas.width / 2, y: m.layout.canvas.y + m.layout.canvas.height / 2 };
        cb.onAction(extraAction(id, m, anchor));
      });
      extraButtons.set(id, b);
      targets.append(b);
    }
    return b;
  };
  const onKey = (e: KeyboardEvent): void => {
    const a = keyAction(e.key);
    if (a === null || cb.onAction === undefined || lastView?.mode.screen !== 'Voice Studio') return;
    e.preventDefault();
    cb.onAction(a);
  };
  doc.addEventListener('keydown', onKey);

  const buttons = new Map<TargetId, HTMLButtonElement>();
  const ensureButton = (id: TargetId): HTMLButtonElement => {
    let b = buttons.get(id);
    if (b === undefined) {
      b = el('button', { className: 'gb-tgt' });
      b.dataset.id = id;
      b.addEventListener('click', (e) => cb.onControl(id, isUserGesture(e)));
      buttons.set(id, b);
      targets.append(b);
    }
    return b;
  };

  let lastOps: unknown = null;
  let lastInkKey = '';
  let lastSr = '';
  let lastFaceKey = '';

  const stage = (): Readonly<{ width: number; height: number }> => ({
    width: Math.max(1, root.clientWidth || win?.innerWidth || 1366),
    height: Math.max(1, root.clientHeight || win?.innerHeight || 768),
  });

  const announce = (text: string): void => {
    if (text === lastSr) return;
    lastSr = text;
    sr.textContent = text;
  };

  function render(v: ScreenView): void {
    const { mode } = v;
    const dpr = win?.devicePixelRatio ?? 1;
    const layout = mode.layout;
    const studio = mode.screen === 'Voice Studio';
    const fileReady = studio && mode.draw.phase.kind === 'Move' && !v.projectBusy;
    btnSaveProject.disabled = !fileReady || cb.onSaveProject === undefined;
    btnOpenProject.disabled = mode.draw.phase.kind !== 'Move' || !!v.projectBusy || cb.onOpenProject === undefined;
    btnRestoreProject.disabled = !fileReady || cb.onRestoreProject === undefined;
    projectInput.disabled = btnOpenProject.disabled;
    btnDiscardProject.hidden = !v.projectUnreadable;
    btnDiscardProject.disabled = cb.onDiscardProject === undefined || !!v.projectBusy;
    const fileHint = mode.draw.phase.kind !== 'Move' ? 'Finish or cancel the shape first' : '';
    for (const button of [btnSaveProject, btnOpenProject, btnRestoreProject]) button.title = fileHint;
    const projectText = [v.projectStatus, fileHint].filter(Boolean).join(' · ');
    if (projectStatus.textContent !== projectText) projectStatus.textContent = projectText;
    projectStatus.title = projectText;
    projectStatus.hidden = !projectText;
    projectStatus.style.left = `${studio ? layout.canvas.x + 12 : 12}px`;
    projectStatus.style.bottom = `${studio ? layout.bounds.height - layout.canvas.y - layout.canvas.height + 12 : 12}px`;
    projectStatus.style.width = `${Math.max(1, Math.min(720, (studio ? layout.canvas.width : layout.bounds.width) - 24))}px`;
    const shapesOpen = mode.overlay.kind === 'Shapes';
    shapesBg.hidden = !shapesOpen;
    band.inert = shapesOpen;
    if (shapesOpen || (v.teach?.open ?? false)) closeSettings();

    // Targets.
    const live = new Set<TargetId>();
    let toolbarBottom = 0;
    let prevTargetId = '';
    for (const t of layout.targets) {
      if (t.id === 'canvas') continue;
      const face = v.controls.get(t.id);
      if (face === undefined) continue;
      live.add(t.id);
      const b = ensureButton(t.id);
      place(b, t.rect);
      // Visual group separators inside the 10 px gap between logical tool/edit/session/width/eraser groups.
      const isGroupStart = studio && !shapesOpen && (
        t.id === 'control:tool:Move'
        || t.id === 'control:undo'
        || t.id === 'control:clutch'
        || t.id === 'control:tool:Fill'
        || t.id === 'control:tool:EraseShape'
        || (t.id.startsWith('control:width:') && prevTargetId.startsWith('control:colour:'))
      );
      if (isGroupStart) b.dataset.groupStart = '1';
      else delete b.dataset.groupStart;
      prevTargetId = t.id;
      // The status band sits under the top row only (the bottom row is below the canvas, debate v5).
      if (t.rect.y < layout.canvas.y || !studio) toolbarBottom = Math.max(toolbarBottom, t.rect.y + t.rect.height);
      const key = `${face.label}|${face.hint}|${face.icon}|${face.cls ?? ''}|${face.swatch ?? ''}|${face.stroke ?? ''}|${face.thumbnail ?? ''}|${face.thumbnail ? dpr : ''}`;
      if (b.dataset.key !== key) {
        b.dataset.key = key;
        const cell = face.swatch !== undefined || face.stroke !== undefined;
        b.className = `gb-tgt${face.cls ? ` ${face.cls}` : ''}${cell ? ' cell' : ''}${face.thumbnail ? ' shape-cell' : ''}`;
        let glyph: Element = icon(doc, face.icon);
        if (face.thumbnail !== undefined) {
          const thumb = el('canvas', { className: 'thumb' });
          thumb.setAttribute('aria-hidden', 'true');
          sizeCanvas(thumb, 96, 54, dpr);
          const ctx = thumb.getContext('2d');
          if (ctx !== null) cb.paint.thumbnail?.(ctx, face.thumbnail, 96, 54, dpr);
          glyph = thumb;
        } else if (face.swatch !== undefined) {
          const sw = el('span', { className: 'sw' });
          sw.style.background = face.swatch;
          glyph = sw;
        } else if (face.stroke !== undefined) {
          const stWrap = el('span', { className: 'st-wrap' });
          const st = el('span', { className: 'st' });
          st.style.height = `${Math.min(face.stroke, 24)}px`;
          stWrap.append(st);
          glyph = stWrap;
        }
        b.replaceChildren(glyph, el('span', { className: 'lbl', text: face.label }), el('small', { className: 'hint', text: face.hint }));
        b.setAttribute('aria-label', face.label);
        b.title = `${face.label}${face.hint ? ` · ${face.hint}` : ''}`;
      }
      if (face.pressed === undefined) b.removeAttribute('aria-pressed');
      else b.setAttribute('aria-pressed', String(face.pressed));
      b.disabled = face.disabled ?? false;
      b.classList.toggle('hov', v.hovered === t.id);
      applyDock(b, t.rect, v.cursor, b.disabled);
    }
    for (const [id, b] of buttons) if (!live.has(id)) { b.remove(); buttons.delete(id); }

    // Native Day-2 toolbar buttons (Lock/Release, Menu, Redo, History) in the free run before Stop's guard gap.
    lastView = v;
    const extras = studio && !shapesOpen ? placeExtras(layout.targets, EXTRA_ORDER, CONSTANTS.ui.MIN_TARGET_PX) : [];
    const faces = extraFaces(mode, v.redoCount ?? 0, v.words ?? false);
    const liveExtra = new Set<ExtraId>();
    for (const t of extras) {
      const id = t.id as ExtraId;
      const shell = v.controls.get(id);
      const f = faces.get(id);
      if (f === undefined) continue;
      const face = shell ?? f;
      liveExtra.add(id);
      const b = ensureExtra(id);
      place(b, t.rect);
      const key = `${face.label}|${face.hint}|${face.icon}`;
      if (b.dataset.key !== key) {
        b.dataset.key = key;
        b.replaceChildren(icon(doc, face.icon), el('span', { className: 'lbl', text: face.label }), el('small', { className: 'hint', text: face.hint }));
        b.setAttribute('aria-label', face.label);
        b.title = `${face.label}${face.hint ? ` · ${face.hint}` : ''}`;
      }
      if (face.pressed === undefined) b.removeAttribute('aria-pressed');
      else b.setAttribute('aria-pressed', String(face.pressed));
      b.disabled = (face.disabled ?? false) || cb.onAction === undefined;
      b.classList.toggle('hov', v.hovered === id);
      applyDock(b, t.rect, v.cursor, b.disabled);
    }
    for (const [id, b] of extraButtons) if (!liveExtra.has(id)) { b.remove(); extraButtons.delete(id); }

    // Status band, between the toolbar and the canvas (or the card).
    const gap = Math.max(8, Math.floor(CONSTANTS.ui.MIN_TARGET_PX / 7));
    const bandTop = toolbarBottom + gap;
    const bandH = studio ? Math.max(32, layout.canvas.y - bandTop - gap) : 44;
    place(band, { x: gap, y: bandTop, width: layout.bounds.width - 2 * gap, height: bandH });

    const setChip = (c: HTMLElement, text: string, cls: string): void => {
      if (c.textContent !== text) c.textContent = text;
      const want = `gb-chip ${cls}`;
      if (c.className !== want) c.className = want;
    };
    setChip(chipMic, v.micLive ? 'Microphone live' : 'Microphone off', v.micLive ? 'live' : 'off');
    setChip(chipCam, v.cameraLive ? 'Camera live' : 'Camera off', v.cameraLive ? 'live' : 'off');
    const faceText = { off: 'No face yet', waiting: 'Looking for face', ok: 'Face found', locked: 'Face lost: locked', rest: 'Rest' }[v.face];
    setChip(chipFace, faceText, v.face === 'ok' ? '' : v.face === 'off' || v.face === 'waiting' ? 'off' : 'warn');
    // Without a profile, voice commands still work: the chip only says the sound commands are off (not a warning).
    setChip(chipCal, mode.profile === null ? 'Sound commands off' : 'Calibrated', '');
    if (v.face !== lastFaceKey) { lastFaceKey = v.face; if (v.face === 'locked' || v.face === 'rest') announce(faceText); }
    const note = v.notice;
    const noteText = note?.text ?? '';
    msg.textContent = noteText;
    msg.title = noteText;
    msg.className = `gb-msg ${note?.tone ?? 'info'}`;
    msg.hidden = noteText === '';
    sepMsg.hidden = noteText === '';
    btnInvert.setAttribute('aria-pressed', String(v.invertX ?? false));
    btnInvert.disabled = cb.onToggleInvertX === undefined;
    btnAssist.setAttribute('aria-pressed', String(v.shapeAssist ?? true));
    btnAssist.disabled = cb.onToggleShapeAssist === undefined;
    btnSuggestions.setAttribute('aria-pressed', String(v.suggestions ?? true));
    btnSuggestions.disabled = cb.onToggleSuggestions === undefined;
    btnGrid.setAttribute('aria-pressed', String(v.dotGrid ?? true));
    btnGrid.disabled = cb.onToggleDotGrid === undefined;
    btnSymmetry.setAttribute('aria-pressed', String(v.symmetry ?? false));
    btnSymmetry.disabled = cb.onToggleSymmetry === undefined;
    const sensText = `Độ nhạy khi vẽ: ${v.drawSensitivityLabel ?? 'Vừa'}`;
    if (btnSensitivity.textContent !== sensText) btnSensitivity.textContent = sensText;
    btnSensitivity.disabled = cb.onCycleDrawSensitivity === undefined;
    btnEyeSwap.setAttribute('aria-pressed', String(v.eyeSwapFlip ?? false));
    btnEyeSwap.disabled = cb.onToggleEyeSwap === undefined;
    btnResetGuide.disabled = cb.onResetGuide === undefined;
    const activeLang = v.language ?? 'vi';
    btnLangVi.setAttribute('aria-pressed', String(activeLang === 'vi'));
    btnLangEn.setAttribute('aria-pressed', String(activeLang === 'en'));
    btnLangVi.disabled = cb.onLanguage === undefined;
    btnLangEn.disabled = cb.onLanguage === undefined;
    const teachOpen = v.teach?.open ?? false;
    btnTeach.setAttribute('aria-pressed', String(teachOpen));
    btnTeach.disabled = cb.onOpenTeach === undefined;
    btnTeach.textContent = (v.taughtCount ?? 0) > 0 ? `Dạy giọng (${v.taughtCount}/9)` : 'Dạy giọng';
    const canEnableSpeaker = (v.hasSpeakerProfile ?? false) && (v.taughtCount ?? 0) >= SPEAKER_GATE_MIN_COMMANDS;
    const effectiveSpeakerOnly = (v.speakerOnly ?? false) && canEnableSpeaker;
    btnSpeakerOnly.setAttribute('aria-pressed', String(effectiveSpeakerOnly));
    btnSpeakerOnly.disabled = cb.onToggleSpeakerOnly === undefined || !canEnableSpeaker;
    if (teach && v.teach) teach.update(v.teach);
    btnDelete.hidden = mode.profile === null;
    btnRecal.hidden = mode.profile === null || v.calibrationRunning;
    btnRecal.disabled = mode.availability === 'starting';

    // Listen card: top right under the band; the paint itself is coalesced to one per animation frame.
    startCta.hidden = !(studio && mode.availability === 'stopped');
    // Words mode: the guide card replaces the sound card (interaction v3).
    const wordsView = studio ? v.wordsCard ?? null : null;
    words.el.hidden = wordsView === null;
    if (wordsView !== null) {
      words.el.style.top = `${layout.canvas.y + 8}px`;
      words.el.style.right = `${layout.bounds.width - layout.canvas.x - layout.canvas.width + 8}px`;
      // The Shapes grid retains its frozen geometry. Use its right gutter rather than cover a cell.
      const shapeRight = shapesOpen ? Math.max(...layout.targets.filter((t) => t.id.startsWith('control:shapes:'))
        .map((t) => t.rect.x + t.rect.width)) : layout.canvas.x;
      const availableWidth = shapesOpen ? layout.canvas.x + layout.canvas.width - shapeRight - 16 : layout.canvas.width - 16;
      words.el.style.width = `${Math.min(300, Math.max(0, availableWidth))}px`;
      words.el.style.maxHeight = `${Math.min(260, Math.max(0, layout.canvas.height - 16))}px`;
      words.update({ ...wordsView, language: activeLang });
    }
    const heard = wordsView === null && !shapesOpen ? v.heard ?? null : null;
    listen.el.hidden = heard === null;
    if (!listen.el.hidden) {
      listen.el.style.top = `${bandTop + bandH + gap}px`;
      listen.el.style.right = `${gap}px`;
      const p = mode.pointer.kind;
      const state = mode.availability === 'stopped' ? { text: 'Off', tone: 'off' as const }
        : p === 'Held' || p === 'Reanchor' ? { text: p === 'Held' ? 'Locked' : 'Releasing', tone: 'warn' as const }
          : p === 'Rest' || mode.availability === 'Rest' ? { text: 'Rest', tone: 'off' as const }
            : mode.inputMode === 'Voice_Rest' ? { text: 'Voice-Rest', tone: 'info' as const }
              : { text: 'Ready', tone: 'ok' as const };
      listen.update({ heard, labels: v.labels, calibrated: mode.profile !== null, state });
    }

    // Guide line: top-left of the canvas, clear of the words card on the right.
    const g0 = studio ? v.guide ?? null : null;
    const wasHidden = guide.hidden;
    guide.hidden = g0 === null;
    if (g0 !== null) {
      const right = words.el.hidden ? 12 : 300 + 16;
      guide.style.left = `${layout.canvas.x + 12}px`;
      guide.style.top = `${layout.canvas.y + 12}px`;
      guide.style.maxWidth = `${Math.max(1, Math.min(760, layout.canvas.width - right - 24))}px`;
      const sub = g0.sub ?? '';
      const changed = guideText.textContent !== g0.text || guideSub.textContent !== sub;
      if (guideText.textContent !== g0.text) guideText.textContent = g0.text;
      if (guideSub.textContent !== sub) guideSub.textContent = sub;
      guideSub.hidden = sub === '';
      const isWarn = g0.tone === 'warn';
      guide.classList.toggle('warn', isWarn);
      if (isWarn !== lastGuideWarn) {
        lastGuideWarn = isWarn;
        guideIcon.innerHTML = isWarn ? GUIDE_ICON_WARN : GUIDE_ICON_INFO;
      }
      if (changed && !wasHidden && win?.requestAnimationFrame) {
        if (guideSwapRaf !== 0) win.cancelAnimationFrame(guideSwapRaf);
        guideBody.classList.add('swap');
        guideSwapRaf = win.requestAnimationFrame(() => {
          guideSwapRaf = 0;
          guideBody.classList.remove('swap');
        });
      }
    }

    // Status dock: history strip and voice-load HUD (Voice Studio only), inside the canvas above the bottom row.
    dock.el.style.bottom = `${Math.max(12, layout.bounds.height - (layout.canvas.y + layout.canvas.height) + 8)}px`;
    dock.el.style.left = `${layout.canvas.x + 8}px`;
    dock.render({
      visible: studio && !shapesOpen,
      operations: mode.draw.ink.operations,
      redoCount: v.redoCount ?? 0,
      chainRemainingMs: v.chainRemainingMs ?? null,
      inputMode: mode.inputMode,
      hud: v.hud ?? null,
      actionsEnabled: cb.onAction !== undefined,
    });

    // Calibrate & Check card.
    card.hidden = studio;
    if (!studio) {
      const top = bandTop + bandH + gap;
      card.style.top = `${top}px`;
      card.style.maxHeight = `${Math.max(120, layout.bounds.height - top - gap)}px`;
      const p = v.calibration;
      const running = v.calibrationRunning && p !== null;
      // R1.14: persistent banner while no Profile, with the quick-calibration control (it is never a skip).
      banner.hidden = mode.profile !== null || running;
      btnQuick.disabled = mode.availability === 'starting';
      btnWords.disabled = mode.availability === 'starting';
      btnQuick.textContent = 'Sound commands: calibrate (30 s)';
      intro.textContent = mode.availability === 'stopped'
        ? 'Press “Start” (camera and microphone). Nothing is recorded before that, and audio and video never leave this device.'
        : running ? 'Follow the prompt. There is no skip: every step teaches the app your voice and head position.'
          : p !== null && p.step === 'failed' ? ''
            : v.micLive && v.cameraLive ? 'Camera and microphone are on.' : '';
      sounds.hidden = running;
      soundsHint.hidden = running;
      inputs.forEach((inp, i) => { if (doc.activeElement !== inp && inp.value !== v.labels[i]) inp.value = v.labels[i] ?? ''; });
      steps.forEach((li, i) => {
        if (i > 0) li.textContent = `“${v.labels[i - 1]}”`;
        const idx = p === null ? -1 : p.step === 'silence' ? 0 : p.classIndex === null ? (p.step === 'done' ? 4 : -1) : p.classIndex + 1;
        li.className = idx === -1 ? '' : i < idx ? 'done' : i === idx && running ? 'act' : '';
      });
      stepper.hidden = p === null;
      say.hidden = p === null;
      say.className = p !== null && p.step === 'failed' ? 'gb-say gb-fail' : 'gb-say';
      say.textContent = p?.message ?? '';
      const capturing = running && p.step === 'capture';
      dots.hidden = !capturing;
      if (capturing) {
        dotEls.forEach((d, i) => d.classList.toggle('on', i < p.accepted));
        dotText.textContent = `${p.accepted} / ${p.target}`;
      }
      time.hidden = !running;
      if (running) {
        const step = p.step === 'countdown' ? `Starts in ${Math.ceil(p.remainingMs / 1000)} s`
          : p.step === 'capture' ? `${(p.remainingMs / 1000).toFixed(1)} s left`
            : p.step === 'rest' ? `Rest ${Math.ceil(p.remainingMs / 1000)} s`
              : `${Math.ceil(p.remainingMs / 1000)} s`;
        time.textContent = `${step} · ${Math.floor(p.elapsedMs / 1000)} s elapsed${p.attempt === 2 ? ' · repeat' : ''}`;
      }
      noisy.hidden = !(p?.noisyWarning ?? false);
      if (p !== null && p.step !== 'capture') announce(p.message);
    }

    // Drawing layer (canvas-local Operations) — only redrawn when the ink or geometry changes.
    ink.hidden = !studio;
    ink.dataset.grid = mode.draw.ink.dotGrid === false ? 'off' : 'on';
    const c = layout.canvas;
    if (studio) {
      place(ink, c);
      const resized = sizeCanvas(ink, c.width, c.height, dpr);
      const key = `${c.x},${c.y},${c.width},${c.height},${dpr}`;
      if (resized || key !== lastInkKey || lastOps !== mode.draw.ink.operations) {
        lastInkKey = key;
        lastOps = mode.draw.ink.operations;
        const g = ink.getContext('2d');
        if (g !== null) cb.paint.ink(g, c.width, c.height, dpr);
      }
    }

    // Overlay: preview (dashed) and the cursor marker (R7.2, R9.4).
    const W = layout.bounds.width;
    const H = layout.bounds.height;
    sizeCanvas(ov, W, H, dpr);
    const g = ov.getContext('2d');
    if (g === null) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, ov.width, ov.height);
    if (studio && !shapesOpen && v.cursor !== null) {
      const local = { x: v.cursor.x - c.x, y: v.cursor.y - c.y };
      g.save();
      g.translate(c.x * dpr, c.y * dpr);
      // The preview never draws outside the canvas (agy v5 #9): not over the rows on the way to a button.
      g.beginPath();
      g.rect(0, 0, c.width * dpr, c.height * dpr);
      g.clip();
      cb.paint.preview(g, local, c.width, c.height, dpr);
      g.restore();
    }
    const ops = mode.draw.ink.operations;
    const from = removalFrom !== null && removalFrom < ops.length ? removalFrom : null;
    g.save();
    g.scale(dpr, dpr);
    paintOverlay(g, {
      pointer: mode.pointer,
      cursor: v.cursor,
      phase: shapesOpen ? { kind: 'Move' } : mode.draw.phase,
      operationBounds: v.operationBounds,
      canvas: c,
      headDirection: v.headDirection ?? null,
      neckWarn: v.neckWarn ?? false,
      reanchorProgress: v.reanchorProgress ?? null,
      jawProgress: v.jawProgress ?? null,
      removal: studio && !shapesOpen && from !== null ? ops.slice(from) : [],
      removalFrom: (from ?? 0) + 1,
      centre: studio ? v.centre ?? null : null,
      latch: studio ? v.latch ?? null : null,
      listening: studio ? v.listening ?? null : null,
      cursorTag: studio ? v.cursorTag ?? null : null,
      ink: studio ? mode.draw.ink : null,
      dwell: studio ? v.dwell ?? null : null,
      completionDwell: studio && mode.draw.phase.kind === 'Preview'
        && mode.draw.phase.completionHold?.source === 'dwell' && mode.draw.phase.completion?.displayed != null,
      hold: studio ? v.hold ?? null : null,
      symmetry: studio && !shapesOpen && (v.symmetry ?? (mode.draw.ink.symmetry ?? false)),
      eraseHover: studio && !shapesOpen ? v.eraseHover ?? null : null,
      previewHint: !v.words ? null
        : mode.draw.phase.kind === 'Preview' && (mode.draw.phase.tool === 'Free' || mode.draw.phase.tool === 'ErasePen')
          ? (v.language === 'en' ? 'wink / “done”' : 'nhắm mắt / “xong”')
          : (v.language === 'en' ? 'wink / “click”' : 'nhắm mắt / “chốt”'),
    });
    g.restore();
  }

  return {
    render,
    stage,
    settings: {
      isOpen: () => !settingsModal.hidden,
      open: () => openSettings(),
      close: () => closeSettings(),
      activate: (item) => {
        const b = itemButtons[item];
        if (settingsModal.hidden || b.disabled || b.hidden) return false;
        b.click();
        return true;
      },
      scrollBy: (px) => {
        const before = settingsList.scrollTop;
        settingsList.scrollTop = before + px;
        return settingsList.scrollTop !== before;
      },
    },
    destroy() {
      if (guideSwapRaf !== 0) win?.cancelAnimationFrame(guideSwapRaf);
      doc.removeEventListener('keydown', onKey);
      doc.removeEventListener('pointerdown', onSettingsOutside);
      listen.destroy();
      words.destroy();
      teach?.destroy();
      dock.destroy();
      root.replaceChildren();
      uninstall();
    },
  };
}
