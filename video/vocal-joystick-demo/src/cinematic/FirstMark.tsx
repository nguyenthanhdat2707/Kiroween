import { AbsoluteFill, Interactive, useCurrentFrame } from "remotion";
import { Surface, Stroke } from "./Shared";
import { ease, timing } from "./theme";
export const FirstMark = () => {
  const f = useCurrentFrame();
  return (
    <Surface light={ease(f, 8, 90)}>
      <Stroke progress={ease(f, timing.markStart, timing.markEnd, 0, 0.66)} />
      <Interactive.Div
        name="Opening sentence"
        style={{
          position: "absolute",
          left: 290,
          top: 262,
          fontSize: 65,
          lineHeight: 1.25,
          letterSpacing: -1.4,
          opacity:
            ease(f, timing.firstTextIn, 116) *
            (1 - ease(f, timing.firstTextOut, 180)),
        }}
      >
        There is more than one way
        <br />
        to make a mark.
      </Interactive.Div>
      <AbsoluteFill
        style={{ background: "#000", opacity: 1 - ease(f, 0, 45) }}
      />
    </Surface>
  );
};
