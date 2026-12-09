"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  Lock,
  Volume2,
  XCircle,
} from "lucide-react";
import { TopHud, Coin3DIcon } from "@/components/TopHud";
import { LoginGate } from "@/components/LoginGate";
import { isPlayerLoggedIn, loginPlayerAsync, syncAccountProgress } from "@/lib/auth";
import { QUESTIONS } from "@/data/questions";
import {
  ActivityHistoryEntry,
  LocalPlayerState,
  McqItem,
  SUBJECTS,
  SubjectSlug,
  TIER_INFO,
  TierNumber,
  getSubjectDailyAnswered,
  getTierCompletionPct,
  getTodayKey,
  isTierUnlocked,
  loadPlayerState,
  savePlayerState,
} from "@/lib/gameRules";

export default function SubjectPlayPage() {
  const params = useParams<{ slug: string }>();
  const slug = (params?.slug || "hindi") as SubjectSlug;

  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [state, setState] = useState<LocalPlayerState | null>(null);
  const [selectedTier, setSelectedTier] = useState<TierNumber>(1);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string>("");

  const subjectMeta = useMemo(
    () => SUBJECTS.find((s) => s.slug === slug) ?? SUBJECTS[0],
    [slug]
  );

  useEffect(() => {
    let active = true;
    async function init() {
      const authed = isPlayerLoggedIn();
      if (!active) return;
      setLoggedIn(authed);

      if (authed) {
        const localFirst = loadPlayerState();
        setState(localFirst);
        const synced = await loginPlayerAsync();
        if (active) {
          // Keep whichever coin count is higher so stale cloud data never wipes new coins
          const merged: LocalPlayerState =
            localFirst.totalCoins > synced.totalCoins
              ? { ...synced, totalCoins: localFirst.totalCoins }
              : synced;
          setState(merged);
          savePlayerState(merged);
        }
      }

      if (active) setReady(true);
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  const tierQuestions = useMemo<McqItem[]>(() => {
    return QUESTIONS.filter(
      (q) =>
        q.subject === subjectMeta.slug &&
        (q.tier === selectedTier || Number(q.level) === selectedTier)
    );
  }, [subjectMeta.slug, selectedTier]);

  useEffect(() => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setFeedbackBanner("");
  }, [selectedTier, slug]);

  if (!ready) return null;

  if (!loggedIn || !state) {
    return (
      <div className="theme-subject-play-3d min-h-screen">
        <LoginGate
          onSuccess={async (logged) => {
            setState(logged);
            setLoggedIn(true);
            const synced = await loginPlayerAsync();
            setState(synced);
          }}
        />
      </div>
    );
  }

  const currentQuestion = tierQuestions[currentIndex] ?? null;
  const dailyAnswered = getSubjectDailyAnswered(state, subjectMeta.slug);
  const todayKey = getTodayKey();

  function handleSpeak(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = subjectMeta.slug === "english" ? "en-IN" : "hi-IN";
    window.speechSynthesis.speak(utter);
  }

  function handleSelectOption(optionIdx: number) {
    if (!state || !currentQuestion || selectedOption !== null) return;

    setSelectedOption(optionIdx);

    const isCorrect = optionIdx === currentQuestion.correctIndex;
    const prevTierProg = state.tierProgress[subjectMeta.slug][selectedTier];
    const alreadyCorrect = prevTierProg.correctIds.includes(currentQuestion.id);
    const alreadyAttempted = prevTierProg.attemptedIds.includes(currentQuestion.id);

    const remainingDailyCap = Math.max(
      0,
      state.dailyCoinCap - state.coinsEarnedToday
    );

    let coinDelta = 0;
    let nextCoinsEarnedToday = state.coinsEarnedToday;

    if (isCorrect) {
      if (!alreadyCorrect && remainingDailyCap > 0) {
        coinDelta = Math.min(state.correctPoints, remainingDailyCap);
        nextCoinsEarnedToday += coinDelta;
      }
    } else {
      coinDelta = -Math.min(state.totalCoins, state.wrongPenalty);
    }

    const nextTotalCoins = Math.max(0, state.totalCoins + coinDelta);

    const prevDaily = state.dailyBySubject[subjectMeta.slug] ?? {
      date: todayKey,
      questionsAnswered: 0,
      answeredIds: [],
    };
    const isNewDailyQ = !prevDaily.answeredIds.includes(currentQuestion.id);

    const nextDailyBySubject = {
      ...state.dailyBySubject,
      [subjectMeta.slug]: {
        date: todayKey,
        questionsAnswered: isNewDailyQ
          ? prevDaily.questionsAnswered + 1
          : prevDaily.questionsAnswered,
        answeredIds: isNewDailyQ
          ? [...prevDaily.answeredIds, currentQuestion.id]
          : prevDaily.answeredIds,
      },
    };

    const nextTierProgress = {
      ...state.tierProgress,
      [subjectMeta.slug]: {
        ...state.tierProgress[subjectMeta.slug],
        [selectedTier]: {
          attemptedIds: alreadyAttempted
            ? prevTierProg.attemptedIds
            : [...prevTierProg.attemptedIds, currentQuestion.id],
          correctIds:
            isCorrect && !alreadyCorrect
              ? [...prevTierProg.correctIds, currentQuestion.id]
              : prevTierProg.correctIds,
        },
      },
    };

    const nextSubjectsPlayed = state.subjectsPlayedToday.includes(subjectMeta.slug)
      ? state.subjectsPlayedToday
      : [...state.subjectsPlayedToday, subjectMeta.slug];

    const newActivity: ActivityHistoryEntry = {
      id: `q-${Date.now()}`,
      summary: `${subjectMeta.title} (${TIER_INFO[selectedTier].name}): ${
        isCorrect ? "सही उत्तर" : "गलत उत्तर"
      }`,
      coinDelta,
      dateTime: new Date().toLocaleString("hi-IN"),
      dateKey: todayKey,
    };

    const updated: LocalPlayerState = {
      ...state,
      todayDate: todayKey,
      totalCoins: nextTotalCoins,
      coinsEarnedToday: nextCoinsEarnedToday,
      subjectsPlayedToday: nextSubjectsPlayed,
      dailyBySubject: nextDailyBySubject,
      tierProgress: nextTierProgress,
      activityHistory: [newActivity, ...(state.activityHistory ?? [])].slice(0, 100),
    };

    setState(updated);
    savePlayerState(updated);
    void syncAccountProgress(updated);

    if (isCorrect) {
      if (coinDelta > 0) {
        setFeedbackBanner(
          `शाबाश! सही उत्तर — +${coinDelta} सिक्के जुड़ गए (कुल: ${nextTotalCoins} सिक्के)।`
        );
      } else if (alreadyCorrect) {
        setFeedbackBanner("सही उत्तर! इस प्रश्न के सिक्के पहले ही मिल चुके हैं।");
      } else {
        setFeedbackBanner(
          `सही उत्तर! आज की दैनिक सिक्का सीमा (${state.dailyCoinCap}) पूरी हो गई है।`
        );
      }
    } else {
      setFeedbackBanner(
        coinDelta < 0
          ? `गलत उत्तर (${coinDelta} सिक्का)। सही उत्तर नीचे देखें।`
          : "गलत उत्तर। सही उत्तर नीचे देखें।"
      );
    }
  }

  function handleNextQuestion() {
    if (currentIndex + 1 < tierQuestions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setFeedbackBanner("");
    }
  }

  return (
    <div className="theme-subject-play-3d min-h-screen text-slate-950">
      <TopHud state={state} />

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
        {/* Top Subject Header */}
        <section className="box-3d-glass p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-blue-500 bg-white px-3 py-1 text-xs font-black text-blue-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>होम पर लौटें</span>
              </Link>
              <h1 className="text-3d-title text-2xl sm:text-3xl font-black text-slate-950">
                {subjectMeta.title} • {subjectMeta.bookName}
              </h1>
              <p className="text-xs sm:text-sm font-bold text-slate-800">
                आज हल किए गए प्रश्न: <strong>{dailyAnswered}</strong> • आज के सिक्के:{" "}
                <strong>
                  {state.coinsEarnedToday}/{state.dailyCoinCap}
                </strong>
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border-2 border-amber-500 bg-amber-100 px-4 py-2 text-sm sm:text-base font-black text-amber-950">
              <Coin3DIcon className="h-6 w-6" />
              <span>{state.totalCoins} सिक्के</span>
            </div>
          </div>

          {/* Tier Selector */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {([1, 2, 3, 4] as TierNumber[]).map((t) => {
              const unlocked = isTierUnlocked(state, subjectMeta.slug, t);
              const pct = getTierCompletionPct(state, subjectMeta.slug, t);
              const active = selectedTier === t;

              return (
                <button
                  key={t}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => setSelectedTier(t)}
                  className={`rounded-2xl border-2 px-3 py-2 text-left text-xs font-black transition ${
                    active
                      ? "border-green-700 bg-green-600 text-white"
                      : unlocked
                        ? "border-blue-500 bg-white text-slate-950"
                        : "border-slate-300 bg-slate-100 text-slate-500 cursor-not-allowed"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span>{TIER_INFO[t].name}</span>
                    {!unlocked && <Lock className="h-3.5 w-3.5" />}
                  </div>
                  <div className="mt-0.5 text-[11px] opacity-90">
                    {TIER_INFO[t].difficultyLabel} ({pct}%)
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Question Card */}
        {!currentQuestion ? (
          <section className="box-3d-slab p-6 text-center text-sm font-black text-slate-900">
            इस लेवल में अभी कोई प्रश्न उपलब्ध नहीं है।
          </section>
        ) : (
          <section className="box-3d-slab space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-blue-500 bg-blue-100 px-3 py-1 text-xs font-black text-blue-950">
                <BookOpen className="h-3.5 w-3.5" />
                <span>{currentQuestion.chapter}</span>
              </span>
              <span className="rounded-xl border-2 border-amber-500 bg-amber-100 px-3 py-1 text-xs font-black text-amber-950">
                प्रश्न {currentIndex + 1} / {tierQuestions.length}
              </span>
            </div>

            {currentQuestion.passage && (
              <div className="rounded-2xl border-2 border-orange-400 bg-orange-50 p-4 text-sm font-bold leading-relaxed text-slate-950">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-orange-800">
                    पाठ्यपुस्तक संदर्भ (Passage)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSpeak(currentQuestion.passage || "")}
                    className="inline-flex items-center gap-1 rounded-full border border-orange-500 bg-white px-2.5 py-1 text-xs font-black text-orange-900"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>सुनें</span>
                  </button>
                </div>
                <p>{currentQuestion.passage}</p>
              </div>
            )}

            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg sm:text-xl font-black leading-snug text-slate-950">
                {currentQuestion.question}
              </h2>
              <button
                type="button"
                onClick={() => handleSpeak(currentQuestion.question)}
                className="btn-3d-glossy btn-3d-amber shrink-0 p-2.5"
                title="प्रश्न सुनें"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3">
              {currentQuestion.options.map((opt, idx) => {
                const isChosen = selectedOption === idx;
                const isRight = idx === currentQuestion.correctIndex;
                let styleClass =
                  "border-blue-400 bg-white text-slate-950 hover:border-orange-500";

                if (selectedOption !== null) {
                  if (isRight) {
                    styleClass = "border-green-700 bg-green-100 text-green-950";
                  } else if (isChosen) {
                    styleClass = "border-red-600 bg-red-100 text-red-950";
                  } else {
                    styleClass = "border-slate-300 bg-slate-50 text-slate-600";
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={selectedOption !== null}
                    onClick={() => handleSelectOption(idx)}
                    className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left text-sm sm:text-base font-black transition ${styleClass}`}
                  >
                    <span>
                      {String.fromCharCode(65 + idx)}. {opt}
                    </span>
                    {selectedOption !== null && isRight && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-green-700" />
                    )}
                    {selectedOption !== null && isChosen && !isRight && (
                      <XCircle className="h-5 w-5 shrink-0 text-red-600" />
                    )}
                  </button>
                );
              })}
            </div>

            {feedbackBanner && (
              <div
                className={`rounded-2xl border-2 p-4 text-sm font-black ${
                  selectedOption === currentQuestion.correctIndex
                    ? "border-green-600 bg-green-100 text-green-950"
                    : "border-red-500 bg-red-100 text-red-950"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Coins className="h-4 w-4 shrink-0" />
                  <span>{feedbackBanner}</span>
                </div>
                {currentQuestion.explanation && (
                  <p className="mt-2 text-xs sm:text-sm font-bold text-slate-900">
                    व्याख्या: {currentQuestion.explanation}
                  </p>
                )}
              </div>
            )}

            {selectedOption !== null && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  disabled={currentIndex + 1 >= tierQuestions.length}
                  className="btn-3d-glossy btn-3d-emerald inline-flex items-center gap-2 px-5 py-2.5 text-sm font-black disabled:opacity-50"
                >
                  <span>
                    {currentIndex + 1 < tierQuestions.length
                      ? "अगला प्रश्न"
                      : "लेवल पूरा हुआ"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}