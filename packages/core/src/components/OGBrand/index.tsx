import { mauveDark } from "@radix-ui/colors";
import { Logo } from "../../icons/Logo";

export interface OGBrandProps {
  name: string;
  section?: string;
}

// TODO: bridge spaces, font sizes, etc. across OG's and BaseStyles using enum
export function OGBrand({ name, section }: OGBrandProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          fontSize: 48,
          fontWeight: 700,
          lineHeight: 1,
          color: mauveDark.mauve12,
        }}
      >
        <Logo width={48} height={48} />

        <span>{name}</span>
      </div>

      {section !== undefined && (
        <span style={{ fontSize: 34, lineHeight: 1, color: mauveDark.mauve11 }}>
          {section}
        </span>
      )}
    </div>
  );
}
