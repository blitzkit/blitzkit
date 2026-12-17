import { useEffect, useMemo, useRef } from "react";

// The last committed value before the current one, held across renders that
// don't change it
export function usePrevious<Type>(value: Type) {
  const committed = useRef(value);
  const previous = useMemo(() => committed.current, [value]);

  useEffect(() => {
    committed.current = value;
  }, [value]);

  return previous;
}
