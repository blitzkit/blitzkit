import { jadeDark, tomatoDark } from "@radix-ui/colors";
import { Guess, GuessState } from "../../stores/guess";
import { CanvasControl } from "../CanvasControl";
import { Lighting } from "../Lighting";
import { ModelTransformSmoother } from "../ModelTransformSmoother";
import { SceneProps } from "../SceneProps";
import { SmartCanvas } from "../SmartCanvas";
import { TankModel } from "../TankModel";

export function GuessRenderer() {
  const guessState = Guess.use((state) => state.guessState);
  const helpingReveal = Guess.use((state) => state.helpingReveal);
  const advancing = Guess.use((state) => state.advancing);
  const isRevealed =
    (helpingReveal || guessState !== GuessState.NotGuessed) && !advancing;

  const groundColor =
    guessState === GuessState.Correct
      ? jadeDark.jade6
      : guessState === GuessState.Incorrect
        ? tomatoDark.tomato6
        : undefined;

  return (
    <SmartCanvas camera={{ position: [-5, 5, -5] }}>
      <ModelTransformSmoother />
      <SceneProps color={groundColor} />
      <CanvasControl zoomable={false} />
      <Lighting hidden={!isRevealed} />
      <TankModel silhouette={!advancing} />
    </SmartCanvas>
  );
}
