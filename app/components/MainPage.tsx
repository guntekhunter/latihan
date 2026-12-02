"use client";

import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import StreakAlert from "./StreakAllert";
import AnswerFeedback from "./AnswerFeedback";

import {
  createQuestion,
  getNextQuestion,
  type Question,
  type ReviewQuestion,
} from "../functions/questionGenerator";

type Feedback = {
  answer: string;
  result: number;
};

const QUESTION_OPTIONS = [5, 10, 20, 50] as const;
const STREAK_TARGET = 5;
const WRONG_ANSWER_DELAY = 3000;

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds,
  ).padStart(2, "0")}`;
}

/**
 * Isolated timer:
 * Its one-second updates do not re-render the entire quiz page.
 */
const TimerDisplay = memo(function TimerDisplay({
  started,
  finished,
  startTime,
  finalElapsed,
}: {
  started: boolean;
  finished: boolean;
  startTime: number | null;
  finalElapsed: number;
}) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!started || startTime === null || finished) {
      setElapsed(finalElapsed);
      return;
    }

    const updateTimer = () => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    };

    updateTimer();

    const intervalId = window.setInterval(updateTimer, 1000);

    return () => window.clearInterval(intervalId);
  }, [started, finished, startTime, finalElapsed]);

  return (
    <span className="text-2xl font-extrabold tabular-nums">
      {formatTime(elapsed)}
    </span>
  );
});

export default function MainPage() {
  const [totalQuestions, setTotalQuestions] = useState(10);

  const [question, setQuestion] = useState<Question>({
    a: 1,
    b: 1,
  });

  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  // Questions answered incorrectly and waiting for review.
  const [reviewQueue, setReviewQueue] = useState<ReviewQuestion[]>([]);
  const reviewQueueRef = useRef<ReviewQuestion[]>([]);

  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [startTimestamp, setStartTimestamp] = useState<number | null>(null);
  const [finalElapsed, setFinalElapsed] = useState(0);

  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [correctStreak, setCorrectStreak] = useState(0);
  const [showStreakAlert, setShowStreakAlert] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const startTimeRef = useRef<number | null>(null);

  const questionRef = useRef<Question>({ a: 1, b: 1 });
  const answerRef = useRef("");
  const totalQuestionsRef = useRef(10);

  const answeredCountRef = useRef(0);
  const correctCountRef = useRef(0);
  const correctStreakRef = useRef(0);

  const finishedRef = useRef(false);
  const streakAlertRef = useRef(false);
  const submittedCurrentQuestionRef = useRef(false);
  const advanceTimeoutRef = useRef<number | null>(null);

  /**
   * Keep the queue ref and React state synchronized.
   */
  const updateReviewQueue = useCallback(
    (updater: (queue: ReviewQuestion[]) => ReviewQuestion[]) => {
      const nextQueue = updater(reviewQueueRef.current);

      reviewQueueRef.current = nextQueue;
      setReviewQueue(nextQueue);
    },
    [],
  );

  const focusAnswerInput = useCallback(() => {
    window.requestAnimationFrame(() => {
      const input = inputRef.current;

      if (input && !input.disabled) {
        input.focus();
      }
    });
  }, []);

  const clearAdvanceTimeout = useCallback(() => {
    if (advanceTimeoutRef.current !== null) {
      window.clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (advanceTimeoutRef.current !== null) {
        window.clearTimeout(advanceTimeoutRef.current);
      }
    };
  }, []);

  const startTimer = useCallback(() => {
    if (startTimeRef.current !== null) return;

    const now = Date.now();

    startTimeRef.current = now;
    setStartTimestamp(now);
    setStarted(true);
  }, []);

  const finishPractice = useCallback(() => {
    if (finishedRef.current) return;

    const startTime = startTimeRef.current;

    if (startTime !== null) {
      setFinalElapsed(Math.floor((Date.now() - startTime) / 1000));
    }

    finishedRef.current = true;
    setFinished(true);
  }, []);

  const advanceQuestion = useCallback(() => {
    if (streakAlertRef.current || finishedRef.current) return;

    if (!submittedCurrentQuestionRef.current) {
      focusAnswerInput();
      return;
    }

    clearAdvanceTimeout();

    if (answeredCountRef.current >= totalQuestionsRef.current) {
      finishPractice();
      return;
    }

    const nextQuestion = getNextQuestion(
      reviewQueueRef.current,
      questionRef.current,
    );

    questionRef.current = nextQuestion;
    answerRef.current = "";
    submittedCurrentQuestionRef.current = false;

    setQuestion(nextQuestion);
    setAnswer("");
    setFeedback(null);

    focusAnswerInput();
  }, [clearAdvanceTimeout, finishPractice, focusAnswerInput]);

  const resetPractice = useCallback(
    (count = totalQuestionsRef.current) => {
      clearAdvanceTimeout();

      const initialQuestion = createQuestion();

      totalQuestionsRef.current = count;
      questionRef.current = initialQuestion;
      answerRef.current = "";

      answeredCountRef.current = 0;
      correctCountRef.current = 0;
      correctStreakRef.current = 0;

      reviewQueueRef.current = [];
      setReviewQueue([]);

      submittedCurrentQuestionRef.current = false;
      finishedRef.current = false;
      streakAlertRef.current = false;
      startTimeRef.current = null;

      setTotalQuestions(count);
      setQuestion(initialQuestion);
      setAnswer("");
      setFeedback(null);

      setStarted(false);
      setFinished(false);
      setStartTimestamp(null);
      setFinalElapsed(0);

      setAnsweredCount(0);
      setCorrectCount(0);
      setCorrectStreak(0);
      setShowStreakAlert(false);

      focusAnswerInput();
    },
    [clearAdvanceTimeout, focusAnswerInput],
  );

  /**
   * Close the streak card and continue the quiz.
   */
  const handleStreakAlertClose = useCallback(() => {
    if (!streakAlertRef.current) return;

    streakAlertRef.current = false;
    setShowStreakAlert(false);

    advanceQuestion();
  }, [advanceQuestion]);

  const handleSubmit = useCallback(() => {
    if (
      finishedRef.current ||
      streakAlertRef.current ||
      submittedCurrentQuestionRef.current
    ) {
      return;
    }

    const currentAnswer = answerRef.current.trim();

    if (currentAnswer === "") {
      focusAnswerInput();
      return;
    }

    startTimer();

    const currentQuestion = questionRef.current;
    const correctResult = currentQuestion.a * currentQuestion.b;
    const isCorrect = Number(currentAnswer) === correctResult;

    submittedCurrentQuestionRef.current = true;

    answeredCountRef.current += 1;
    setAnsweredCount(answeredCountRef.current);

    // Correct streak increases for a correct answer and resets on a mistake.
    const nextStreak = isCorrect ? correctStreakRef.current + 1 : 0;

    correctStreakRef.current = nextStreak;
    setCorrectStreak(nextStreak);

    // Update the review queue.
    updateReviewQueue((queue) => {
      const alreadyInQueue = queue.some(
        (item) =>
          item.question.a === currentQuestion.a &&
          item.question.b === currentQuestion.b,
      );

      if (isCorrect) {
        // Remove the question from the queue once answered correctly.
        return queue.filter(
          (item) =>
            item.question.a !== currentQuestion.a ||
            item.question.b !== currentQuestion.b,
        );
      }

      if (alreadyInQueue) {
        // Track another incorrect attempt.
        return queue.map((item) =>
          item.question.a === currentQuestion.a &&
          item.question.b === currentQuestion.b
            ? { ...item, attempts: item.attempts + 1 }
            : item,
        );
      }

      // Add a question after its first incorrect answer.
      return [...queue, { question: currentQuestion, attempts: 1 }];
    });

    if (isCorrect) {
      correctCountRef.current += 1;
      setCorrectCount(correctCountRef.current);

      // Show the card after every 5 consecutive correct answers.
      const reachedStreak = nextStreak > 0 && nextStreak % STREAK_TARGET === 0;

      if (reachedStreak) {
        streakAlertRef.current = true;
        setShowStreakAlert(true);
        return;
      }

      advanceQuestion();
      return;
    }

    // Wrong answer: show the correct result briefly.
    setFeedback({
      answer: currentAnswer,
      result: correctResult,
    });

    // Automatically continue after the feedback delay.
    advanceTimeoutRef.current = window.setTimeout(() => {
      advanceTimeoutRef.current = null;
      advanceQuestion();
    }, WRONG_ANSWER_DELAY);
  }, [advanceQuestion, focusAnswerInput, startTimer, updateReviewQueue]);

  const handleAnswerChange = useCallback(
    (value: string) => {
      if (
        finishedRef.current ||
        streakAlertRef.current ||
        submittedCurrentQuestionRef.current
      ) {
        return;
      }

      answerRef.current = value;
      setAnswer(value);

      if (value.trim() !== "") {
        startTimer();
      }
    },
    [startTimer],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== "Enter") return;

      event.preventDefault();

      if (streakAlertRef.current) return;

      handleSubmit();
    },
    [handleSubmit],
  );

  // Generate a random question after hydration.
  useEffect(() => {
    const initialQuestion = createQuestion();

    questionRef.current = initialQuestion;
    setQuestion(initialQuestion);

    focusAnswerInput();
  }, [focusAnswerInput]);

  const accuracy =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  const progress = Math.min(1, Math.max(0, answeredCount / totalQuestions));

  return (
    <main className="min-h-screen bg-[#F7F4FD] px-4 py-8 text-[#222653] sm:px-6">
      {showStreakAlert && (
        <StreakAlert
          streak={correctStreak}
          target={STREAK_TARGET}
          onClose={handleStreakAlertClose}
        />
      )}

      <div className="mx-auto flex min-h-[85vh] w-full max-w-5xl flex-col justify-center">
        {!started && !finished && (
          <section
            aria-label="Pengaturan Jumlah Soal"
            className="mb-5 rounded-[24px] border border-white bg-white/90 p-5 shadow-[0_4px_20px_rgba(111,92,170,0.06)]"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-extrabold">Jumlah soal</h2>
                <p className="mt-1 text-xs text-[#6B6E94]">
                  Pilih banyaknya soal latihan
                </p>
              </div>

              <span className="rounded-xl bg-[#F0E8FF] px-3 py-2 text-sm font-extrabold text-[#7546D8]">
                {totalQuestions} soal
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {QUESTION_OPTIONS.map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => resetPractice(count)}
                  aria-pressed={totalQuestions === count}
                  className={`h-12 cursor-pointer rounded-xl border-2 text-sm font-extrabold active:scale-95 ${
                    totalQuestions === count
                      ? "border-[#8B5CF6] bg-[#F0E8FF] text-[#7546D8]"
                      : "border-[#EAE5F8] bg-[#FCFBFF] text-[#55587E] hover:border-[#C9B5F8]"
                  }`}
                >
                  {count}
                </button>
              ))}
            </div>
          </section>
        )}

        <section
          aria-label="Statistik Latihan"
          className="mb-5 grid grid-cols-2 gap-3"
        >
          <div className="rounded-2xl border border-white bg-white/90 p-4 shadow-[0_4px_16px_rgba(111,92,170,0.05)]">
            <p className="text-xs font-semibold text-[#6B6E94]">
              Waktu latihan
            </p>

            <div className="mt-2 flex items-center gap-2">
              <span className="text-xl" aria-hidden="true">
                ⏱
              </span>

              <TimerDisplay
                started={started}
                finished={finished}
                startTime={startTimestamp}
                finalElapsed={finalElapsed}
              />
            </div>

            <p className="mt-1 text-xs text-[#77799E]">
              {!started
                ? "Mulai saat mengetik"
                : finished
                  ? "Latihan selesai"
                  : "Sedang berjalan"}
            </p>
          </div>

          <div className="rounded-2xl border border-white bg-white/90 p-4 shadow-[0_4px_16px_rgba(111,92,170,0.05)]">
            <p className="text-xs font-semibold text-[#6B6E94]">Progres soal</p>

            <div className="mt-2">
              <span className="text-2xl font-extrabold">{answeredCount}</span>
              <span className="ml-1 text-sm font-semibold text-[#6B6E94]">
                / {totalQuestions}
              </span>
            </div>

            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-[#EEE9F8]"
              role="progressbar"
              aria-label="Progres latihan"
              aria-valuemin={0}
              aria-valuemax={totalQuestions}
              aria-valuenow={answeredCount}
            >
              <div
                className="h-full rounded-full bg-[#209A7B] transition-[width] duration-200"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          </div>
        </section>

        {finished ? (
          <section
            aria-label="Hasil Latihan"
            className="rounded-[28px] border border-[#C9F2E3] bg-[#F2FBF8] p-6 text-center shadow-[0_8px_30px_rgba(111,92,170,0.08)]"
          >
            <div
              className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#209A7B] text-3xl font-bold text-white"
              aria-hidden="true"
            >
              ✓
            </div>

            <h2 className="text-2xl font-extrabold">Mantap Deeh!</h2>

            <p className="mt-2 text-sm text-[#55587E]">
              Semua so&apos;al sudah terjawab.
            </p>

            <div className="my-6 rounded-2xl bg-white/90 p-5">
              <p className="text-sm font-semibold text-[#55587E]">
                Jawaban benar
              </p>

              <p className="mt-1 text-5xl font-black text-[#209A7B]">
                {correctCount}
                <span className="text-2xl text-[#6B6E94]">
                  {" "}
                  / {totalQuestions}
                </span>
              </p>

              <p className="mt-3 text-sm font-bold text-[#55587E]">
                Akurasi {accuracy}%
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#E9FAF3] p-3">
                  <p className="text-xs font-semibold text-[#188B6D]">Benar</p>
                  <p className="mt-1 text-xl font-extrabold text-[#188B6D]">
                    {correctCount}
                  </p>
                </div>

                <div className="rounded-xl bg-[#FFF0F0] p-3">
                  <p className="text-xs font-semibold text-[#C84F5A]">Salah</p>
                  <p className="mt-1 text-xl font-extrabold text-[#C84F5A]">
                    {answeredCount - correctCount}
                  </p>
                </div>
              </div>
            </div>

            <div className="mb-5 rounded-xl bg-white/90 p-4">
              <p className="text-xs font-semibold text-[#6B6E94]">
                Total waktu
              </p>
              <p className="mt-1 text-3xl font-extrabold">
                {formatTime(finalElapsed)}
              </p>
            </div>

            {reviewQueue.length > 0 && (
              <p className="mb-4 rounded-xl bg-[#FFF4D6] p-3 text-sm font-semibold text-[#8A5A13]">
                Masih ada {reviewQueue.length} soal yang perlu kamu latih lagi.
              </p>
            )}

            <button
              type="button"
              onClick={() => resetPractice()}
              className="flex h-[58px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#209A7B] text-base font-extrabold text-white shadow-[0_6px_16px_rgba(32,154,123,0.30)] hover:bg-[#1C886C] active:scale-[0.98]"
            >
              ↻ Restart Latihan
            </button>
          </section>
        ) : (
          <section
            aria-label="Soal Perkalian"
            className="rounded-[28px] border border-white bg-white/90 p-6 shadow-[0_8px_30px_rgba(111,92,170,0.08)]"
          >
            <div className="mb-5 flex items-center justify-between">
              <span className="rounded-full bg-[#F0E8FF] px-4 py-2 text-sm font-bold text-[#7546D8]">
                Soal {Math.min(answeredCount + 1, totalQuestions)}
              </span>

              <span className="text-sm font-semibold text-[#6B6E94]">
                {reviewQueue.some(
                  (item) =>
                    item.question.a === question.a &&
                    item.question.b === question.b,
                )
                  ? "Ulangi lagi"
                  : "Acak"}
              </span>

              <button
                type="button"
                onClick={() => resetPractice()}
                aria-label="Restart latihan"
                title="Restart latihan"
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#EAE5F8] bg-white text-xl font-bold text-[#7546D8] shadow-sm hover:border-[#C9B5F8] hover:bg-[#F0E8FF] active:scale-95"
              >
                ↻
              </button>
            </div>

            {/* Desktop: question left, feedback right. Mobile: stacked. */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:items-start">
              <div className="min-w-0">
                <div className="mb-6 flex min-h-36 items-center justify-center rounded-[24px] bg-[#E9FAF3]">
                  <div className="text-center">
                    <p className="text-sm font-semibold text-[#55587E]">
                      Berapakah hasil dari
                    </p>

                    <div className="mt-2 flex items-center justify-center gap-3 text-5xl font-black tracking-tight sm:text-6xl">
                      <span>{question.a}</span>
                      <span className="text-[#209A7B]" aria-hidden="true">
                        ×
                      </span>
                      <span>{question.b}</span>
                    </div>
                  </div>
                </div>

                <label
                  htmlFor="answer"
                  className="mb-3 block text-sm font-bold"
                >
                  Masukkan jawabanmu
                </label>

                <input
                  ref={inputRef}
                  id="answer"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={answer}
                  disabled={showStreakAlert || feedback !== null}
                  onChange={(event) => handleAnswerChange(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ketik jawaban di sini..."
                  aria-label="Jawaban perkalian"
                  aria-describedby="answer-instructions"
                  className="h-16 w-full rounded-2xl border-2 border-[#EAE5F8] bg-[#FCFBFF] px-5 text-center text-3xl font-extrabold outline-none placeholder:text-sm placeholder:font-medium placeholder:text-[#8889A8] focus:border-[#8B5CF6] disabled:opacity-75"
                />

                {!feedback && (
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={showStreakAlert || answer.trim() === ""}
                    className="mt-5 flex h-[58px] w-full cursor-pointer items-center justify-center gap-3 rounded-full bg-[#209A7B] text-base font-extrabold text-white shadow-[0_6px_16px_rgba(32,154,123,0.30)] hover:bg-[#1C886C] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    ✓ Periksa Jawaban
                  </button>
                )}
              </div>

              {feedback && (
                <div className="min-w-0 md:sticky md:top-6">
                  <AnswerFeedback
                    result={feedback.result}
                    a={question.a}
                    b={question.b}
                  />
                </div>
              )}
            </div>

            <p
              id="answer-instructions"
              className="mt-4 text-center text-xs text-[#6B6E94]"
            >
              {showStreakAlert
                ? "Tutup notifikasi streak untuk melanjutkan"
                : feedback
                  ? "Soal berikutnya akan muncul sebentar lagi..."
                  : started
                    ? "Tekan Enter untuk memeriksa jawaban"
                    : "Timer mulai saat kamu mengetik"}
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
