import { literals } from "@blitzkit/i18n/src/literals";
import { Html } from "@react-three/drei";
import { radToDeg } from "three/src/math/MathUtils.js";
import { LocaleProvider, useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { App } from "../../stores/app";
import { Tankopedia } from "../../stores/tankopedia";
import { Card } from "../Card";
import { Code } from "../Code";
import { ArmorPlateEditor } from "../ArmorPlateEditor";
import { layerTypeNames } from "../ShotCard";
import { ArmorType } from "../SpacedArmorScene";
import { Text } from "../Text";
import styles from "./index.module.css";

export function ArmorPlateDisplay() {
  const highlightArmor = Tankopedia.use((state) => state.highlightArmor);
  const developerMode = App.useDeferred((state) => state.developerMode, false);
  const locale = useLocale();
  const strings = useStrings();

  if (highlightArmor === undefined) return null;

  return (
    <group position={highlightArmor.point}>
      <Html
        center
        style={{ pointerEvents: highlightArmor.editingPlate ? "auto" : "none" }}
      >
        <LocaleProvider locale={locale}>
          <Card className={styles.card} style={{ color: highlightArmor.color }}>
            {highlightArmor.editingPlate ? (
              <ArmorPlateEditor
                key={highlightArmor.name}
                name={highlightArmor.name}
                thickness={highlightArmor.thickness}
              />
            ) : (
              <div className={styles.info}>
                <div className={styles.title}>
                  <Text weight="bold" style={{ color: "inherit" }}>
                    {
                      strings.tanks.shot_card.element[
                        layerTypeNames[highlightArmor.type]
                      ]
                    }{" "}
                    {literals(strings.common.units.mm, {
                      value: highlightArmor.thickness.toFixed(0),
                    })}
                  </Text>

                  {highlightArmor.type !== ArmorType.External && (
                    <Text lowContrast>
                      {literals(strings.common.units.mm, {
                        value: highlightArmor.thicknessAngled.toFixed(0),
                      })}{" "}
                      {literals(strings.common.units.deg, {
                        value: radToDeg(highlightArmor.angle).toFixed(0),
                      })}
                    </Text>
                  )}
                </div>

                {developerMode && (
                  <Text lowContrast>
                    <b>DEV:</b> <Code lowContrast>{highlightArmor.name}</Code>
                  </Text>
                )}
              </div>
            )}
          </Card>
        </LocaleProvider>
      </Html>
    </group>
  );
}
