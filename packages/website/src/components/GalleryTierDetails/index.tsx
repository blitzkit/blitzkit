import type { GalleryItem } from "@blitzkit/protos";
import { DownloadIcon } from "@radix-ui/react-icons";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { CurrencyAmount } from "../CurrencyAmount";
import { IconButton } from "../IconButton";
import { Text } from "../Text";
import styles from "./index.module.css";

interface GalleryTierDetailsProps {
  item: GalleryItem;
  showTitle: boolean;
  // Downloaded by the button
  src: string;
  fallbackDescription?: string;
}

export function GalleryTierDetails({
  item,
  showTitle,
  src,
  fallbackDescription,
}: GalleryTierDetailsProps) {
  const strings = useStrings();
  const unwrap = useUnwrapper();
  const title =
    showTitle && item.title !== undefined ? unwrap(item.title) : undefined;
  const description = item.description && unwrap(item.description);
  const obtaining = item.obtaining && unwrap(item.obtaining);

  return (
    <>
      <div className={styles.details}>
        {title !== undefined && <Text weight="bold">{title}</Text>}

        {description !== undefined && <Text>{description}</Text>}

        {description === undefined &&
          obtaining === undefined &&
          fallbackDescription !== undefined && (
            <Text lowContrast>{fallbackDescription}</Text>
          )}

        {obtaining !== undefined && (
          <Text>
            <Text lowContrast>{strings.gallery.how_to_obtain}</Text> {obtaining}
          </Text>
        )}

        {item.sell_prices.length > 0 && (
          <div className={styles.compensation}>
            <Text lowContrast>{strings.gallery.compensation}</Text>

            {item.sell_prices.map((currency) => (
              <CurrencyAmount key={currency.name} currency={currency} />
            ))}
          </div>
        )}
      </div>

      <IconButton variant="soft" color="gray" highContrast asChild>
        <a href={src} download target="_blank">
          <DownloadIcon />
        </a>
      </IconButton>
    </>
  );
}
