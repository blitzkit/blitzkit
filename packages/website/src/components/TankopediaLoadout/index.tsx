import { api } from "../../api/dynamic";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { Tankopedia } from "../../stores/tankopedia";
import { ScrollerOrientation } from "../Scroller";
import { ScrollerCurtains } from "../ScrollerCurtains";
import { TankopediaLoadoutSections } from "../TankopediaLoadoutSections";
import styles from "./index.module.css";

const tanks = await api.tanks();

interface TankopediaLoadoutProps {
  id: number;
}

export const TankopediaLoadout = withErrorWrapper(
  withLocale<TankopediaLoadoutProps>(Content),
);

function Content({ id }: TankopediaLoadoutProps) {
  Tankopedia.useInitialization(() => tanks.tanks[id], import.meta.env.SSR);

  return (
    <div className={styles.loadout}>
      <ScrollerCurtains orientation={ScrollerOrientation.Vertical} />
      <TankopediaLoadoutSections />
    </div>
  );
}
