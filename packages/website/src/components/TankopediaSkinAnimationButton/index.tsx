import { PauseIcon, PlayIcon } from "@radix-ui/react-icons";
import { useCallback } from "react";
import { useAbsoluteDisplay } from "../../hooks/useAbsoluteDisplay";
import { hasSkinAnimations, SkinLoader } from "../../hooks/useSkin";
import { useStrings } from "../../hooks/useStrings";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaDisplay } from "../../stores/tankopediaPersistent/constants";
import { IconButton } from "../IconButton";
import { Tooltip } from "../Tooltip";

export function TankopediaSkinAnimationButton() {
  const strings = useStrings();
  const tankId = Tankopedia.use((state) => state.protagonist.tank);
  const isModelDisplay = useAbsoluteDisplay(TankopediaDisplay.Model);
  const skin = Tankopedia.use((state) => state.loaders.skin.loaded);
  const attachment = Tankopedia.use((state) => state.loaders.attachment.loaded);
  const playing = Tankopedia.use((state) => state.animate);

  const toggle = useCallback(() => {
    Tankopedia.mutate((draft) => {
      draft.animate = !draft.animate;
    });
  }, []);

  if (
    !isModelDisplay ||
    (!hasSkinAnimations(tankId, SkinLoader.Skin, skin) &&
      !hasSkinAnimations(tankId, SkinLoader.Attachment, attachment))
  ) {
    return null;
  }

  return (
    <Tooltip
      tooltip={
        playing
          ? strings.tanks.skin_switcher.pause_animations
          : strings.tanks.skin_switcher.play_animations
      }
    >
      <IconButton color="gray" variant="soft" highContrast onClick={toggle}>
        {playing ? <PauseIcon /> : <PlayIcon />}
      </IconButton>
    </Tooltip>
  );
}
