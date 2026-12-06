"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, Eye, Square, Volume2 } from "lucide-react";
import { QuestionPassage } from "@/lib/passages";

interface PassageIntroCardProps {
  passage: QuestionPassage;
  onStartQuestions: () => void;
}

function splitIntoClearSentences(text: string): string[] {
  const parts = text
    .split(/(?<=[।.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [text];
}

export function PassageIntroCard({
  passage,
  onStartQuestions,
}: PassageIntroCardProps) {
  const [speaking, setSpeaking] = useState(false);
  const [readMode, setReadMode] = useState<"choice" | "self" | "aloud">(
    "choice"
  );
  const cancelledRef = useRef(false);

  function stopSpeech() {
    cancelledRef.current = true;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [passage.passageId]);

  function pickVoice(lang: "hi-IN" | "en-US"): SpeechSynthesisVoice | null {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return null;
    }
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;
    const prefix = lang.slice(0, 2).toLowerCase();
    return (
      voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ||
      null
    );
  }

  function handleReadAloud() {
    setReadMode("aloud");
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    stopSpeech();
    cancelledRef.current = false;

    const sentences = splitIntoClearSentences(passage.text);
    const chosenVoice = pickVoice(passage.lang);
    setSpeaking(true);

    let index = 0;

    const speakNext = () => {
      if (cancelledRef.current || index >= sentences.length) {
        setSpeaking(false);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(sentences[index]);
      utterance.lang = passage.lang;
      if (chosenVoice) {
        utterance.voice = chosenVoice;
      }
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      index += 1;
      utterance.onend = () => {
        if (cancelledRef.current) {
          setSpeaking(false);
          return;
        }
        setTimeout(speakNext, 180);
      };
      utterance.onerror = () => {
        if (cancelledRef.current || index >= sentences.length) {
          setSpeaking(false);
          return;
        }
        setTimeout(speakNext, 180);
      };

      window.speechSynthesis.speak(utterance);
    };

    speakNext();
  }

  function handleStart() {
    stopSpeech();
    onStartQuestions();
  }

  return (
    <section className="eye-safe-card p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-teal-200/85 px-3 py-1 text-xs font-black text-teal-950">
          <BookOpen className="h-3.5 w-3.5 text-teal-800" />
          <span>संदर्भ अनुच्छेद • {passage.rangeLabel}</span>
        </span>
        <span className="rounded-xl bg-amber-200/85 px-3 py-1 text-xs font-black text-amber-950">
          {passage.heading}
        </span>
      </div>

      <div className="rounded-2xl border border-stone-300/80 bg-[#e6e2d6] p-4 sm:p-5">
        <p className="text-base sm:text-lg font-extrabold leading-relaxed text-stone-900">
          {passage.text}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleReadAloud}
          className={`btn-3d-rich inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-black ${
            readMode === "aloud" ? "btn-emerald-3d" : "btn-gold-3d"
          }`}
        >
          <Volume2 className="h-4 w-4" />
          <span>
            {speaking ? "धीरे-धीरे पढ़ा जा रहा है..." : "ज़ोर से सुनें (Read Aloud)"}
          </span>
        </button>

        {speaking && (
          <button
            type="button"
            onClick={stopSpeech}
            className="btn-3d-rich btn-coral-3d inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-black"
          >
            <Square className="h-3.5 w-3.5" />
            <span>रोकें</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            stopSpeech();
            setReadMode("self");
          }}
          className={`btn-3d-rich inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-black ${
            readMode === "self"
              ? "bg-stone-800 text-stone-50"
              : "bg-[#dcd7cb] text-stone-900 border border-stone-300"
          }`}
        >
          <Eye className="h-4 w-4" />
          <span>मैं खुद पढ़ूँगा (Read by Own)</span>
        </button>
      </div>

      <div className="flex items-center justify-between border-t border-stone-300/70 pt-4">
        <span className="text-xs font-extrabold text-stone-600">
          {readMode === "aloud"
            ? "साफ़ और धीमी आवाज़ सुनकर तैयार होने पर अगले 5 सवाल शुरू करें।"
            : readMode === "self"
            ? "अनुच्छेद पढ़ लिया हो तो अगले 5 सवाल शुरू करें।"
            : "पहले अनुच्छेद सुनें या खुद पढ़ें, फिर सवाल शुरू करें।"}
        </span>

        <button
          type="button"
          onClick={handleStart}
          className="btn-3d-rich btn-indigo-3d inline-flex items-center gap-2 px-5 py-3 text-sm font-black"
        >
          <span>सवाल शुरू करें</span>
          <ArrowRight className="h-4 w-4 text-amber-300" />
        </button>
      </div>
    </section>
  );
}