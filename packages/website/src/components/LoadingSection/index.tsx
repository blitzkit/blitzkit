import { classNames } from "../../ui/classNames";
import { Section } from "../Section";
import { Spinner } from "../Spinner";
import { Text } from "../Text";
import styles from "./index.module.css";

interface LoadingSectionProps {
  label: string;
  className?: string;
}

// Stands in for a tool's stored state while it loads, taking the leftover page height
export function LoadingSection({ label, className }: LoadingSectionProps) {
  return (
    <Section className={classNames(styles.loading, className)}>
      <Spinner />
      <Text lowContrast>{label}</Text>
    </Section>
  );
}
