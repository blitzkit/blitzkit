import { Soapstone } from "soapstone";
import { GuessState } from "./guess";

export interface Tankle {
  tank: number;
  guesses: number[];
  guessState: GuessState;
  totalGuesses: number;
  correctGuesses: number;
  streak: number;
}

export const Tankle = new Soapstone<Tankle, number>((tank) => ({
  tank,
  guesses: [],
  guessState: GuessState.NotGuessed,
  totalGuesses: 0,
  correctGuesses: 0,
  streak: 0,
}));
