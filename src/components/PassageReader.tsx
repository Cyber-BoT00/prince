"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, ShieldAlert, Volume2 } from "lucide-react";

export type VoiceToneMode = "polite-strict" | "strict-command" | "warm-guide";

interface PassageReaderProps {
  passageText: string;
  chapterTitle?: string;
  lang?: "hi-IN" | "en-IN" | "en-US";
  defaultTone?: VoiceToneMode;
}

const TONE_PRESETS: Record<
  VoiceToneMode,
  {
    label: string;
    pitch: number;
    rate: number;
    prefix: string;
    suffix: string;
  }
> = {
  "polite-strict": {
    label: "Polite & Strict",
    pitch: 0.86,
    rate: 0.96,
    prefix: "Listen carefully and stay focused. ",
    suffix: " Read every line with discipline.",
  },
  "strict-command": {
    label: "Strict Mentor",
    pitch: 0.8,
    rate: 0.93,
    prefix: "Attention. No distractions. ",
    suffix: " Understand each point clearly before continuing.",
  },
  "warm-guide": {
    label: "Expressive & Warm",
    pitch: 0.92,
    rate: 0.98,
    prefix: "Let us read this passage with clear focus. ",
    suffix: " Keep your concentration sharp.",
  },
};

function pickBoldMaleVoice(
  voices: SpeechSynthesisVoice[],
  preferredLang: string
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const maleKeywords = [
    "male",
    "ravi",
    "prabhat",
    "madhur",
    "google uk english male",
    "microsoft ryan",
    "microsoft prabhat",
    "microsoft ravi",
    "alex",
    "daniel",
    "arthur",
    "george",
  ];

  const langPrefix = preferredLang.split("-")[0].toLowerCase();

  const scored = voices.map((v) => {
    const nameLower = v.name.toLowerCase();
    const langLower = v.lang.toLowerCase();

    let score = 0;
    if (langLower === preferredLang.toLowerCase()) score += 40;
    else if (langLower.startsWith(langPrefix)) score += 25;

    if (maleKeywords.some((kw) => nameLower.includes(kw))) score += 50;
    if (
      nameLower.includes("female") ||
      nameLower.includes("heera") ||
      nameLower.includes("swara") ||
      nameLower.includes("zira") ||
      nameLower.includes("aria")
    ) {
      score -= 40;
    }

    return { voice: v, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.voice ?? voices[0];
}

export function PassageReader({
  passageText,
  chapterTitle,
  lang = "hi-IN",
  defaultTone = "polite-strict",
}: PassageReaderProps) {
  const [tone, setTone] = useState<VoiceToneMode>(defaultTone);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>("");
  const [supported, setSupported] = useState(true);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSupported(false);
      return;
    }

    const synth = window.speechSynthesis;

    function loadVoices() {
      const list = synth.getVoices();
      if (!list.length) return;
      setVoices(list);
      const chosen = pickBoldMaleVoice(list, lang);
      if (chosen) {
        setSelectedVoiceUri((prev) => prev || chosen.voiceURI);
      }
    }

    loadVoices();
    synth.addEventListener("voiceschanged", loadVoices);

    return () => {
      synth.removeEventListener("voiceschanged", loadVoices);
      synth.cancel();
    };
  }, [lang]);

  function buildExpressiveScript(
    raw: string,
    selectedTone: VoiceToneMode
  ): string {
    const preset = TONE_PRESETS[selectedTone];
    const pacedText = raw
      .replace(/\s+/g, " ")
      .replace(/([,;:])\s*/g, "$1 ... ")
      .replace(/([.!?।])\s*/g, "$1 .. ")
      .trim();

    const titlePart = chapterTitle ? `${chapterTitle}. ` : "";
    return `${preset.prefix}${titlePart}${pacedText}${preset.suffix}`;
  }

  function handlePlay() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSupported(false);
      return;
    }

    const synth = window.speechSynthesis;

    if (paused && synth.paused) {
      synth.resume();
      setPaused(false);
      setSpeaking(true);
      return;
    }

    synth.cancel();

    const preset = TONE_PRESETS[tone];
    const utterance = new SpeechSynthesisUtterance(
      buildExpressiveScript(passageText, tone)
    );

    const activeVoice =
      voices.find((v) => v.voiceURI === selectedVoiceUri) ||
      pickBoldMaleVoice(voices, lang);

    if (activeVoice) {
      utterance.voice = activeVoice;
      utterance.lang = activeVoice.lang;
    } else {
      utterance.lang = lang;
    }

    utterance.pitch = preset.pitch;
    utterance.rate = preset.rate;
    utterance.volume = 1;

    utterance.onstart = () => {
      setSpeaking(true);
      setPaused(false);
    };

    utterance.onend = () => {
      setSpeaking(false);
      setPaused(false);
    };

    utterance.onerror = () => {
      setSpeaking(false);
      setPaused(false);
    };

    utteranceRef.current = utterance;
    synth.speak(utterance);
  }

  function handlePause() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    if (synth.speaking && !synth.paused) {
      synth.pause();
      setPaused(true);
      setSpeaking(false);
    }
  }

  function handleStop() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
    setPaused(false);
  }

  if (!supported) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-100/80 p-3 text-xs font-bold text-amber-950">
        Voice synthesis is not supported in this browser.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-stone-300/90 bg-[#e8e4d8] p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-stone-900 text-amber-300">
            <Volume2 className="h-4 w-4" />
          </span>
          <div>
            <div className="text-xs font-black text-stone-900">
              AI Male Voice Reader
            </div>
            <div className="text-[11px] font-bold text-stone-600">
              Bold • Expressive • Polite & Strict
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value as VoiceToneMode)}
            aria-label="Voice Tone"
            className="rounded-xl border border-stone-300 bg-[#f5f3ed] px-3 py-1.5 text-xs font-black text-stone-900"
          >
            <option value="polite-strict">Polite & Strict</option>
            <option value="strict-command">Strict Mentor</option>
            <option value="warm-guide">Expressive & Warm</option>
          </select>

          {voices.length > 0 && (
            <select
              value={selectedVoiceUri}
              onChange={(e) => setSelectedVoiceUri(e.target.value)}
              aria-label="Voice Selection"
              className="max-w-[190px] rounded-xl border border-stone-300 bg-[#f5f3ed] px-2.5 py-1.5 text-xs font-bold text-stone-900"
            >
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handlePlay}
          className="btn-3d-rich btn-indigo-3d inline-flex items-center gap-1.5 px-4 py-2 text-xs font-black"
        >
          <Play className="h-3.5 w-3.5 text-amber-300" />
          <span>{paused ? "Resume" : "Read Passage"}</span>
        </button>

        <button
          type="button"
          onClick={handlePause}
          disabled={!speaking}
          className="btn-3d-rich btn-gold-3d inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-black disabled:opacity-50"
        >
          <Pause className="h-3.5 w-3.5 text-stone-950" />
          <span>Pause</span>
        </button>

        <button
          type="button"
          onClick={handleStop}
          className="btn-3d-rich btn-coral-3d inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-black"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Stop</span>
        </button>

        <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-extrabold text-stone-700">
          <ShieldAlert className="h-3.5 w-3.5 text-teal-800" />
          <span>{speaking ? "Speaking..." : paused ? "Paused" : "Ready"}</span>
        </span>
      </div>
    </div>
  );
}