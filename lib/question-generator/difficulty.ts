import { RandomGenerator } from "./core";

export type Difficulty = "easy" | "medium" | "hard";

export function generateDifficulty(seed: string | number): Difficulty {
  const rng = new RandomGenerator(seed);

  return rng.weightedPick([
    { value: "easy" as const, weight: 50 },
    { value: "medium" as const, weight: 35 },
    { value: "hard" as const, weight: 15 },
  ]);
}
