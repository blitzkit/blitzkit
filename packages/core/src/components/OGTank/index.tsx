import { TankType } from "@blitzkit/protos";
import { amberDark, blueDark, mauveDark } from "@radix-ui/colors";
import { CaretRightIcon } from "@radix-ui/react-icons";
import {
  OPEN_GRAPH_TANK_ICON_HEIGHT,
  OPEN_GRAPH_TANK_ICON_WIDTH,
} from "../../config/openGraph";
import { OGCard, OGCardFade } from "../OGCard";

export interface OGTankProps {
  name: string;
  section: string;
  wallpaper: string;
  icon: string;
  tankName: string;
  tankType: TankType;
  path: string[];
}

const TYPE_COLORS = new Map([
  [TankType.TANK_TYPE_PREMIUM, amberDark.amber9],
  [TankType.TANK_TYPE_COLLECTOR, blueDark.blue10],
]);

export function OGTank({
  name,
  section,
  wallpaper,
  icon,
  tankName,
  tankType,
  path,
}: OGTankProps) {
  return (
    <OGCard
      background={{
        image: wallpaper,
        fade: OGCardFade.RevealLeft,
      }}
      brand={{ name, section }}
      title={tankName}
      titleColor={TYPE_COLORS.get(tankType) ?? mauveDark.mauve12}
      titleLogo={false}
      art={
        <img
          src={icon}
          width={OPEN_GRAPH_TANK_ICON_WIDTH}
          height={OPEN_GRAPH_TANK_ICON_HEIGHT}
          style={{
            position: "absolute",
            right: 0,
            top: "50%",
            transform: "translateY(-50%)",
            objectFit: "contain",
          }}
        />
      }
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {path.map((segment, index) => (
          <div
            key={segment}
            style={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            {index > 0 && <CaretRightIcon width={34} height={34} />}

            <span>{segment}</span>
          </div>
        ))}
      </div>
    </OGCard>
  );
}
