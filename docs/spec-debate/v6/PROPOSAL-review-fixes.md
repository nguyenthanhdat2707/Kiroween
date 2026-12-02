# R25 review corrections, 2026-12-02

Confirmed by source and isolated Chromium diagnostics: corrupt recovery was mislabelled as
corrupt autosave; project status was clipped (300 CSS px versus 1627 px of text); a fresh
installation could not open a local project without entering the media workflow. The
startup Words flag also omitted restored projects with no sound profile.

Corrections stay within the owner-authorized save/open scope: isolate recovery errors from
autosave pause, wrap persistent status in a non-interactive panel inside the canvas, enter
Studio on a validated local-file load without starting devices, and avoid hidden automatic
sound calibration on project restoration. R25's prior Studio-only load precondition needs
the spec owner's corresponding amendment. Frozen gestures and toolbar geometry stay intact.

Numerical support: the accepted point limit allows a 199998-point Free operation, but
operationBounds throws RangeError from Math.min(...xs). Reproduced with the actual function
on this machine. Use iterative extrema in draw/model/operations.ts and the UI overlay's
fallback bbox; do not reduce the promised file point limit. These are supporting safety
fixes to valid R25 imports. The spec owner should extend task 22.1 Owns to those two source
paths (implementation ownership already belongs to implementers in structure.md).

No new dependencies, remote calls, file format version, gestures, or multipage features.
