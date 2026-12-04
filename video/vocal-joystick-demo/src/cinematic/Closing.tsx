import {
  AbsoluteFill,
  Img,
  Interactive,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Surface, Stroke } from "./Shared";
import { ease, theme, timing } from "./theme";
export type ArtworkProps = { artworkSrc?: string };
export const Closing = ({ artworkSrc = "" }: ArtworkProps) => {
  const f = useCurrentFrame();
  return (
    <Surface>
      <AbsoluteFill
        style={{
          opacity: ease(f, 0, 55),
          background:
            "radial-gradient(ellipse at 72% 22%, rgba(214,185,134,.13), transparent 53%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 1082,
          top: 206,
          width: 530,
          height: 594,
          opacity: ease(f, 0, 45),
          transform: `perspective(2400px) rotateY(-5deg) scale(${ease(f, 0, 110, 1.025, 1)})`,
          boxShadow:
            "17px 24px 28px #0008, 38px 48px 66px #0005, -2px -2px 2px #b6a07a33",
          padding: 16,
          background:
            "linear-gradient(130deg,#74614a,#27241e 33%,#534939 70%,#211f1a)",
          border: "1px solid #a48a5b66",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            boxSizing: "border-box",
            border: "2px solid #110f0d",
            padding: 35,
            background: "linear-gradient(125deg,#c5bdaa,#8e887a)",
            boxShadow: "inset 4px 6px 12px #0006",
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              overflow: "hidden",
              background: "linear-gradient(135deg,#252621,#1b1d19)",
              boxShadow: "inset 3px 4px 8px #0009",
            }}
          >
            {artworkSrc ? (
              <Img
                src={staticFile(artworkSrc)}
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            ) : null}
          </div>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 1 - ease(f, 66, 104),
        }}
      >
        <Stroke progress={ease(f, 0, 58, 0.76, 0.79)} />
      </div>
      <Interactive.Div
        name="Closing thought"
        style={{
          position: "absolute",
          left: 250,
          top: 365,
          width: 720,
          fontSize: 78,
          lineHeight: 1.18,
          letterSpacing: -2,
          opacity: ease(f, timing.closingText, 133),
        }}
      >
        Every line,
        <br />I chose.
      </Interactive.Div>
      <Interactive.Div
        name="Project name"
        style={{
          position: "absolute",
          left: 255,
          top: 630,
          fontFamily: theme.sans,
          fontSize: 25,
          letterSpacing: 5,
          opacity: ease(f, timing.nameIn, 185),
        }}
      >
        VOCAL JOYSTICK WEB
      </Interactive.Div>
      <AbsoluteFill
        style={{ background: "#000", opacity: ease(f, timing.fadeOut, 239) }}
      />
    </Surface>
  );
};
