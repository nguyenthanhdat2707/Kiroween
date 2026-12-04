import { useEffect, useState, type ReactNode } from "react";
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  cancelRender,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { theme, strokePath } from "./theme";
export const Surface = ({
  children,
  light = 1,
  paper = 0,
}: {
  children?: ReactNode;
  light?: number;
  paper?: number;
}) => {
  const f = useCurrentFrame();
  const [handle] = useState(() => delayRender("Local cinematic fonts"));
  useEffect(() => {
    Promise.all([
      new FontFace(
        "FilmSerif",
        `url(${staticFile("cinematic/fonts/NotoSerifDisplay-Light.ttf")})`,
      ).load(),
      new FontFace(
        "FilmSans",
        `url(${staticFile("cinematic/fonts/AdwaitaSans-Regular.ttf")})`,
      ).load(),
    ])
      .then((fonts) => {
        fonts.forEach((font) => document.fonts.add(font));
        continueRender(handle);
      })
      .catch(cancelRender);
  }, [handle]);
  return (
    <AbsoluteFill
      style={{
        background: theme.black,
        color: theme.ivory,
        fontFamily: theme.serif,
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          opacity: light,
          background:
            "radial-gradient(ellipse at 45% 33%, #38362d 0%, #1c1d19 40%, #101110 77%)",
        }}
      />
      <AbsoluteFill style={{ background: theme.ivory, opacity: paper }} />
      <svg
        width="1920"
        height="1080"
        style={{
          position: "absolute",
          opacity: 0.16,
          mixBlendMode: "soft-light",
        }}
      >
        <filter id="surface">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".6"
            numOctaves="3"
            seed="41"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#surface)" />
      </svg>
      {children}
      <svg
        width="1920"
        height="1080"
        style={{
          position: "absolute",
          pointerEvents: "none",
          opacity: 0.045,
          mixBlendMode: "screen",
        }}
      >
        <filter id="grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".82"
            numOctaves="1"
            seed={1 + (Math.floor(f / 3) % 17)}
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(ellipse at 50% 45%, transparent 40%, rgba(0,0,0,.42) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};
export const Stroke = ({
  progress = 1,
  opacity = 1,
}: {
  progress?: number;
  opacity?: number;
}) => (
  <svg
    viewBox="0 0 1920 1080"
    style={{ position: "absolute", width: "100%", height: "100%", opacity }}
  >
    <defs>
      <filter id="ink-edge" x="-2%" y="-5%" width="104%" height="110%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency=".045 .11"
          numOctaves="2"
          seed="8"
          result="rough"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="rough"
          scale="1.5"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
      <linearGradient id="pigment">
        <stop stopColor="#896033" />
        <stop offset=".45" stopColor="#d9ac6a" />
        <stop offset="1" stopColor={theme.amber} />
      </linearGradient>
    </defs>
    <path
      d={strokePath}
      filter="url(#ink-edge)"
      fill="none"
      stroke="url(#pigment)"
      strokeWidth="4"
      strokeLinecap="round"
      pathLength="1"
      strokeDasharray="1"
      strokeDashoffset={1 - progress}
    />
    <path
      d={strokePath}
      fill="none"
      stroke="#e8c58b"
      strokeOpacity=".2"
      strokeWidth="1"
      strokeLinecap="round"
      pathLength="1"
      strokeDasharray="1"
      strokeDashoffset={1 - progress}
    />
  </svg>
);
