import { TOOL_GROUPS, TOOLS, type Tool } from "../../config/tools";
import { withLocale } from "../../hocs/withLocale";
import { useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { BendingChevronIcon } from "../BendingChevronIcon";
import { Dialog } from "../Dialog";
import { LinkI18nWrapper } from "../LinkI18nWrapper";
import { NavbarSmallToolLogo } from "../NavbarSmallToolLogo";
import { Text } from "../Text";
import styles from "./index.module.css";

interface NavbarSmallToolsProps {
  tool: Tool;
}

// TODO: restore filtering out empty groups after testing
const groups = [
  [TOOLS.home],
  ...TOOL_GROUPS.map((group) => group.tools.map((id) => TOOLS[id])),
];

export const NavbarSmallTools = withLocale(
  ({ tool }: NavbarSmallToolsProps) => {
    const locale = useLocale();
    const strings = useStrings();

    return (
      <Dialog.Root>
        <Dialog.Trigger className={styles.trigger}>
          {tool.id !== "home" && (
            <NavbarSmallToolLogo tool={tool} className={styles.logo} />
          )}

          <Text>{strings.tools[tool.id as keyof typeof strings.tools]}</Text>

          <BendingChevronIcon className={styles.chevron} />
        </Dialog.Trigger>

        <Dialog.Portal>
          <Dialog.Overlay>
            <Dialog.Content data-size="minor">
              <Dialog.Body className={styles.groups}>
                {groups.map((group) => (
                  <div key={group[0].id} className={styles.group}>
                    {group.map((tool) => (
                      <LinkI18nWrapper
                        key={tool.id}
                        locale={locale}
                        href={`/${tool.slug ?? tool.id}`}
                      >
                        <div className={styles.tool}>
                          <NavbarSmallToolLogo
                            tool={tool}
                            className={styles.logo}
                          />

                          <Text>
                            {
                              strings.tools[
                                tool.id as keyof typeof strings.tools
                              ]
                            }
                          </Text>
                        </div>
                      </LinkI18nWrapper>
                    ))}
                  </div>
                ))}
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Overlay>
        </Dialog.Portal>
      </Dialog.Root>
    );
  },
);
