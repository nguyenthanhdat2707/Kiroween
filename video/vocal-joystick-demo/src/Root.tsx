import { CinematicCompositions } from "./cinematic";
import { MyComposition } from "./Composition";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <CinematicCompositions />
    </>
  );
};
