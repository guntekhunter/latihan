import { RandomGenerator, generateValidated } from "../core";

type Multiplication = {
  a: number;
  b: number;
};

export type EqualMultiplicationChoice = {
  a: number;
  b: number;
  correct: boolean;
};

export type EqualMultiplicationQuestion = {
  target: Multiplication;
  choices: EqualMultiplicationChoice[];
  answer: number;
};

const FACTORS_A = [16, 18, 20, 21, 24, 25, 28, 30, 32, 35, 40];

const FACTORS_B = [
  40, 50, 60, 70, 75, 80, 90, 100, 110, 120, 125, 130, 140, 150, 160, 175, 180,
  200,
];

function product(pair: Multiplication): number {
  return pair.a * pair.b;
}

function samePair(first: Multiplication, second: Multiplication): boolean {
  return first.a === second.a && first.b === second.b;
}

function isValid(question: EqualMultiplicationQuestion): boolean {
  const { target, choices, answer } = question;
  const targetResult = product(target);

  if (
    !Number.isInteger(targetResult) ||
    targetResult <= 0 ||
    choices.length !== 5 ||
    answer < 0 ||
    answer >= choices.length
  ) {
    return false;
  }

  const correctChoices = choices.filter((choice) => choice.correct);

  if (correctChoices.length !== 1) {
    return false;
  }

  if (product(choices[answer]) !== targetResult) {
    return false;
  }

  if (!choices[answer].correct) {
    return false;
  }

  // Every incorrect choice must have a different result
  // from the target and from every other choice.
  const results = choices.map(product);

  if (results[answer] !== targetResult) {
    return false;
  }

  for (let i = 0; i < results.length; i++) {
    for (let j = i + 1; j < results.length; j++) {
      if (results[i] === results[j]) {
        return false;
      }
    }
  }

  return choices.every(
    (choice) =>
      Number.isInteger(choice.a) &&
      Number.isInteger(choice.b) &&
      choice.a > 0 &&
      choice.b > 0,
  );
}

function buildQuestion(rng: RandomGenerator): EqualMultiplicationQuestion {
  const pairs: Multiplication[] = [];

  for (const a of FACTORS_A) {
    for (const b of FACTORS_B) {
      pairs.push({ a, b });
    }
  }

  // Only use target expressions that have at least
  // one different equivalent multiplication expression.
  const possibleTargets = pairs.filter((target) =>
    pairs.some(
      (candidate) =>
        !samePair(candidate, target) && product(candidate) === product(target),
    ),
  );

  for (let attempt = 0; attempt < 100; attempt++) {
    const target = rng.pick(possibleTargets);
    const targetResult = product(target);

    const equivalentPairs = pairs.filter(
      (pair) => !samePair(pair, target) && product(pair) === targetResult,
    );

    if (equivalentPairs.length === 0) continue;

    // Pick exactly one correct alternative.
    const correctPair = rng.pick(equivalentPairs);

    // Each distractor must have a unique product.
    const usedResults = new Set<number>([targetResult]);

    const distractors: Multiplication[] = [];

    for (const candidate of rng.shuffle(pairs)) {
      if (samePair(candidate, target)) continue;
      if (samePair(candidate, correctPair)) continue;

      const result = product(candidate);

      if (usedResults.has(result)) continue;

      usedResults.add(result);
      distractors.push(candidate);

      if (distractors.length === 4) break;
    }

    if (distractors.length !== 4) continue;

    const options = rng.shuffle([
      { ...correctPair, correct: true },
      ...distractors.map((pair) => ({
        ...pair,
        correct: false,
      })),
    ]);

    const answer = options.findIndex((option) => option.correct);

    const question: EqualMultiplicationQuestion = {
      target,
      choices: options,
      answer,
    };

    if (isValid(question)) {
      return question;
    }
  }

  throw new Error(
    "Gagal menghasilkan soal perkalian dengan satu jawaban benar.",
  );
}

export function generateEqualMultiplicationQuestion(
  seed: string | number,
): EqualMultiplicationQuestion {
  return generateValidated({
    seed,
    maxAttempts: 100,
    build: buildQuestion,
    validate: isValid,
  });
}
