export type Question = {
  a: number;
  b: number;
};

export type ReviewQuestion = {
  question: Question;
  attempts: number;
};

/**
 * Generates a random multiplication question.
 * Avoids repeating the immediately previous question.
 */
export function createQuestion(previous?: Question): Question {
  let a: number;
  let b: number;

  do {
    a = Math.floor(Math.random() * 10) + 1;
    b = Math.floor(Math.random() * 10) + 1;
  } while (previous && a === previous.a && b === previous.b);

  return { a, b };
}

/**
 * Returns a question from the review queue when available.
 */
export function getNextQuestion(
  reviewQueue: ReviewQuestion[],
  previous?: Question,
): Question {
  if (reviewQueue.length > 0 && Math.random() < 0.4) {
    return reviewQueue[0].question;
  }

  return createQuestion(previous);
}
