import { GuessState } from "../../stores/guess";
import { Tankdle } from "../../stores/tankdle";
import { dailyTankdleTank, tankdleDay } from "./tankdle";

// starts the new day's game once the saved one is from an earlier day
export function syncTankdleDay() {
  const day = tankdleDay();

  if (Tankdle.state.day === day) return;

  Tankdle.mutate((draft) => {
    // a lost game, an unfinished one or a skipped day all end the streak
    if (draft.day !== day - 1 || draft.guessState !== GuessState.Correct) {
      draft.streak = 0;
    }

    draft.day = day;
    draft.tank = dailyTankdleTank(day);
    draft.guesses = [];
    draft.guessState = GuessState.NotGuessed;
  });
}
