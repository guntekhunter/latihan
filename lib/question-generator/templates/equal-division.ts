import { RandomGenerator, generateValidated } from "../core";

type Division = {
  dividend: number;
  divisor: number;
};

export type EqualDivisionQuestion = {
  left: Division;
  right: Division;
  answer: number;
};

const DIVISORS = [20, 21, 24, 25, 28, 30, 32, 35, 40];

function isValid(question: EqualDivisionQuestion): boolean {
  const { left, right, answer } = question;

  return (
    left.divisor > 0 &&
    right.divisor > 0 &&
    Number.isInteger(answer) &&
    left.dividend / left.divisor === answer &&
    right.dividend / right.divisor === answer &&
    left.divisor !== right.divisor
  );
}

function buildQuestion(rng: RandomGenerator): EqualDivisionQuestion {
  const answer = rng.int(20, 50);

  const [divisor1, divisor2] = rng.sample(DIVISORS, 2);

  return {
    left: {
      dividend: answer * divisor1,
      divisor: divisor1,
    },
    right: {
      dividend: answer * divisor2,
      divisor: divisor2,
    },
    answer,
  };
}

export function generateEqualDivisionQuestion(
  seed: string | number,
): EqualDivisionQuestion {
  return generateValidated({
    seed,
    maxAttempts: 100,
    build: buildQuestion,
    validate: isValid,
  });
}
