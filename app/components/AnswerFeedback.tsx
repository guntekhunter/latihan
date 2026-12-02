"use client";

type AnswerFeedbackProps = {
  result: number;
  a: number;
  b: number;
};

export default function AnswerFeedback({ result, a, b }: AnswerFeedbackProps) {
  return (
    <div
      aria-live="polite"
      className="mt-5 rounded-2xl border border-[#FFD9D9] bg-[#FFF0F0] p-4"
    >
      <div className="flex items-center gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D64545] text-xl font-bold text-white"
          aria-hidden="true"
        >
          !
        </div>

        <div>
          <p className="font-extrabold text-[#B8323E]">Salah Goblok!</p>

          <p className="mt-1 text-sm text-[#4E5175]">Yang betul {result}.</p>
        </div>
      </div>

      <div className="mt-4 rounded-xl bg-white/95 py-3 text-center text-lg font-extrabold">
        {result}
      </div>

      <div className="mt-4 rounded-xl bg-white/80 p-4">
        <p className="mb-3 text-sm font-bold text-[#4E5175]">Dari:</p>

        <div className="space-y-2">
          {Array.from({ length: a }, (_, index) => index + 1)
            .reverse()
            .map((multiplier) => {
              return (
                <div
                  key={multiplier}
                  className={`flex items-center rounded-lg${
                    multiplier === a
                      ? "font-extrabold text-[#16834A]"
                      : "text-[#4E5175]"
                  }`}
                >
                  <span>
                    {multiplier} × {b}
                  </span>

                  <span>= {multiplier * b}</span>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
