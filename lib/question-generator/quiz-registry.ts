import { RandomGenerator } from "./core";
import { generateDifficulty } from "./difficulty";
import { generateEqualDivisionQuestion } from "./templates/equal-division";
import { generateEqualMultiplicationQuestion } from "./templates/equal-multiplication";
import { generateDataSufficiencyQuestion } from "./templates/data-sufficiency";

export type Difficulty = "easy" | "medium" | "hard";

export type QuizTable = {
  headers: [string, string, string];
  rows: [string, string, string][];
};

export type QuizStatement = {
  text: string;
  sufficient: boolean;
};

export type QuizQuestion = {
  seed: string;
  type: string;
  difficulty: Difficulty;
  intro?: string;
  prompt: string;
  table?: QuizTable;
  statements?: [QuizStatement, QuizStatement];
  choices: QuizChoice[];
  explanation: string[];
};

export type QuizChoice = {
  id: string;
  text: string;
  correct: boolean;
};

type QuestionTemplate = {
  id: string;
  weight: number;
  generate: (
    seed: string,
  ) => Omit<QuizQuestion, "seed" | "type" | "difficulty">;
};

const templates: QuestionTemplate[] = [
  {
    id: "equal-division",
    weight: 1,

    generate(seed) {
      const source = generateEqualDivisionQuestion(seed);
      const rng = new RandomGenerator(`${seed}-choices`);

      const { left, right, answer } = source;

      const offsets = rng.shuffle([1, 2, 3, 5, 7, 9, 11, 13]);
      const wrongAnswers: number[] = [];

      for (const offset of offsets) {
        const candidate =
          rng.pick([-1, 1]) === -1 ? answer - offset : answer + offset;

        if (
          candidate > 0 &&
          candidate !== answer &&
          !wrongAnswers.includes(candidate)
        ) {
          wrongAnswers.push(candidate);
        }

        if (wrongAnswers.length === 4) break;
      }

      if (wrongAnswers.length !== 4) {
        throw new Error("Gagal membuat pilihan pembagian.");
      }

      const leftText = `${left.dividend.toLocaleString("id-ID")} ÷ ${left.divisor}`;

      const choices: QuizChoice[] = [
        {
          id: "correct",
          text:
            `${leftText} sama dengan ` +
            `${right.dividend.toLocaleString("id-ID")} ÷ ${right.divisor}`,
          correct: true,
        },
        ...wrongAnswers.map((wrongAnswer, index) => ({
          id: `wrong-${index}`,
          text:
            `${leftText} sama dengan ` +
            `${(wrongAnswer * right.divisor).toLocaleString("id-ID")} ÷ ${right.divisor}`,
          correct: false,
        })),
      ];

      return {
        prompt: "Pilih kombinasi pembagian yang menghasilkan nilai sama.",
        choices: rng.shuffle(choices),
        explanation: [
          `${leftText} = ${answer}`,
          `${right.dividend.toLocaleString("id-ID")} ÷ ${right.divisor} = ${answer}`,
        ],
      };
    },
  },

  {
    id: "equal-multiplication",
    weight: 1,

    generate(seed) {
      const source = generateEqualMultiplicationQuestion(seed);
      const rng = new RandomGenerator(`${seed}-choices`);

      const targetText = `${source.target.a} × ${source.target.b}`;

      const choices: QuizChoice[] = source.choices.map((choice, index) => ({
        id: `multiplication-${index}`,
        text: `${choice.a} × ${choice.b}`,
        correct: choice.correct,
      }));

      const correctChoice = source.choices.find((choice) => choice.correct);

      if (!correctChoice) {
        throw new Error("Pilihan perkalian benar tidak ditemukan.");
      }

      return {
        prompt: `Tentukan operasi bilangan dengan hasil yang sama dari ${targetText} = ...`,
        choices: rng.shuffle(choices),
        explanation: [
          `${targetText} = ${source.target.a * source.target.b}` +
            ` = ${correctChoice.a} × ${correctChoice.b}`,
        ],
      };
    },
  },

  {
    id: "data-sufficiency",
    weight: 1,

    generate(seed) {
      const source = generateDataSufficiencyQuestion(seed);

      return {
        intro: source.intro,
        prompt: source.prompt,
        table: source.table,
        statements: source.statements,

        choices: source.choices.map((choice, index) => ({
          id: `data-sufficiency-${index}`,
          text: choice.text,
          correct: choice.correct,
        })),

        explanation: source.explanation,
      };
    },
  },
];

/**
 * Selects a template using its weight, then generates
 * a question using the supplied seed.
 */
export function createQuizQuestion(seed: string): QuizQuestion {
  const rng = new RandomGenerator(`${seed}-template`);

  const template = rng.weightedPick(
    templates.map((item) => ({
      value: item,
      weight: item.weight,
    })),
  );

  return {
    seed,
    type: template.id,
    difficulty: generateDifficulty(seed),
    ...template.generate(seed),
  };
}
