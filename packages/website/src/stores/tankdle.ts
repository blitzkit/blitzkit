import { Soapstone } from "soapstone";
import { GuessState } from "./guess";

export interface Tankdle {
  // days since the epoch (UTC) the tank and guesses belong to
  day: number;
  tank: number;
  guesses: number[];
  guessState: GuessState;
  totalGuesses: number;
  correctGuesses: number;
  streak: number;
}

export const TANKDLE_PERSISTENCE = "tankdle-1";

export const Tankdle = new Soapstone<Tankdle, { day: number; tank: number }>(
  ({ day, tank }) => ({
    day,
    tank,
    guesses: [],
    guessState: GuessState.NotGuessed,
    totalGuesses: 0,
    correctGuesses: 0,
    streak: 0,
  }),
  TANKDLE_PERSISTENCE,
);
