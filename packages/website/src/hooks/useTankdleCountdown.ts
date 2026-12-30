import { useEffect, useState } from "react";
import { TANKDLE_DAY_MS } from "../config/tankdle";
import { syncTankdleDay } from "../core/blitzkit/syncTankdleDay";

function untilNextDay() {
  return TANKDLE_DAY_MS - (Date.now() % TANKDLE_DAY_MS);
}

// ticks every second to the next UTC midnight, and starts the new game when
// it arrives
export function useTankdleCountdown() {
  const [remaining, setRemaining] = useState(untilNextDay);

  useEffect(() => {
    const interval = setInterval(() => {
      syncTankdleDay();
      setRemaining(untilNextDay());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const seconds = Math.floor(remaining / 1000);
  const [hours, minutes, rest] = [
    Math.floor(seconds / 3600),
    Math.floor((seconds % 3600) / 60),
    seconds % 60,
  ].map((part) => `${part}`.padStart(2, "0"));

  return `${hours}:${minutes}:${rest}`;
}
