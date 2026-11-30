# I2 — Assisted drawing and creative-tool design for imprecise input (agy, Gemini Hydrogen high)

Read `docs/interaction-research/COMMON.md` (binding). Output: `docs/interaction-research/out/i2-assisted.md` (≤ 3,500 words). Time box 50 minutes.

Survey mechanisms where **software helps an imprecise or slow input produce good drawings while the user keeps creative control**:
- Interactive beautification and constraints: Pegasus (Igarashi et al. 1997), snapping to grids/angles, guides, straight-line/arc tools, rubber-banding (anchor then stretch), polyline/Bezier construction from few points.
- Shape recognition and completion: sketch recognisers ($1/$P family), ink beautification in shipped products (e.g. shape recognition in OneNote/Apple Notes), autocompletion (ShadowDraw, Google AutoDraw / sketch-rnn), stamps and templates.
- Symmetry/mirror drawing, kaleidoscope, turtle/LOGO-style relative drawing (forward/turn), path-based tools, fill/bucket, layered colouring of line art.
- Accessible creative tools in practice (e.g. tools used by people with motor impairments, switch-accessible art apps, "colouring" vs. "free drawing" outcomes) and what users valued.
- Reducing steps and fatigue: discrete step moves vs. continuous motion, speed presets, "nudge" corrections, undo granularity.
For each mechanism: problem solved · how it works · evidence quality (paper/user study/product) · pros/cons · effort it saves the user · creative control kept or lost · fit with a 4-sound continuous voice channel and a browser Canvas 2D app (zero runtime dependencies preferred) · rough implementation cost in hours. Finish with a ranked shortlist and two or three end-to-end interaction designs that combine mechanisms.
