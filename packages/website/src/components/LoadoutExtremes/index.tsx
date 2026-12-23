import { MinusCircledIcon, PlusCircledIcon } from "@radix-ui/react-icons";
import { IconButton } from "../IconButton";

interface LoadoutExtremesProps {
  onStock: () => void;
  onMaximize: () => void;
}

export function LoadoutExtremes({ onStock, onMaximize }: LoadoutExtremesProps) {
  return (
    <>
      <IconButton
        highContrast
        color="gray"
        size="minor"
        variant="ghost"
        onClick={onStock}
      >
        <MinusCircledIcon />
      </IconButton>

      <IconButton
        highContrast
        color="gray"
        size="minor"
        variant="ghost"
        onClick={onMaximize}
      >
        <PlusCircledIcon />
      </IconButton>
    </>
  );
}
