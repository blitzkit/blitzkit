import { MAP_CONTROL_TIPS } from "../../config/maps";
import { useStrings } from "../../hooks/useStrings";
import { Maps, MapView } from "../../stores/maps";
import { Card } from "../Card";
import { Text } from "../Text";
import styles from "./index.module.css";

export function MapSandboxControlTips() {
  const strings = useStrings();

  const visible = Maps.use(
    (state) => state.disturbed && state.view === MapView.Map,
  );

  return (
    <div className={styles.tips} data-visible={visible}>
      <Card className={styles.card}>
        {MAP_CONTROL_TIPS.map(({ keys, input, action }) => (
          <div className={styles.tip} key={action}>
            {keys?.map((key) => (
              <kbd className={styles.key} key={key}>
                {key}
              </kbd>
            ))}

            {input !== undefined && (
              <kbd className={styles.key}>{strings.maps.inputs[input]}</kbd>
            )}

            <Text size="minor" lowContrast>
              {strings.maps.tips[action]}
            </Text>
          </div>
        ))}
      </Card>
    </div>
  );
}
