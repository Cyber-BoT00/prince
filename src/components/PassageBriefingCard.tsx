"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, Play, Square, Volume2 } from "lucide-react";

interface PassageBriefingCardProps {
  passageTitle: string;
  passageText: string;
  passageLang: "hi-IN" | "en-IN";
  batchNumber: number;
  questionRangeLabel: string;
  onStartQuestions: () => void;
}

export function PassageBriefingCard({
  passageTitle,
  passageText,
  passageLang,
  batchNumber,
  questionRangeLabel,
  onStartQuestions,
}: PassageBriefingCardProps) {
  const [speaking, setSpeaking] = useState(false);
  const [readMode, setReadMode] = useState<"none" | "aloud" | "self">("none");

  function stopSpeech() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }

  useEffect(() => {
    return () => stopSpeech();
  }, [passageText]);

  function handleReadAloud() {
    setReadMode("aloud");
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(passageText);
    utterance.lang = passageLang;
    utterance.rate = 0.95;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  function handleReadSelf() {
    stopSpeech();
    setReadMode("self");
  }

  function handleContinue() {
    stopSpeech();
    onStartQuestions();
  }

  return (
    <div className="eye-safe-card p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-xl bg-teal-200/85 px-3 py-1 text-xs font-black text-teal-950">
          सेट #{batchNumber} • {questionRangeLabel}
        </span>
        <span className="rounded-xl bg-amber-200/85 px-3 py-1 text-xs font-black text-amber-950">
          पहले संदर्भ अनुच्छेद पढ़ें
        </span>
      </div>

      <div>
        <div className="text-xs font-black text-teal-800">{passageTitle}</div>
        <h2 className="mt-1 text-xl font-black text-stone-900">
          आगे आने वाले 5 सवालों का परिचय
        </h2>
      </div>

      <div className="rounded-2xl border border-stone-300/85 bg-[#e6e2d6] p-4 sm:p-5 text-sm sm:text-base font-bold leading-relaxed text-stone-900">
        {passageText}
      </div>

      {/* ज़ोर से पढ़ें या खुद पढ़ें के विकल्प */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleReadAloud}
          className={`btn-3d-rich inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-black ${
            readMode === "aloud"
              ? "btn-emerald-3d"
              : "bg-[#dcd7cb] text-stone-900 border border-stone-300"
          }`}
        >
          <Volume2 className="h-4 w-4" />
          <span>ज़ोर से पढ़ें (Read Aloud)</span>
        </button>

        {speaking && (
          <button
            type="button"
            onClick={stopSpeech}
            className="btn-3d-rich btn-coral-3d inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-black"
          >
            <Square className="h-3.5 w-3.5" />
            <span>आवाज़ रोकें</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleReadSelf}
          className={`btn-3d-rich inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-black ${
            readMode === "self"
              ? "btn-gold-3d"
              : "bg-[#dcd7cb] text-stone-900 border border-stone-300"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>खुद पढ़ें (Read on Own)</span>
        </button>
      </div>

      <div className="pt-2">
        <button
          type="button"
          onClick={handleContinue}
          className="btn-3d-rich btn-indigo-3d inline-flex items-center gap-2 px-5 py-3 text-sm font-black"
        >
          <Play className="h-4 w-4 text-amber-300" />
          <span>सवाल शुरू करें (5 सवाल)</span>
        </button>
      </div>
    </div>
  );
}