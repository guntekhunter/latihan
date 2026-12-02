"use client";

import { useEffect, useState } from "react";

type StreakAlertProps = {
  streak: number;
  target?: number;
  onClose: () => void;
};

export default function StreakAlert({
  streak,
  target = 5,
  onClose,
}: StreakAlertProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setVisible(true);
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#252044]/40 p-4 backdrop-blur-sm transition-opacity duration-300 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="streak-title"
        className={`relative w-full max-w-sm overflow-hidden rounded-[28px] border border-white bg-white p-7 text-center shadow-2xl transition-all duration-500 ${
          visible ? "translate-y-0 scale-100" : "translate-y-8 scale-90"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        {/* Confetti */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <span className="confetti confetti-1 absolute left-[12%] top-8 h-3 w-2 rotate-12 rounded-sm bg-[#FBBF24]" />
          <span className="confetti confetti-2 absolute right-[14%] top-12 h-3 w-2 -rotate-12 rounded-sm bg-[#A78BFA]" />
          <span className="confetti confetti-3 absolute left-[20%] top-24 h-2 w-2 rounded-full bg-[#34D399]" />
          <span className="confetti confetti-4 absolute right-[22%] top-20 h-2 w-2 rounded-full bg-[#FB7185]" />
        </div>

        {/* Streak icon */}
        <div className="relative mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-[#FFF1C2] to-[#FFE0D2]">
          <div className="streak-pulse absolute inset-0 rounded-full bg-[#FDBA74]/30" />

          <svg
            className="relative h-16 w-16 drop-shadow-md"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M35 5C38 19 51 20 51 37C51 49 42 58 30 58C18 58 10 50 10 38C10 29 16 22 23 16C22 27 29 29 30 30C35 22 37 15 35 5Z"
              fill="#FB923C"
            />
            <path
              d="M32 32C35 38 42 40 42 47C42 53 37 57 31 57C24 57 20 52 20 46C20 41 24 37 27 34C27 40 30 41 32 42C34 38 33 35 32 32Z"
              fill="#FACC15"
            />
          </svg>

          <span className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-4 border-white bg-[#826DF8] text-sm font-extrabold text-white">
            {streak}
          </span>
        </div>

        <p className="mb-2 inline-flex rounded-full bg-[#FFF4D6] px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#B7791F]">
          Ashiik deeeh!
        </p>

        <h2
          id="streak-title"
          className="mb-2 text-2xl font-extrabold tracking-tight text-[#252044]"
        >
          {streak} Jawaban Bettol Trus
        </h2>

        <p className="mb-6 text-sm leading-6 text-[#85829E]">
          Kamu berhasil menjawab {streak} soal berturut-turut dengan benar.
          Lanjutkan terus!
        </p>

        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="w-full rounded-2xl bg-[#1FC578] px-5 py-3.5 font-bold text-white shadow-lg shadow-[#1FC578]/20 transition hover:-translate-y-0.5 hover:bg-[#18AD68] active:scale-[0.98]"
        >
          Lanjut
          <span className="ml-2" aria-hidden="true">
            →
          </span>
        </button>

        <p className="mt-3 text-xs text-[#85829E]">
          Berikutnya, raih {target} jawaban benar lagi!
        </p>
      </div>

      <style jsx>{`
        @keyframes confetti-fall {
          0% {
            transform: translateY(-8px) rotate(0deg);
            opacity: 0;
          }
          25% {
            opacity: 1;
          }
          100% {
            transform: translateY(24px) rotate(90deg);
            opacity: 0;
          }
        }

        @keyframes streak-pulse {
          0%,
          100% {
            transform: scale(1);
            opacity: 0.35;
          }
          50% {
            transform: scale(1.15);
            opacity: 0.8;
          }
        }

        .confetti {
          animation: confetti-fall 1.5s ease-in-out infinite;
        }

        .confetti-2 {
          animation-delay: 0.25s;
        }

        .confetti-3 {
          animation-delay: 0.5s;
        }

        .confetti-4 {
          animation-delay: 0.75s;
        }

        .streak-pulse {
          animation: streak-pulse 1.6s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .confetti,
          .streak-pulse {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
