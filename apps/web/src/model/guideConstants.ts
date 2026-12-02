/** DECISION-v7: every new visual/fit threshold is provisional, pending owner traces. CSS cm is document cm. */
export const GUIDES = Object.freeze({
  spacingPx: .5 * 96 / 2.54,
  anchorPx: 18, // Existing frozen assist radius, shared here without changing it.
  gridCapturePx: 9, gridReleasePx: 13, dotRadiusPx: .8,
  dotLight: 'rgb(100 116 139 / .30)', dotDark: 'rgb(203 213 225 / .28)',
  circleSweepRad: 270 * Math.PI / 180, ellipseSweepRad: 300 * Math.PI / 180,
  entryRms: .025, entryMax: .07, retentionMax: .09,
  improvement: .25, runnerUpRatio: 1.25, stableMs: 200, landmarkCell: .1,
  fourthSide: .10, sideEndTolerance: .025, windingNoiseRad: .03,
  rectangleStepDeg: .5, rectangleBacktrack: .01,
  insetPx: 2, eyeFreezeProgress: .10, correctionNoticeMs: 3000,
  ghostWidthPx: 2, ghostHaloPx: 1, ghostAlpha: .75,
  ghostLight: '#2563EB', ghostDark: '#22D3EE', haloLight: '#FFFFFF', haloDark: '#18181C',
  ghostDash: [8, 6] as readonly number[], targetRadiusPx: 5, connectorWidthPx: 1,
  solverEpsilon: 1e-10, derivativeStep: 1e-4, fitIterations: 12, ellipseIterations: 12,
  minimumAxisPx: 4,
});
