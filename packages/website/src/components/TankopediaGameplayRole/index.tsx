import { InfoCircledIcon } from "@radix-ui/react-icons";
import { api } from "../../api/dynamic";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Dialog } from "../Dialog";
import { GameplayRoleIcon } from "../GameplayRoleIcon";
import { TankopediaGameplayTags } from "../TankopediaGameplayTags";
import { Text } from "../Text";
import styles from "./index.module.css";

interface TankopediaGameplayRoleProps {
  id: number;
}

const [gameDefinitions, tanks] = await Promise.all([api.game(), api.tanks()]);

export const TankopediaGameplayRole = withErrorWrapper(
  withLocale<TankopediaGameplayRoleProps>(Content),
);

function Content({ id }: TankopediaGameplayRoleProps) {
  const strings = useStrings();
  const unwrap = useUnwrapper();

  const tank = tanks.tanks[id];

  if (tank.gameplay_role === undefined) return null;

  const role = gameDefinitions.gameplay_roles.find(
    (candidate) => candidate.id === tank.gameplay_role,
  )!;

  const name = unwrap(role.name!);
  const icon = (
    <GameplayRoleIcon gameplayRole={role.id} className={styles.icon} />
  );

  return (
    <div className={styles.role}>
      <Dialog.Root>
        <Dialog.Trigger asChild>
          <button className={styles.card}>
            {icon}

            <span className={styles.label}>
              <Text size="minor" lowContrast>
                {strings.tanks.gameplay_role.title}
              </Text>
              <Text weight="medium">{name}</Text>
            </span>

            <InfoCircledIcon className={styles.info} />
          </button>
        </Dialog.Trigger>

        <Dialog.Portal>
          <Dialog.Overlay>
            <Dialog.Content data-size="minor">
              <div className={styles.header}>
                {icon}

                <span className={styles.label}>
                  <Text size="minor" lowContrast>
                    {strings.tanks.gameplay_role.title}
                  </Text>
                  <Dialog.Title>{name}</Dialog.Title>
                </span>
              </div>

              <TankopediaGameplayTags tags={tank.gameplay_tags} />

              <Dialog.Description>
                {unwrap(role.description!)}
              </Dialog.Description>

              <div className={styles.recommendations}>
                <Text weight="medium">
                  {strings.tanks.gameplay_role.recommendations}
                </Text>

                <ul className={styles.list}>
                  {unwrap(role.recommendations!)
                    .split("\n")
                    .map((recommendation) => (
                      <li key={recommendation} className={styles.item}>
                        <Text lowContrast>{recommendation}</Text>
                      </li>
                    ))}
                </ul>
              </div>

              <Dialog.CloseButton />
            </Dialog.Content>
          </Dialog.Overlay>
        </Dialog.Portal>
      </Dialog.Root>

      <TankopediaGameplayTags tags={tank.gameplay_tags} />
    </div>
  );
}
