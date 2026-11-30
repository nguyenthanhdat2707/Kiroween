## Inspiration

Some hands can no longer hold a brush. Illness, injury or age can take away the simplest gesture we have: drawing a line.

In 2005, researchers at the University of Washington imagined an answer. The **Vocal Joystick** let people move a cursor using only the sounds of their voice, and its sibling **VoiceDraw** (2007) let them paint with it. Then the project went quiet. Its engine was a C++ library tied to Windows XP, and today there is no maintained release you can run.

We wanted to bring it back, in a browser, with nothing to install. Then we tested it on ourselves.

After about **five minutes** of steering a cursor with sustained vowels, our throat was hoarse. Selecting buttons by holding still went wrong **10 times out of 13**. The technology still worked: our 4-vowel classifier was right on **99.3%** of voiced frames. Using it was what hurt.

So Ghostbrush does not only resurrect the Vocal Joystick. It tries to heal the thing that made it hard to live with.

## What it does

Ghostbrush is a hands-free drawing app that runs entirely in the browser.

- **Your head guides the brush.** A webcam tracks your head pose, and the pointer follows.
- **A short, soft "ah" means *do it here*.** It places a point or presses a button, and it only counts when the camera also sees your mouth open.
- **"ee" locks the pointer.** Turn your head to reach the edge of the canvas, say "ee", face the screen again, and say "ee" to continue from exactly where you left off. It works like lifting a mouse off the desk.
- **"oo" undoes**, one shape at a time. A history strip shows what will be removed before it happens, and you can jump back several steps at once or redo.
- **Voice-Rest mode.** When your voice is tired, a silent open-and-close of the mouth replaces "ah".
- **Private by design.** Camera and microphone data never leave the device. The face model is self-hosted, and its built-in usage logger is patched out.

The demo is a Halloween card: a pumpkin made of circles and lines, drawn without touching anything.

## How we built it

**Signal path.** Audio is captured with an `AudioWorklet` at 16 kHz and cut into 25 ms frames every 10 ms. Each frame produces MFCCs for a small per-user Gaussian classifier. The classifier is the original Vocal Joystick idea, rewritten in TypeScript.

**Hearing a vowel in the rain.** Our first live test happened during a rainstorm, and loudness alone was useless. We now accept a sound only when three independent checks agree:

1. **Energy** above an adaptive noise floor. The floor falls quickly and rises slowly, so it tracks rain and fans.
2. **Voicing**, using the YIN pitch detector. Rain has no pitch; a vowel does. YIN's cumulative mean normalised difference is
$$
d'(\tau) = \frac{d(\tau)}{\frac{1}{\tau}\sum_{j=1}^{\tau} d(j)}, \qquad d(\tau)=\sum_{i}\big(x_i - x_{i+\tau}\big)^2 ,
$$
and a frame counts as voiced when $1 - d'(\tau^\ast) \ge 0.82$ for a lag $\tau^\ast$ between 80 and 400 Hz.
3. **Mouth motion** from the camera. Rain cannot open your mouth.

On synthetic tests, white noise and rain-like impulses opened the gate in **0 of 40** windows, while vowels from 90 to 220 Hz opened it in **40 of 40**.

**Head pointer.** MediaPipe Face Landmarker gives a head pose matrix. We map yaw and pitch to the canvas with a gentle gain ($\pm 22^\circ$ spans the full width), smooth it with the One Euro filter
$$
f_c = f_{c,\min} + \beta\,\lvert \dot{\hat{x}} \rvert ,
$$
and add a small leash so the pointer ignores the tiny jitter of a resting head.

**Mouth.** A personal nearest-centroid classifier is trained in a few milliseconds during calibration. It uses lip-gap geometry and mouth blendshapes, and it also records what *not* to react to: talking, smiling and looking down.

**Built with Kiro.** Kiro was the backbone of the process, not an afterthought:

- **Steering files** hold the product, tech, structure, privacy and evidence rules that every agent reads.
- **Spec mode** wrote and repeatedly revised the requirements, design and tasks as our understanding changed.
- **Custom Kiro agents** reviewed specs, architecture and code. Their verdicts, including several hard *blocks*, are kept as evidence.
- **Hooks** log every Kiro session into a ledger.
- A **local quality gate** only marks a task done when its tests pass, its changes stay inside the files it owns, and Kiro's code review agrees.

Around Kiro, a small team of AI agents from different model families researched, debated and cross-checked each other before we committed to a design.

<!-- TODO before submitting: add final numbers from the product build (gate verdicts, owner acceptance test, latency) -->

## Challenges we ran into

- **The original idea hurt.** Sustained vowels made us hoarse in minutes. We had to redesign the interaction around the head, keep the voice for short commands, and add a silent mode.
- **Stopping is not choosing.** Our first rule selected a button whenever you paused. People pause to think and to breathe, so it misfired 10 times in 13. Now nothing is selected without an explicit "ah".
- **Rain.** Background noise kept the microphone gate open more than half the time. Voicing and mouth checks fixed what loudness could not.
- **Turning your head means you can't see the screen.** Absolute head pointing forced big turns. The lock-and-continue clutch came straight out of that frustration.
- **Privacy surprise.** The face-tracking library quietly posts usage statistics to a remote server, and there is no switch to turn it off. We self-host it and patch the logger out, and our tests count network requests.
- **Keeping it honest.** Several of our own early ideas turned out to already exist. We learned to treat existing work as a baseline to improve, not a reason to stop.

## Accomplishments that we're proud of

- A browser-only, privacy-first revival of a research system that otherwise survives only in papers.
- An interaction model shaped by real failures: a hoarse throat, misfires and rain, not by guesses.
- A process where specs, reviews and tests are evidence, not decoration.

## What we learned

- **Accuracy is not usability.** A 99% classifier can still be unusable if it tires the person using it.
- **Every modality has a cost.** Voice costs your throat, head movement costs your neck, and holding still costs your attention. Good design spreads the cost across channels.
- **Old research is full of answers.** Clutching, pointer transfer functions and pitch detection were solved decades ago. Our job was to rediscover them and make them work together.
- **Write it down first.** Spec-driven development with Kiro let us change direction several times in a few days without losing track of why.

## What's next for Ghostbrush

- Testing with people who actually draw this way, starting with users of existing head-tracking tools.
- More tools (freehand strokes with safe pen lifts, shape snapping) and a Fitts' law benchmark, so we can compare with the original 2009 study.
- Letting each person choose their own sounds and gestures, because every body is different.
