"use client";

import React from "react";
import { PassageReader } from "@/components/PassageReader";

interface PassageBriefingCardProps {
  chapterTitle?: string;
  passageText: string;
  lang?: "hi-IN" | "en-IN" | "en-US";
}

export function PassageBriefingCard({
  chapterTitle,
  passageText,
  lang = "hi-IN",
}: PassageBriefingCardProps) {
  return (
    <div className="eye-safe-card space-y-4 p-5 sm:p-6">
      {chapterTitle && (
        <h2 className="text-lg sm:text-xl font-black text-stone-900">
          {chapterTitle}
        </h2>
      )}

      <p className="text-sm sm:text-base font-bold leading-relaxed text-stone-800">
        {passageText}
      </p>

      <PassageReader
        chapterTitle={chapterTitle}
        passageText={passageText}
        lang={lang}
        defaultTone="polite-strict"
      />
    </div>
  );
}