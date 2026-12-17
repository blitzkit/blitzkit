import { blackA, mauveDark } from "@radix-ui/colors";
import type { ReactNode } from "react";
import { OPEN_GRAPH_HEIGHT, OPEN_GRAPH_WIDTH } from "../../config/openGraph";
import { Logo } from "../../icons/Logo";
import { OGBrand, type OGBrandProps } from "../OGBrand";

export interface OGCardBackground {
  image: string;
  fade: OGCardFade;
}

interface OGCardProps {
  background: OGCardBackground | null;
  brand: OGBrandProps | null;
  title: string;
  titleColor: string;
  titleLogo: boolean;
  // positioned by the caller anywhere on the card, behind the text
  art?: ReactNode;
  children: ReactNode;
}

const TITLE_LONG = 14;

export enum OGCardFade {
  RevealRight,
  RevealLeft,
}

const FADES = new Map([
  [
    OGCardFade.RevealRight,
    `linear-gradient(90deg, ${blackA.blackA12} 0%, ${blackA.blackA10} 45%, ${blackA.blackA4} 100%)`,
  ],
  [
    OGCardFade.RevealLeft,
    `linear-gradient(90deg, ${blackA.blackA8}, ${blackA.blackA12})`,
  ],
]);

export function OGCard({
  background,
  brand,
  title,
  titleColor,
  titleLogo,
  art,
  children,
}: OGCardProps) {
  const titleSize = title.length > TITLE_LONG ? 72 : 104;

  return (
    <div
      style={{
        width: OPEN_GRAPH_WIDTH,
        height: OPEN_GRAPH_HEIGHT,
        display: "flex",
        position: "relative",
        backgroundColor: mauveDark.mauve1,
        fontFamily: "Roboto",
        overflow: "hidden",
      }}
    >
      {background !== null && (
        <img
          src={background.image}
          width={OPEN_GRAPH_WIDTH}
          height={OPEN_GRAPH_HEIGHT}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            objectFit: "cover",
            objectPosition: "center",
          }}
        />
      )}

      {background !== null && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: OPEN_GRAPH_WIDTH,
            height: OPEN_GRAPH_HEIGHT,
            display: "flex",
            backgroundImage: FADES.get(background.fade),
          }}
        />
      )}

      {art}

      <div
        style={{
          position: "relative",
          width: OPEN_GRAPH_WIDTH,
          height: OPEN_GRAPH_HEIGHT,
          padding: 72,
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {brand !== null && <OGBrand {...brand} />}

        <div
          style={{
            marginTop: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          <div
            style={{
              maxWidth: 760,
              display: "flex",
              alignItems: "center",
              gap: 28,
              fontSize: titleSize,
              fontWeight: 900,
              lineHeight: 1,
              color: titleColor,
            }}
          >
            {titleLogo && <Logo width={titleSize} height={titleSize} />}

            <span>{title}</span>
          </div>

          <div
            style={{
              maxWidth: 760,
              display: "flex",
              fontSize: 34,
              lineHeight: 1.35,
              color: mauveDark.mauve11,
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
