import { alias } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n";
import type { TankDefinition } from "@blitzkit/protos";
import { CheckIcon, ExternalLinkIcon, Share1Icon } from "@radix-ui/react-icons";
import { times } from "lodash-es";
import { useRef, useState } from "react";
import { TANKDLE_CLUES, TANKDLE_MAX_GUESSES } from "../../config/tankdle";
import { renderTankdleImage } from "../../core/blitzkit/renderTankdleImage";
import { tankdleMatrix, tankdleNumber } from "../../core/blitzkit/tankdle";
import { useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { useTankdleCountdown } from "../../hooks/useTankdleCountdown";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Button } from "../Button";
import { LazyImage } from "../LazyImage";
import { LinkI18n } from "../LinkI18n";
import { Text } from "../Text";
import styles from "./index.module.css";

const COPIED_DURATION = 2000;

interface TankdleResultProps {
  day: number;
  target: TankDefinition;
  guesses: number[];
  correct: boolean;
}

export function TankdleResult({
  day,
  target,
  guesses,
  correct,
}: TankdleResultProps) {
  const strings = useStrings();
  const locale = useLocale();
  const unwrap = useUnwrapper();
  const countdown = useTankdleCountdown();
  const [copied, setCopied] = useState(false);

  const container = useRef<HTMLDivElement>(null);

  const name = unwrap(target.name!);
  const matrix = tankdleMatrix(guesses, target.id);
  const icon = alias("api", `tanks/${target.id}/icons/big.webp`);
  const heading = correct
    ? literals(
        strings.tankdle[guesses.length === 1 ? "correct_single" : "correct"],
        { count: guesses.length },
      )
    : literals(strings.tankdle.answer, { tank: name });
  const subheading = correct ? name : undefined;

  async function share() {
    const title = literals(strings.tankdle.share_title, {
      number: tankdleNumber(day),
      score: correct ? guesses.length : "X",
      max: TANKDLE_MAX_GUESSES,
    });
    const url = `${window.location.host}${window.location.pathname}`;

    const blob = await renderTankdleImage({
      element: container.current!,
      icon,
      heading,
      win: correct,
      subheading,
      matrix,
      rows: TANKDLE_MAX_GUESSES,
      columns: TANKDLE_CLUES.length,
      footer: [title, url],
    });
    const file = new File([blob], `tankdle-${tankdleNumber(day)}.png`, {
      type: "image/png",
    });

    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          text: `${title}\n${window.location.href}`,
        });
      } catch (error) {
        // closing the share sheet isn't a failure
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          throw error;
        }
      }

      return;
    }

    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);

    setCopied(true);
    setTimeout(() => setCopied(false), COPIED_DURATION);
  }

  return (
    <div ref={container} className={styles.result}>
      <LazyImage className={styles.icon} src={icon} alt="" />

      <div className={styles.heading}>
        <Text size="major" weight="bold" color={correct ? "green" : undefined}>
          {heading}
        </Text>
        {subheading !== undefined && <Text>{subheading}</Text>}
      </div>

      <div className={styles.matrix}>
        {times(TANKDLE_MAX_GUESSES, (rowIndex) => (
          <div key={rowIndex} className={styles.row}>
            {times(TANKDLE_CLUES.length, (index) => (
              <span
                key={index}
                className={styles.square}
                data-result={matrix[rowIndex]?.[index]}
              />
            ))}
          </div>
        ))}
      </div>

      <Text lowContrast>
        {literals(strings.tankdle.next, { time: countdown })}
      </Text>

      <div className={styles.actions}>
        <Button onClick={share}>
          {copied
            ? strings.website.common.copy_button.copied
            : strings.tier_list.share}
          {copied ? <CheckIcon /> : <Share1Icon />}
        </Button>

        <Button asChild variant="surface" color="gray">
          <LinkI18n
            locale={locale}
            href={`/tanks/${target.slug}`}
            underline="never"
            color="gray"
            highContrast
          >
            {strings.tankdle.view_tank}
            <ExternalLinkIcon />
          </LinkI18n>
        </Button>
      </div>
    </div>
  );
}
