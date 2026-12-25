import type { ReactNode } from "react";
import { ErrorBoundary, getErrorMessage } from "react-error-boundary";

interface Props {
  children: ReactNode;
}

export function ErrorWrapper({ children }: Props) {
  return (
    <ErrorBoundary fallback={null} onError={handleError}>
      {children}
    </ErrorBoundary>
  );
}

// Writes into CrashScreen.astro, which every layout renders once
function handleError(error: unknown) {
  const crashScreen = document.getElementById("crash-screen")!;

  if (crashScreen.dataset.crashed === "true") return;

  const message = getErrorMessage(error) ?? "No error message";
  const body = error instanceof Error ? (error.stack ?? message) : message;

  document.getElementById("crash-screen-error")!.textContent = body;
  crashScreen.dataset.crashed = "true";
}
