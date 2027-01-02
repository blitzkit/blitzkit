import { mauveDark } from "@radix-ui/colors";
import { OGCard, OGCardFade } from "@blitzkit/core/src/components/OGCard";

interface OGToolProps {
  banner: string;
  name: string;
  title: string | null;
  description: string;
}

export function OGTool({ banner, name, title, description }: OGToolProps) {
  return (
    <OGCard
      background={{
        image: banner,
        fade: OGCardFade.RevealRight,
      }}
      brand={title === null ? null : { name }}
      title={title ?? name}
      titleColor={mauveDark.mauve12}
      titleLogo={title === null}
    >
      <span>{description}</span>
    </OGCard>
  );
}
