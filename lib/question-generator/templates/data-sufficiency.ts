import { RandomGenerator, generateValidated } from "../core";

type Statement = {
  text: string;
  sufficient: boolean;
};

export type DataSufficiencyQuestion = {
  prompt: string;
  intro?: string;
  table?: {
    headers: [string, string, string];
    rows: [string, string, string][];
  };
  statements: [Statement, Statement];
  choices: {
    text: string;
    correct: boolean;
  }[];
  answer: number;
  explanation: string[];
};

const ANSWER_CHOICES = [
  "Pernyataan (1) SAJA cukup, tetapi pernyataan (2) saja tidak cukup",
  "Pernyataan (2) SAJA cukup, tetapi pernyataan (1) saja tidak cukup",
  "KEDUA pernyataan BERSAMA-SAMA cukup, tetapi SATU pernyataan saja tidak cukup",
  "Pernyataan (1) SAJA cukup dan pernyataan (2) SAJA cukup",
  "Pernyataan (1) dan (2) tidak cukup untuk menjawab pertanyaan",
] as const;

type AnswerPattern = 0 | 1 | 2 | 3 | 4;

function buildQuestion(rng: RandomGenerator): DataSufficiencyQuestion {
  const pattern = rng.int(0, 4) as AnswerPattern;

  let prompt: string;
  let table: DataSufficiencyQuestion["table"];
  let answer: AnswerPattern = pattern;
  let statements: [Statement, Statement];
  let explanation: string[];

  switch (pattern) {
    case 0: {
      // A: Statement (1) alone is sufficient.
      const x = rng.int(2, 20);
      const sum = x + rng.int(1, 10);

      prompt = "Berapakah nilai x?";

      statements = [
        { text: `x = ${x}`, sufficient: true },
        { text: `x + y = ${sum}`, sufficient: false },
      ];

      explanation = [
        `Pernyataan (1) langsung menentukan x = ${x}, sehingga cukup.`,
        "Pernyataan (2) tidak cukup karena nilai y tidak diketahui.",
        "Jadi, pernyataan (1) saja cukup. Jawaban A.",
      ];
      break;
    }

    case 1: {
      // Table question with a randomized answer pattern: A, B, C, D, or E.
      const tablePattern = rng.int(0, 4) as AnswerPattern;
      answer = tablePattern;

      const machineCountA = 6;
      const hoursA = 18;
      const machineCountB = 12;
      const maxHours = 9;
      const totalMachineHours = machineCountA * hoursA;

      prompt = [
        "Kelompok mesin A dan kelompok mesin B digunakan untuk menyelesaikan target pesanan masing-masing.",
        "",
        "Jika laju produksi setiap mesin sama, apakah kelompok mesin B dapat menyelesaikan target pesanannya dalam waktu maksimal 9 jam?",
      ].join("\n");

      table = {
        headers: ["Kelompok Mesin", "Jumlah Mesin", "Waktu Produksi"],
        rows: [
          ["Kelompok mesin A", `${machineCountA} mesin`, `${hoursA} jam`],
          ["Kelompok mesin B", "x mesin", "t jam"],
        ],
      };

      switch (tablePattern) {
        case 0: {
          // A: Statement 1 alone is sufficient.
          statements = [
            {
              text: `Kelompok B terdiri dari ${machineCountB} mesin dan targetnya sama dengan kelompok A.`,
              sufficient: true,
            },
            {
              text: `Kelompok B terdiri dari ${machineCountB} mesin.`,
              sufficient: false,
            },
          ];

          explanation = [
            `Pernyataan (1) cukup karena jumlah mesin B ${machineCountB} dan targetnya sama dengan A.`,
            "Pernyataan (2) saja tidak cukup karena target pesanan B belum diketahui.",
            `Waktu jika targetnya sama = ${totalMachineHours} ÷ ${machineCountB} = ${totalMachineHours / machineCountB} jam.`,
            "Jadi, pernyataan (1) saja cukup. Jawaban A.",
          ];
          break;
        }

        case 1: {
          // B: Statement 2 alone is sufficient.
          statements = [
            {
              text: `Kelompok B terdiri dari ${machineCountB} mesin.`,
              sufficient: false,
            },
            {
              text: `Kelompok B terdiri dari ${machineCountB} mesin dan targetnya sama dengan kelompok A.`,
              sufficient: true,
            },
          ];

          explanation = [
            "Pernyataan (1) saja tidak cukup karena target pesanan B belum diketahui.",
            `Pernyataan (2) cukup karena targetnya sama dengan A, sehingga total pekerjaan setara dengan ${totalMachineHours} satuan mesin-jam.`,
            `Waktu B = ${totalMachineHours} ÷ ${machineCountB} = ${totalMachineHours / machineCountB} jam. Jadi, jawabannya YA.`,
            "Jadi, pernyataan (2) saja cukup. Jawaban B.",
          ];
          break;
        }

        case 2: {
          // C: Both statements together are sufficient.
          statements = [
            {
              text: `Kelompok B terdiri dari ${machineCountB} mesin.`,
              sufficient: false,
            },
            {
              text: `Target pesanan B membutuhkan ${totalMachineHours} satuan mesin-jam.`,
              sufficient: false,
            },
          ];

          explanation = [
            "Pernyataan (1) saja tidak cukup karena jumlah pekerjaan yang harus diselesaikan belum diketahui.",
            "Pernyataan (2) saja tidak cukup karena jumlah mesin B belum diketahui.",
            `Jika digabungkan, waktu B = ${totalMachineHours} ÷ ${machineCountB} = ${totalMachineHours / machineCountB} jam.`,
            "Waktunya tidak melebihi 9 jam. Jadi, kedua pernyataan bersama-sama cukup. Jawaban C.",
          ];
          break;
        }

        case 3: {
          // D: Each statement alone is sufficient.
          statements = [
            {
              text: `Kelompok B memiliki ${machineCountB} mesin dan targetnya sama dengan kelompok A.`,
              sufficient: true,
            },
            {
              text: `Kelompok B memiliki ${machineCountB} mesin dan targetnya membutuhkan ${totalMachineHours} satuan mesin-jam.`,
              sufficient: true,
            },
          ];

          explanation = [
            "Pernyataan (1) cukup karena jumlah mesin dan kesamaan target diketahui.",
            "Pernyataan (2) juga cukup karena jumlah mesin dan kebutuhan pekerjaan diketahui.",
            `Dalam kedua kondisi, waktu B = ${totalMachineHours} ÷ ${machineCountB} = ${totalMachineHours / machineCountB} jam.`,
            "Jadi, masing-masing pernyataan cukup secara mandiri. Jawaban D.",
          ];
          break;
        }

        default: {
          // E: Neither statement nor both together are sufficient.
          statements = [
            {
              text: "Kelompok B terdiri dari lebih dari 6 mesin.",
              sufficient: false,
            },
            {
              text: "Target pesanan kelompok B berbeda dari target kelompok A.",
              sufficient: false,
            },
          ];

          explanation = [
            "Pernyataan (1) saja tidak cukup karena jumlah mesin B yang pasti dan besar targetnya tidak diketahui.",
            "Pernyataan (2) saja tidak cukup karena perbedaan target tidak menunjukkan seberapa besar pekerjaan B.",
            "Kedua pernyataan digabungkan pun tidak menentukan apakah waktu B maksimal 9 jam.",
            "Jadi, kedua pernyataan tidak cukup. Jawaban E.",
          ];
          break;
        }
      }

      break;
    }

    case 2: {
      // C: Both statements together are sufficient.
      const x = rng.int(2, 20);
      const y = rng.int(2, 20);
      const sum = x + y;
      const difference = x - y;

      prompt = "Berapakah nilai x?";

      statements = [
        { text: `x + y = ${sum}`, sufficient: false },
        { text: `x - y = ${difference}`, sufficient: false },
      ];

      explanation = [
        "Pernyataan (1) saja tidak cukup karena nilai y belum diketahui.",
        "Pernyataan (2) saja juga tidak cukup karena nilai y belum diketahui.",
        `Jika digabungkan, x + y = ${sum} dan x - y = ${difference}. Menjumlahkan kedua persamaan menghasilkan 2x = ${2 * x}, sehingga x = ${x}. Jawaban C.`,
      ];
      break;
    }

    case 3: {
      // D: Each statement alone is sufficient.
      const x = rng.int(2, 20);

      prompt = "Berapakah nilai x?";

      statements = [
        { text: `x = ${x}`, sufficient: true },
        { text: `2x = ${2 * x}`, sufficient: true },
      ];

      explanation = [
        `Pernyataan (1) langsung menentukan x = ${x}.`,
        `Pernyataan (2) juga menentukan x = ${2 * x} ÷ 2 = ${x}.`,
        "Kedua pernyataan masing-masing cukup secara mandiri. Jawaban D.",
      ];
      break;
    }

    default: {
      // E: Neither statement nor both together are sufficient.
      const sum = rng.int(10, 30);
      const value = rng.int(20, 100);

      prompt = "Berapakah nilai x?";

      statements = [
        { text: `x + y = ${sum}`, sufficient: false },
        { text: `z + w = ${value}`, sufficient: false },
      ];

      explanation = [
        "Pernyataan (1) tidak cukup karena x dan y tidak diketahui secara terpisah.",
        "Pernyataan (2) tidak memberikan informasi tentang x.",
        "Kedua pernyataan digabungkan pun tidak menentukan nilai x. Jawaban E.",
      ];
      break;
    }
  }

  return {
    prompt,
    ...(table ? { table } : {}),
    statements,
    choices: ANSWER_CHOICES.map((text, index) => ({
      text,
      correct: index === answer,
    })),
    answer,
    explanation,
  };
}

function isValid(question: DataSufficiencyQuestion): boolean {
  return (
    question.choices.length === 5 &&
    question.choices.filter((choice) => choice.correct).length === 1 &&
    question.choices[question.answer]?.correct === true &&
    question.statements.length === 2 &&
    (!question.table ||
      (question.table.headers.length === 3 &&
        question.table.rows.every((row) => row.length === 3)))
  );
}

export function generateDataSufficiencyQuestion(
  seed: string | number,
): DataSufficiencyQuestion {
  return generateValidated({
    seed,
    maxAttempts: 100,
    build: buildQuestion,
    validate: isValid,
  });
}
