"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  createQuizQuestion,
  type QuizQuestion,
  type QuizChoice,
} from "@/lib/question-generator/quiz-registry";

const QUESTION_OPTIONS = [5, 10, 20, 50] as const;

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds,
  ).padStart(2, "0")}`;
}

export default function Cpns() {
  const [totalQuestions, setTotalQuestions] = useState(10);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [question, setQuestion] = useState<QuizQuestion | null>(null);

  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);

  const [elapsed, setElapsed] = useState(0);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);

  const seedCounter = useRef(0);
  const startTimeRef = useRef<number | null>(null);

  const loadQuestion = useCallback(() => {
    seedCounter.current += 1;

    // A unique seed for each question in the current session.
    const seed = `cpns-${Date.now()}-${seedCounter.current}`;

    setQuestion(createQuizQuestion(seed));
    setSelectedAnswer(null);
    setSubmitted(false);
  }, []);

  const resetQuiz = useCallback(
    (count = totalQuestions) => {
      seedCounter.current = 0;
      startTimeRef.current = null;

      setTotalQuestions(count);
      setQuestionNumber(1);
      setCorrectCount(0);
      setAnsweredCount(0);
      setElapsed(0);
      setStarted(false);
      setFinished(false);

      loadQuestion();
    },
    [loadQuestion, totalQuestions],
  );

  useEffect(() => {
    loadQuestion();
  }, [loadQuestion]);

  useEffect(() => {
    if (!started || finished || startTimeRef.current === null) {
      return;
    }

    const update = () => {
      if (startTimeRef.current !== null) {
        setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }
    };

    update();

    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [started, finished]);

  const handleAnswer = useCallback(
    (choice: QuizChoice) => {
      if (submitted || finished || !question) return;

      if (startTimeRef.current === null) {
        startTimeRef.current = Date.now();
        setStarted(true);
      }

      setSelectedAnswer(choice.id);
      setSubmitted(true);
      setAnsweredCount((count) => count + 1);

      if (choice.correct) {
        setCorrectCount((count) => count + 1);
      }
    },
    [finished, question, submitted],
  );

  const handleNext = useCallback(() => {
    if (!submitted || finished) return;

    if (questionNumber >= totalQuestions) {
      if (startTimeRef.current !== null) {
        setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }

      setFinished(true);
      return;
    }

    setQuestionNumber((number) => number + 1);
    loadQuestion();
  }, [finished, loadQuestion, questionNumber, submitted, totalQuestions]);

  const accuracy =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  const progress = Math.min(100, (answeredCount / totalQuestions) * 100);

  const selectedChoice = question?.choices.find(
    (choice) => choice.id === selectedAnswer,
  );

  return (
    <main className="min-h-screen bg-[#F7F4FD] px-4 py-8 text-[#222653] sm:px-6">
      <div className="mx-auto flex min-h-[85vh] w-full max-w-5xl flex-col justify-center">
        {!started && !finished && (
          <section
            aria-label="Pengaturan jumlah soal"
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
                  onClick={() => resetQuiz(count)}
                  aria-pressed={totalQuestions === count}
                  className={`h-12 rounded-xl border-2 text-sm font-extrabold transition active:scale-95 ${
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
          aria-label="Statistik latihan"
          className="mb-5 grid grid-cols-2 gap-3"
        >
          <div className="rounded-2xl border border-white bg-white/90 p-4 shadow-sm">
            <p className="text-xs font-semibold text-[#6B6E94]">
              Waktu latihan
            </p>

            <p className="mt-2 text-2xl font-extrabold tabular-nums">
              {formatTime(elapsed)}
            </p>

            <p className="mt-1 text-xs text-[#77799E]">
              {finished
                ? "Latihan selesai"
                : started
                  ? "Sedang berjalan"
                  : "Mulai saat menjawab"}
            </p>
          </div>

          <div className="rounded-2xl border border-white bg-white/90 p-4 shadow-sm">
            <p className="text-xs font-semibold text-[#6B6E94]">Progres soal</p>

            <p className="mt-2 text-2xl font-extrabold">
              {answeredCount}
              <span className="ml-1 text-sm text-[#6B6E94]">
                / {totalQuestions}
              </span>
            </p>

            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-[#EEE9F8]"
              role="progressbar"
              aria-label="Progres latihan"
              aria-valuemin={0}
              aria-valuemax={totalQuestions}
              aria-valuenow={answeredCount}
            >
              <div
                className="h-full rounded-full bg-[#209A7B] transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </section>

        {finished ? (
          <section className="rounded-[28px] border border-[#C9F2E3] bg-[#F2FBF8] p-6 text-center shadow-lg">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#209A7B] text-3xl font-bold text-white">
              ✓
            </div>

            <h2 className="text-2xl font-extrabold">Latihan selesai!</h2>

            <p className="mt-2 text-sm text-[#55587E]">
              Kamu sudah menyelesaikan semua soal.
            </p>

            <div className="my-6 rounded-2xl bg-white p-5">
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

              <p className="mt-3 text-sm font-bold">Akurasi {accuracy}%</p>

              <p className="mt-2 text-sm text-[#6B6E94]">
                Total waktu {formatTime(elapsed)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => resetQuiz()}
              className="h-[58px] w-full rounded-full bg-[#209A7B] font-extrabold text-white shadow-lg hover:bg-[#1C886C] active:scale-[0.98]"
            >
              ↻ Restart latihan
            </button>
          </section>
        ) : question ? (
          <section className="rounded-[28px] border border-white bg-white/90 p-5 shadow-[0_8px_30px_rgba(111,92,170,0.08)] sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <span className="rounded-full bg-[#F0E8FF] px-4 py-2 text-sm font-bold text-[#7546D8]">
                Soal {questionNumber} dari {totalQuestions}
              </span>

              <span className="rounded-full bg-[#E9FAF3] px-3 py-2 text-xs font-bold capitalize text-[#188B6D]">
                {question.difficulty}
              </span>

              <button
                type="button"
                onClick={() => resetQuiz()}
                aria-label="Restart latihan"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#EAE5F8] text-xl font-bold text-[#7546D8] hover:bg-[#F0E8FF]"
              >
                ↻
              </button>
            </div>

            <div className="mb-6 rounded-[24px] bg-[#E9FAF3] p-5 sm:p-7">
              {question.intro && (
                <p className="mb-3 text-sm font-semibold leading-relaxed text-[#55587E]">
                  {question.intro}
                </p>
              )}

              <p className="whitespace-pre-line text-base font-extrabold leading-relaxed text-[#222653]">
                {question.prompt}
              </p>

              {question.table && (
                <div className="mt-5 overflow-x-auto rounded-xl border border-[#D6EDE4] bg-white">
                  <table className="w-full min-w-[420px] border-collapse text-left text-sm">
                    <thead className="bg-[#DDF5EB]">
                      <tr>
                        {question.table.headers.map((header, index) => (
                          <th
                            key={`${header}-${index}`}
                            className="border-b border-[#D6EDE4] p-3 font-extrabold text-[#222653]"
                          >
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {question.table.rows.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                          {row.map((cell, cellIndex) => (
                            <td
                              key={cellIndex}
                              className="border-b border-[#EAE5F8] p-3 text-[#55587E] last:border-b-0"
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {question.type === "data-sufficiency" && question.statements && (
                <div className="mt-5 space-y-3">
                  <p className="text-sm font-bold text-[#222653]">
                    Apakah informasi berikut cukup untuk menjawab pertanyaan?
                  </p>

                  {question.statements.map((statement, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 rounded-xl border border-[#D6EDE4] bg-white p-4"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#DDF5EB] text-sm font-extrabold text-[#188B6D]">
                        {index + 1}
                      </span>

                      <p className="min-w-0 pt-1 text-sm font-semibold leading-relaxed text-[#55587E]">
                        {statement.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {question.type !== "data-sufficiency" && (
                <p className="mt-3 text-xs text-[#6B6E94]">
                  Gunakan penyederhanaan angka untuk menemukan jawaban.
                </p>
              )}
            </div>

            <div
              role="group"
              aria-label="Pilihan jawaban"
              className="space-y-3"
            >
              {question.choices.map((choice, index) => {
                const isSelected = selectedAnswer === choice.id;
                const showCorrect = submitted && choice.correct;
                const showWrong = submitted && isSelected && !choice.correct;

                let style =
                  "border-[#EAE5F8] bg-[#FCFBFF] hover:border-[#C9B5F8]";

                if (showCorrect) {
                  style = "border-[#209A7B] bg-[#E9FAF3]";
                } else if (showWrong) {
                  style = "border-[#E66A75] bg-[#FFF0F0]";
                } else if (isSelected) {
                  style = "border-[#8B5CF6] bg-[#F0E8FF]";
                }

                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={submitted}
                    onClick={() => handleAnswer(choice)}
                    className={`flex w-full items-start gap-3 rounded-2xl border-2 p-4 text-left transition ${style} disabled:cursor-default`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-sm font-extrabold text-[#7546D8] shadow-sm">
                      {String.fromCharCode(65 + index)}
                    </span>

                    <span className="min-w-0 flex-1 pt-1">
                      <span className="block break-words text-sm font-semibold leading-relaxed text-[#222653]">
                        {choice.text}
                      </span>

                      {showCorrect && (
                        <span className="mt-2 block text-sm font-bold text-[#188B6D]">
                          ✓ Jawaban benar
                        </span>
                      )}

                      {showWrong && (
                        <span className="mt-2 block text-sm font-bold text-[#C84F5A]">
                          ✕ Jawaban belum tepat
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {submitted && selectedChoice && (
              <div
                aria-live="polite"
                className={`mt-5 rounded-2xl p-4 ${
                  selectedChoice.correct
                    ? "bg-[#E9FAF3] text-[#188B6D]"
                    : "bg-[#FFF0F0] text-[#C84F5A]"
                }`}
              >
                <p className="font-extrabold">
                  {selectedChoice.correct
                    ? "Benar! Bagus."
                    : "Belum tepat, tetap semangat!"}
                </p>

                <div className="mt-2 space-y-1 text-sm">
                  {question.explanation.map((line, index) => (
                    <p key={index}>{line}</p>
                  ))}
                </div>
              </div>
            )}

            {submitted && (
              <button
                type="button"
                onClick={handleNext}
                className="mt-5 flex h-[58px] w-full items-center justify-center rounded-full bg-[#209A7B] font-extrabold text-white shadow-lg hover:bg-[#1C886C] active:scale-[0.98]"
              >
                {questionNumber === totalQuestions
                  ? "Lihat hasil latihan"
                  : "Soal berikutnya →"}
              </button>
            )}

            <p className="mt-4 text-center text-xs text-[#6B6E94]">
              {submitted
                ? "Pelajari hasilnya sebelum lanjut."
                : "Pilih satu jawaban yang menurutmu benar."}
            </p>
          </section>
        ) : (
          <p className="text-center text-sm text-[#6B6E94]">
            Menyiapkan soal...
          </p>
        )}
      </div>
    </main>
  );
}
