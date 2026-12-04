import { AbsoluteFill, Composition, Folder, Sequence } from "remotion";
import { FirstMark } from "./FirstMark";
import { Research } from "./Research";
import { Closing, type ArtworkProps } from "./Closing";
import { timing } from "./theme";
export const CinematicExperiment = ({ artworkSrc = "" }: ArtworkProps) => (
  <AbsoluteFill>
    <Sequence name="The First Mark" durationInFrames={timing.first}>
      <FirstMark />
    </Sequence>
    <Sequence
      name="Reimagined Research"
      from={timing.first}
      durationInFrames={timing.research}
    >
      <Research />
    </Sequence>
    <Sequence
      name="Every Line, I Chose"
      from={timing.first + timing.research}
      durationInFrames={timing.closing}
    >
      <Closing artworkSrc={artworkSrc} />
    </Sequence>
  </AbsoluteFill>
);
export const CinematicCompositions = () => (
  <Folder name="Cinematic-Experiment">
    <Composition
      id="CinematicExperiment"
      component={CinematicExperiment}
      width={1920}
      height={1080}
      fps={30}
      durationInFrames={timing.total}
      defaultProps={{ artworkSrc: "" }}
    />
    <Composition
      id="FirstMarkPreview"
      component={FirstMark}
      width={1920}
      height={1080}
      fps={30}
      durationInFrames={timing.first}
    />
    <Composition
      id="ResearchPreview"
      component={Research}
      width={1920}
      height={1080}
      fps={30}
      durationInFrames={timing.research}
    />
    <Composition
      id="ClosingPreview"
      component={Closing}
      width={1920}
      height={1080}
      fps={30}
      durationInFrames={timing.closing}
      defaultProps={{ artworkSrc: "" }}
    />
  </Folder>
);
