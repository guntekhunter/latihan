"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";

type Question = {
  a: number;
  b: number;
};

type Feedback = {
  answer: string;
  correct: boolean;
  result: number;
  question: Question;
};

const QUESTION_OPTIONS = [5, 10, 20, 50] as const;
// Fast 650ms delay so the next question appears swiftly without making the user wait
const NEXT_QUESTION_DELAY = 650;

function createQuestion(previous?: Question): Question {
  let a: number;
  let b: number;
  do {
    a = Math.floor(Math.random() * 10) + 1;
    b = Math.floor(Math.random() * 10) + 1;
  } while (previous && a === previous.a && b === previous.b);

  return { a, b };
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

export default function MainPage() {
  const [totalQuestions, setTotalQuestions] = useState(10);
  const [question, setQuestion] = useState<Question>({ a: 3, b: 3 });
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  const [, startTransition] = useTransition();

  const inputRef = useRef<HTMLInputElement>(null);
  const startTimeRef = useRef<number | null>(null);
  const nextQuestionTimerRef = useRef<number | null>(null);
  const answeredCountRef = useRef(0);
  const correctCountRef = useRef(0);
  const questionRef = useRef(question);
  const totalQuestionsRef = useRef(totalQuestions);
  const answerRef = useRef("");
  const finishedRef = useRef(false);
  const feedbackRef = useRef<Feedback | null>(null);

  const clearNextQuestionTimer = useCallback(() => {
    if (nextQuestionTimerRef.current !== null) {
      window.clearTimeout(nextQuestionTimerRef.current);
      nextQuestionTimerRef.current = null;
    }
  }, []);

  const resetPractice = useCallback(
    (count = totalQuestionsRef.current) => {
      clearNextQuestionTimer();

      totalQuestionsRef.current = count;
      questionRef.current = { a: 3, b: 3 };
      answerRef.current = "";
      answeredCountRef.current = 0;
      correctCountRef.current = 0;
      finishedRef.current = false;
      feedbackRef.current = null;
      startTimeRef.current = null;

      // Instant UI updates
      setTotalQuestions(count);
      setQuestion({ a: 3, b: 3 });
      setAnswer("");
      setFeedback(null);
      setStarted(false);
      setFinished(false);
      setElapsedSeconds(0);
      setAnsweredCount(0);
      setCorrectCount(0);

      inputRef.current?.focus();
    },
    [clearNextQuestionTimer],
  );

  const startTimer = useCallback(() => {
    if (startTimeRef.current !== null) return;
    startTimeRef.current = Date.now();
    setStarted(true);
  }, []);

  const advanceQuestion = useCallback(() => {
    clearNextQuestionTimer();

    if (answeredCountRef.current >= totalQuestionsRef.current) {
      finishedRef.current = true;
      if (startTimeRef.current !== null) {
        setElapsedSeconds(
          Math.floor((Date.now() - startTimeRef.current) / 1000),
        );
      }
      setFinished(true);
      return;
    }

    const nextQuestion = createQuestion(questionRef.current);
    questionRef.current = nextQuestion;
    answerRef.current = "";
    feedbackRef.current = null;

    setQuestion(nextQuestion);
    setAnswer("");
    setFeedback(null);

    inputRef.current?.focus();
  }, [clearNextQuestionTimer]);

  const handleSubmit = useCallback(() => {
    if (finishedRef.current) return;

    // If feedback is already visible, pressing Submit/Enter advances immediately
    if (feedbackRef.current !== null) {
      advanceQuestion();
      return;
    }

    const currentAnswer = answerRef.current.trim();
    if (currentAnswer === "") {
      inputRef.current?.focus();
      return;
    }

    startTimer();

    const currentQuestion = questionRef.current;
    const correctResult = currentQuestion.a * currentQuestion.b;
    const correct = Number(currentAnswer) === correctResult;

    const nextAnsweredCount = answeredCountRef.current + 1;
    const nextCorrectCount = correctCountRef.current + (correct ? 1 : 0);

    const nextFeedback: Feedback = {
      answer: currentAnswer,
      correct,
      result: correctResult,
      question: currentQuestion,
    };

    answeredCountRef.current = nextAnsweredCount;
    correctCountRef.current = nextCorrectCount;
    answerRef.current = "";
    feedbackRef.current = nextFeedback;

    // Immediate reactive state updates for instant zero-lag feedback
    setAnsweredCount(nextAnsweredCount);
    setCorrectCount(nextCorrectCount);
    setAnswer("");
    setFeedback(nextFeedback);

    if (nextAnsweredCount >= totalQuestionsRef.current) {
      nextQuestionTimerRef.current = window.setTimeout(() => {
        nextQuestionTimerRef.current = null;
        if (startTimeRef.current !== null) {
          setElapsedSeconds(
            Math.floor((Date.now() - startTimeRef.current) / 1000),
          );
        }
        finishedRef.current = true;
        startTransition(() => {
          setFinished(true);
        });
      }, NEXT_QUESTION_DELAY);
      return;
    }

    // Automatically transition to next question swiftly
    nextQuestionTimerRef.current = window.setTimeout(() => {
      nextQuestionTimerRef.current = null;
      advanceQuestion();
    }, NEXT_QUESTION_DELAY);
  }, [advanceQuestion, startTimer]);

  useEffect(() => {
    if (!started || finished) return;

    const interval = window.setInterval(() => {
      if (startTimeRef.current !== null) {
        setElapsedSeconds(
          Math.floor((Date.now() - startTimeRef.current) / 1000),
        );
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [started, finished]);

  useEffect(() => {
    return () => {
      if (nextQuestionTimerRef.current !== null) {
        window.clearTimeout(nextQuestionTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleAnswerChange = useCallback(
    (value: string) => {
      if (finishedRef.current || feedbackRef.current !== null) return;

      answerRef.current = value;
      setAnswer(value);

      if (value.trim() !== "") {
        startTimer();
      }
    },
    [startTimer],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter") {
        event.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit],
  );

  const accuracy =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  return (
    <main className="min-h-screen bg-[#F7F4FD] px-4 py-8 text-[#222653] sm:px-6">
      <div className="mx-auto flex min-h-[85vh] w-full max-w-md flex-col justify-center">
        {/* Question count settings */}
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

        {/* Timer and progress */}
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
              <span className="text-2xl font-extrabold tabular-nums">
                {formatTime(elapsedSeconds)}
              </span>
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

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#EEE9F8]">
              <div
                className="h-full rounded-full bg-[#209A7B] transition-transform duration-200"
                style={{
                  transform: `scaleX(${answeredCount / totalQuestions})`,
                  transformOrigin: "left",
                }}
              />
            </div>
          </div>
        </section>

        {/* Final results */}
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

            <h2 className="text-2xl font-extrabold">Latihan Selesai!</h2>

            <p className="mt-2 text-sm text-[#55587E]">
              Bagus! Kamu sudah menyelesaikan semua soal.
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
                {formatTime(elapsedSeconds)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => resetPractice()}
              className="flex h-[58px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#209A7B] text-base font-extrabold text-white shadow-[0_6px_16px_rgba(32,154,123,0.30)] hover:bg-[#1C886C] active:scale-[0.98]"
            >
              ↻ Restart Latihan
            </button>
          </section>
        ) : (
          /* Question card */
          <section
            aria-label="Soal Perkalian"
            className="rounded-[28px] border border-white bg-white/90 p-6 shadow-[0_8px_30px_rgba(111,92,170,0.08)]"
          >
            <div className="mb-5 flex items-center justify-between">
              <span className="rounded-full bg-[#F0E8FF] px-4 py-2 text-sm font-bold text-[#7546D8]">
                Soal {answeredCount + 1}
              </span>
              <div className="flex items-center justify-center gap-3">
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

              <span className="text-sm font-semibold text-[#6B6E94]">Acak</span>
            </div>

            {/* Multiplication question */}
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

            {/* Manual answer input */}
            <label htmlFor="answer" className="mb-3 block text-sm font-bold">
              Masukkan jawabanmu
            </label>

            <input
              ref={inputRef}
              id="answer"
              type="number"
              inputMode="numeric"
              min="0"
              value={answer}
              disabled={feedback !== null}
              onChange={(event) => handleAnswerChange(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ketik jawaban di sini..."
              aria-label="Jawaban perkalian"
              className="h-16 w-full rounded-2xl border-2 border-[#EAE5F8] bg-[#FCFBFF] px-5 text-center text-3xl font-extrabold outline-none placeholder:text-sm placeholder:font-medium placeholder:text-[#8889A8] focus:border-[#8B5CF6] disabled:opacity-75"
            />

            {/* Answer feedback */}
            {feedback && (
              <div
                aria-live="assertive"
                className={`mt-5 rounded-2xl border p-4 ${
                  feedback.correct
                    ? "border-[#C9F2E3] bg-[#E9FAF3]"
                    : "border-[#FFD9D9] bg-[#FFF0F0]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl font-bold text-white ${
                      feedback.correct ? "bg-[#209A7B]" : "bg-[#D64545]"
                    }`}
                    aria-hidden="true"
                  >
                    {feedback.correct ? "✓" : "!"}
                  </div>

                  <div>
                    <p
                      className={`font-extrabold ${
                        feedback.correct ? "text-[#188B6D]" : "text-[#B8323E]"
                      }`}
                    >
                      {feedback.correct
                        ? "Hebat! Jawaban benar!"
                        : "Belum tepat!"}
                    </p>

                    <p className="mt-1 text-sm text-[#4E5175]">
                      {feedback.correct
                        ? `Jawaban kamu ${feedback.answer} benar!`
                        : `Jawaban kamu ${feedback.answer}. Jawaban yang benar adalah ${feedback.result}.`}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-xl bg-white/95 py-3 text-center text-lg font-extrabold">
                  {feedback.question.a} × {feedback.question.b} ={" "}
                  {feedback.result}
                </div>

                <button
                  type="button"
                  onClick={advanceQuestion}
                  className="mt-3 w-full cursor-pointer rounded-xl bg-white py-2 text-center text-xs font-bold text-[#7546D8] border border-[#EAE5F8] hover:bg-[#F0E8FF] active:scale-[0.98]"
                >
                  Tekan Enter atau klik di sini untuk lanjut langsung ➔
                </button>
              </div>
            )}

            {/* Manual submit */}
            {!feedback && (
              <button
                type="button"
                onClick={handleSubmit}
                className="mt-5 flex h-[58px] w-full cursor-pointer items-center justify-center gap-3 rounded-full bg-[#209A7B] text-base font-extrabold text-white shadow-[0_6px_16px_rgba(32,154,123,0.30)] hover:bg-[#1C886C] active:scale-[0.98]"
              >
                ✓ Periksa Jawaban
              </button>
            )}

            <p className="mt-4 text-center text-xs text-[#6B6E94]">
              {feedback
                ? "Lanjut otomatis atau klik tombol untuk langsung lanjut"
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
