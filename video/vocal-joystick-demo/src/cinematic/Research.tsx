import { Interactive, useCurrentFrame } from "remotion";
import { Surface, Stroke } from "./Shared";
import { ease, theme, timing } from "./theme";
export const Research = () => {
  const f = useCurrentFrame();
  const paper = ease(f, 0, 28) * (1 - ease(f, 118, 170));
  const old =
    ease(f, timing.researchIn, 48) * (1 - ease(f, 112, timing.researchOut));
  return (
    <Surface paper={paper * 0.92}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: paper * 0.23,
          background:
            "linear-gradient(118deg, transparent 28%, #625a46 29%, transparent 52%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: old,
          color: "#272821",
        }}
      >
        <Interactive.Div
          name="Historical title"
          style={{
            position: "absolute",
            left: 290,
            top: 265,
            fontSize: 78,
            letterSpacing: -2,
          }}
        >
          2005 — Vocal Joystick
        </Interactive.Div>
        <Interactive.Div
          name="Research institution"
          style={{
            position: "absolute",
            left: 295,
            top: 389,
            fontFamily: theme.sans,
            fontSize: 28,
            letterSpacing: 3,
          }}
        >
          University of Washington
        </Interactive.Div>
      </div>
      <Stroke progress={ease(f, 16, 220, 0.66, 0.76)} />
      <Interactive.Div
        name="Modern reinterpretation"
        style={{
          position: "absolute",
          left: 290,
          top: 265,
          fontSize: 72,
          lineHeight: 1.25,
          letterSpacing: -1.5,
          opacity: ease(f, timing.modernIn, 180) * (1 - ease(f, 221, 240)),
        }}
      >
        2026 — Reimagined
        <br />
        for the web
      </Interactive.Div>
    </Surface>
  );
};
