"use client";

import React from "react";

export function PlayStoreLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-label="Google Play Store"
      fill="none"
    >
      <path
        d="M3.61 1.814L13.793 12 3.61 22.186a1.98 1.98 0 0 1-.46-1.31V3.124c0-.51.18-.97.46-1.31Z"
        fill="#4285F4"
      />
      <path
        d="M17.27 8.52L5.58 1.81c-.78-.45-1.54-.34-1.97.31L13.793 12l3.477-3.48Z"
        fill="#34A853"
      />
      <path
        d="M20.54 10.39l-3.27-1.87L13.793 12l3.477 3.48 3.27-1.87c.94-.54.94-2.68 0-3.22Z"
        fill="#FBBC05"
      />
      <path
        d="M13.793 12L3.61 21.876c.43.65 1.19.76 1.97.31l11.69-6.71L13.793 12Z"
        fill="#EA4335"
      />
    </svg>
  );
}

function AndroidMiniIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      fill="#3DDC84"
    >
      <path d="M7.2 6.4 5.6 3.7a.5.5 0 0 1 .86-.5L8.1 6a7.2 7.2 0 0 1 7.8 0l1.64-2.8a.5.5 0 0 1 .86.5l-1.6 2.7A6.5 6.5 0 0 1 19 11.5H5a6.5 6.5 0 0 1 2.2-5.1Zm2.3 2.6a.8.8 0 1 0 0-1.6.8.8 0 0 0 0 1.6Zm5 0a.8.8 0 1 0 0-1.6.8.8 0 0 0 0 1.6Z" />
    </svg>
  );
}

interface PlayStoreGiftCardProps {
  coins: number;
  rewardLabel: string;
  minDaysAtCap: number;
  canClaim: boolean;
  buttonLabel: string;
  onClaim: () => void;
}

export function PlayStoreGiftCard({
  coins,
  rewardLabel,
  minDaysAtCap,
  canClaim,
  buttonLabel,
  onClaim,
}: PlayStoreGiftCardProps) {
  return (
    <div className="giftcard-metallic flex flex-col justify-between p-5 text-slate-900">
      <div
        className="pointer-events-none absolute -top-10 -left-10 h-28 w-44 rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 opacity-85"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-12 -right-10 h-28 w-48 rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-blue-600 opacity-85"
        aria-hidden="true"
      />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="rounded-xl bg-slate-900 px-3 py-1 text-[11px] font-black tracking-wider text-white shadow">
          REDEEM CODE
        </span>
        <span className="rounded-xl bg-amber-300 px-3 py-1 text-xs font-black text-slate-950 shadow">
          {coins} सिक्के
        </span>
      </div>

      <div className="relative z-10 my-4 flex flex-col items-center text-center">
        <div className="flex items-center gap-2.5">
          <PlayStoreLogo className="h-9 w-9 shrink-0" />
          <div className="text-left leading-none">
            <div className="text-lg font-extrabold tracking-tight text-slate-800">
              Google Play
            </div>
            <div className="mt-0.5 text-[10px] font-black tracking-[0.22em] text-slate-600">
              GIFT CARD
            </div>
          </div>
        </div>

        <div className="mt-3 rounded-2xl border border-slate-200 bg-white/95 px-4 py-1.5 shadow-sm">
          <span className="mr-2 text-[10px] font-black uppercase tracking-wider text-slate-500">
            AMOUNT
          </span>
          <span className="text-2xl font-black text-indigo-950">
            {rewardLabel}
          </span>
        </div>

        <div className="mt-2 text-[11px] font-bold text-slate-700">
          लगभग {minDaysAtCap} दिन • सिर्फ़ रविवार (हफ्ते में 1 बार)
        </div>
      </div>

      <div className="relative z-10 flex items-center gap-2.5">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 shadow"
          title="Android"
        >
          <AndroidMiniIcon className="h-6 w-6" />
        </div>

        <button
          type="button"
          onClick={onClaim}
          className={`btn-3d-rich flex-1 py-2.5 text-xs sm:text-sm font-black ${
            canClaim
              ? "btn-emerald-3d"
              : "bg-slate-200 text-slate-600 shadow-[0_4px_0_#cbd5e1]"
          }`}
        >
          {buttonLabel}
        </button>
      </div>
    </div>
  );
}