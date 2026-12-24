import type { Difficulty } from "../types.ts";
import { MAJOR, type Section, type Song } from "./songs.ts";

export const ROUNDS = 8;
const FIRST_ROUND = 3;

export const CHOREO: Record<Difficulty, Pick<Song, "venue" | "bpm" | "par"> & { name: string; hearts: number }> = {
  rookie: { name: "Rookie", venue: 1, bpm: 92, hearts: 3, par: 1500 },
  club: { name: "Club", venue: 2, bpm: 108, hearts: 2, par: 2000 },
  national: { name: "National", venue: 3, bpm: 124, hearts: 1, par: 2700 },
};

/** Notes that sit well over every chord used below, spread over the four pads. */
const STEPS = ["1", "3", "5", "6"];

/**
 * A new routine: one move per beat, one move longer each round. The coach shows it, then the
 * player copies it on the same beats.
 */
export function createChoreo(difficulty: Difficulty, random = Math.random): Song {
  const moves: string[] = [];
  while (moves.length < FIRST_ROUND + ROUNDS - 1) {
    // Never the same pad three times running.
    const [a, b] = moves.slice(-2);
    const choices = STEPS.filter((step) => step !== a || step !== b);
    moves.push(choices[Math.floor(random() * choices.length)]);
  }
  const { venue, bpm, par, hearts } = CHOREO[difficulty];
  return {
    id: "choreo",
    venue,
    name: "Choreo Memory",
    about: "",
    bpm,
    root: 72,
    scale: MAJOR,
    par,
    drain: 8,
    hearts,
    // There is more to think about here than in a song, so timing is judged more kindly.
    reach: 0.22,
    target: { kind: "rounds", count: ROUNDS, text: "No slips in any round" },
    sections: [
      {
        name: "Intro",
        chords: "16",
        lead: ["................", "................"],
        energy: 1,
        tip: "Watch the routine, then copy it on the beat",
      },
      ...Array.from({ length: ROUNDS }, (_, round) => {
        const length = FIRST_ROUND + round;
        // Always leave at least one empty beat before the turn changes.
        const bars = Math.ceil((length + 1) / 4);
        return {
          name: `Round ${round + 1}`,
          chords: "1645".repeat(2).slice(0, bars * 2),
          lead: [moves.slice(0, length).map((step) => `${step}...`).join("").padEnd(bars * 16, ".")],
          energy: round < 4 ? 1 : 2,
          coach: true,
        } satisfies Section;
      }),
    ],
  };
}
