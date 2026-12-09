"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  RotateCcw,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";
import { TopHud, Coin3DIcon } from "@/components/TopHud";
import { LoginGate } from "@/components/LoginGate";
import { isPlayerLoggedIn, loginPlayerAsync, syncAccountProgress } from "@/lib/auth";
import { QUESTIONS } from "@/data/questions";
import {
  ActivityHistoryEntry,
  DailySubjectEntry,
  LocalPlayerState,
  McqItem,
  SUBJECTS,
  SubjectSlug,
  TierNumber,
  getTodayKey,
  loadPlayerState,
  normalizePlayerState,
  savePlayerState,
} from "@/lib/gameRules";

function getChapterDisplay(
  question: McqItem,
  chapterOrderMap: Map<string, number>
): { chapterNo: string; chapterName: string } {
  const raw = (question.chapter || "").trim();
  const explicitNo =
    question.chapterNumber !== undefined && question.chapterNumber !== ""
      ? String(question.chapterNumber)
      : null;

  const match = raw.match(/(?:अध्याय|पाठ|Chapter|Ch\.?)\s*([0-9०-९]+)\s*[:\-–.]?\s*(.*)/i);
  if (match) {
    return {
      chapterNo: explicitNo ?? match[1],
      chapterName: match[2]?.trim() || raw,
    };
  }

  const derivedNo = chapterOrderMap.get(raw) ?? 1;
  return {
    chapterNo: explicitNo ?? String(derivedNo),
    chapterName: raw || "पाठ्यपुस्तक अध्याय",
  };
}

function SubjectPlayContent() {
  const params = useParams<{ slug: string }>();
  const slug = (params?.slug || "hindi") as SubjectSlug;

  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [state, setState] = useState<LocalPlayerState | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string>("");
  const [isReplayMode, setIsReplayMode] = useState(false);
  const [showCompletionScreen, setShowCompletionScreen] = useState(false);

  const initializedSubjectRef = useRef<string | null>(null);

  const subjectMeta = useMemo(
    () => SUBJECTS.find((s) => s.slug === slug) ?? SUBJECTS[0],
    [slug]
  );

  const subjectQuestions = useMemo<McqItem[]>(() => {
    return QUESTIONS.filter((q) => q.subject === subjectMeta.slug);
  }, [subjectMeta.slug]);

  const chapterOrderMap = useMemo(() => {
    const map = new Map<string, number>();
    let count = 1;
    subjectQuestions.forEach((q) => {
      const key = (q.chapter || "").trim();
      if (key && !map.has(key)) {
        map.set(key, count++);
      }
    });
    return map;
  }, [subjectQuestions]);

  useEffect(() => {
    initializedSubjectRef.current = null;
    setSelectedOption(null);
    setFeedbackBanner("");
    setIsReplayMode(false);
    setShowCompletionScreen(false);
  }, [subjectMeta.slug]);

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
          const localEntry = localFirst.dailyBySubject[subjectMeta.slug];
          const keepLocalBatch =
            localEntry && localEntry.batchQuestionIds.length > 0;
          const normalized = normalizePlayerState({
            ...synced,
            totalCoins: Math.max(localFirst.totalCoins, synced.totalCoins),
            dailyBySubject: keepLocalBatch
              ? {
                  ...synced.dailyBySubject,
                  [subjectMeta.slug]: localEntry,
                }
              : synced.dailyBySubject,
          });
          setState(normalized);
          savePlayerState(normalized);
        }
      }

      if (active) setReady(true);
    }
    void init();
    return () => {
      active = false;
    };
  }, [subjectMeta.slug]);

  useEffect(() => {
    if (!state || subjectQuestions.length === 0) return;
    if (initializedSubjectRef.current === subjectMeta.slug) return;

    const todayKey = getTodayKey();
    const dailyLimit = Math.max(1, state.dailyQuestionsPerSubject || 5);
    const entry = state.dailyBySubject[subjectMeta.slug];

    if (entry && entry.batchQuestionIds.length > 0) {
      initializedSubjectRef.current = subjectMeta.slug;
      if (entry.batchCompleted) {
        setShowCompletionScreen(true);
      } else {
        const nextUnansweredIdx = entry.batchQuestionIds.findIndex(
          (id) => !entry.answeredIds.includes(id)
        );
        setCurrentIndex(nextUnansweredIdx >= 0 ? nextUnansweredIdx : 0);
        setShowCompletionScreen(false);
      }
      return;
    }

    const completedSet = new Set(entry?.completedQuestionIds ?? []);
    const unseen = subjectQuestions.filter((q) => !completedSet.has(q.id));
    const pool = unseen.length >= dailyLimit ? unseen : subjectQuestions;
    const pickedIds = pool.slice(0, dailyLimit).map((q) => q.id);

    const updatedEntry: DailySubjectEntry = {
      date: todayKey,
      questionsAnswered: 0,
      answeredIds: [],
      batchQuestionIds: pickedIds,
      batchCompleted: false,
      completedQuestionIds: entry?.completedQuestionIds ?? [],
    };

    const updated: LocalPlayerState = {
      ...state,
      todayDate: todayKey,
      dailyBySubject: {
        ...state.dailyBySubject,
        [subjectMeta.slug]: updatedEntry,
      },
    };

    initializedSubjectRef.current = subjectMeta.slug;
    setState(updated);
    savePlayerState(updated);
    void syncAccountProgress(updated);
    setCurrentIndex(0);
    setSelectedOption(null);
    setFeedbackBanner("");
    setIsReplayMode(false);
    setShowCompletionScreen(false);
  }, [state, subjectMeta.slug, subjectQuestions]);

  const dailyBatchQuestions = useMemo<McqItem[]>(() => {
    if (!state) return [];
    const batchIds = state.dailyBySubject[subjectMeta.slug]?.batchQuestionIds ?? [];
    const byId = new Map(subjectQuestions.map((q) => [q.id, q]));
    return batchIds
      .map((id) => byId.get(id))
      .filter((q): q is McqItem => Boolean(q));
  }, [state, subjectMeta.slug, subjectQuestions]);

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

  const dailyEntry = state.dailyBySubject[subjectMeta.slug];
  const currentQuestion = dailyBatchQuestions[currentIndex] ?? null;
  const todayKey = getTodayKey();

  function handleSpeak(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = subjectMeta.slug === "english" ? "en-IN" : "hi-IN";
    window.speechSynthesis.speak(utter);
  }

  function handleRestartPractice() {
    setIsReplayMode(true);
    setShowCompletionScreen(false);
    setCurrentIndex(0);
    setSelectedOption(null);
    setFeedbackBanner("");
  }

  function handleSelectOption(optionIdx: number) {
    if (!state || !currentQuestion || selectedOption !== null) return;

    setSelectedOption(optionIdx);
    const isCorrect = optionIdx === currentQuestion.correctIndex;

    if (isReplayMode) {
      setFeedbackBanner(
        isCorrect
          ? "सही उत्तर! (पुनः अभ्यास मोड — सिक्के केवल पहले प्रयास में जुड़ते हैं।)"
          : "गलत उत्तर। सही उत्तर नीचे देखें (पुनः अभ्यास मोड — कोई सिक्का नहीं कटा)।"
      );
      return;
    }

    const qTier = (currentQuestion.tier || Number(currentQuestion.level) || 1) as TierNumber;
    const prevTierProg = state.tierProgress[subjectMeta.slug][qTier] ?? {
      attemptedIds: [],
      correctIds: [],
    };
    const alreadyAttemptedFirstTime =
      dailyEntry.answeredIds.includes(currentQuestion.id) ||
      dailyEntry.completedQuestionIds.includes(currentQuestion.id) ||
      prevTierProg.attemptedIds.includes(currentQuestion.id);

    const remainingDailyCap = Math.max(
      0,
      state.dailyCoinCap - state.coinsEarnedToday
    );

    let coinDelta = 0;
    let nextCoinsEarnedToday = state.coinsEarnedToday;

    if (!alreadyAttemptedFirstTime) {
      if (isCorrect && remainingDailyCap > 0) {
        coinDelta = Math.min(state.correctPoints, remainingDailyCap);
        nextCoinsEarnedToday += coinDelta;
      } else if (!isCorrect) {
        coinDelta = -Math.min(state.totalCoins, state.wrongPenalty);
      }
    }

    const nextTotalCoins = Math.max(0, state.totalCoins + coinDelta);

    const nextAnsweredIds = dailyEntry.answeredIds.includes(currentQuestion.id)
      ? dailyEntry.answeredIds
      : [...dailyEntry.answeredIds, currentQuestion.id];

    const nextCompletedAllTime = dailyEntry.completedQuestionIds.includes(
      currentQuestion.id
    )
      ? dailyEntry.completedQuestionIds
      : [...dailyEntry.completedQuestionIds, currentQuestion.id];

    const batchDoneNow =
      dailyBatchQuestions.length > 0 &&
      nextAnsweredIds.length >= dailyBatchQuestions.length;

    const nextDailyBySubject = {
      ...state.dailyBySubject,
      [subjectMeta.slug]: {
        ...dailyEntry,
        date: todayKey,
        questionsAnswered: nextAnsweredIds.length,
        answeredIds: nextAnsweredIds,
        batchCompleted: batchDoneNow,
        completedQuestionIds: nextCompletedAllTime,
      },
    };

    const nextTierProgress = {
      ...state.tierProgress,
      [subjectMeta.slug]: {
        ...state.tierProgress[subjectMeta.slug],
        [qTier]: {
          attemptedIds: prevTierProg.attemptedIds.includes(currentQuestion.id)
            ? prevTierProg.attemptedIds
            : [...prevTierProg.attemptedIds, currentQuestion.id],
          correctIds:
            isCorrect && !prevTierProg.correctIds.includes(currentQuestion.id)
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
      summary: `${subjectMeta.title}: ${isCorrect ? "सही उत्तर" : "गलत उत्तर"}`,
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
      } else if (alreadyAttemptedFirstTime) {
        setFeedbackBanner("सही उत्तर! सिक्के केवल पहले प्रयास में जुड़ते हैं।");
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
    if (currentIndex + 1 < dailyBatchQuestions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setFeedbackBanner("");
    } else {
      setIsReplayMode(false);
      setShowCompletionScreen(true);
      setSelectedOption(null);
      setFeedbackBanner("");
    }
  }

  const chapterMeta = currentQuestion
    ? getChapterDisplay(currentQuestion, chapterOrderMap)
    : null;

  return (
    <div className="theme-subject-play-3d min-h-screen text-slate-950">
      <TopHud state={state} />

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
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
                आज के प्रश्न:{" "}
                <strong>
                  {dailyEntry?.answeredIds.length ?? 0} / {dailyBatchQuestions.length || 5}
                </strong>{" "}
                • आज के सिक्के:{" "}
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
        </section>

        {showCompletionScreen ? (
          <section className="box-3d-slab space-y-5 p-7 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-4 border-green-600 bg-green-100 text-green-700">
              <Trophy className="h-9 w-9" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-950">
                आज के 5 प्रश्न समाप्त हो गए!
              </h2>
              <p className="text-sm sm:text-base font-bold text-slate-800">
                आपने <strong>{subjectMeta.title}</strong> के आज के सभी प्रश्न पूरे कर लिए हैं।
                रात <strong>12:00 AM</strong> के बाद नए 5 प्रश्न अपने-आप खुल जाएंगे।
              </p>
              <p className="text-xs font-extrabold text-orange-800">
                यदि आप इन्हीं प्रश्नों का फिर से अभ्यास करना चाहते हैं तो नीचे Restart दबाएँ (सिक्के केवल पहले प्रयास में जुड़ते हैं)।
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleRestartPractice}
                className="btn-3d-glossy btn-3d-amber inline-flex items-center gap-2 px-6 py-3 text-sm font-black"
              >
                <RotateCcw className="h-4 w-4" />
                <span>फिर से अभ्यास करें (Restart)</span>
              </button>

              <Link
                href="/"
                className="btn-3d-glossy btn-3d-emerald inline-flex items-center gap-2 px-6 py-3 text-sm font-black"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>अन्य विषय चुनें</span>
              </Link>
            </div>
          </section>
        ) : !currentQuestion ? (
          <section className="box-3d-slab p-6 text-center text-sm font-black text-slate-900">
            इस विषय में अभी कोई प्रश्न उपलब्ध नहीं है।
          </section>
        ) : (
          <section className="box-3d-slab space-y-5 p-6">
            {isReplayMode && (
              <div className="rounded-2xl border-2 border-amber-500 bg-amber-100 px-4 py-2 text-xs font-black text-amber-950">
                पुनः अभ्यास मोड (Practice Restart) — इस बार सिक्के नहीं जुड़ेंगे।
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-blue-500 bg-blue-100 px-3 py-1 text-xs font-black text-blue-950">
                <BookOpen className="h-3.5 w-3.5" />
                <span>
                  अध्याय {chapterMeta?.chapterNo}: {chapterMeta?.chapterName}
                </span>
              </span>
              <span className="rounded-xl border-2 border-amber-500 bg-amber-100 px-3 py-1 text-xs font-black text-amber-950">
                प्रश्न {currentIndex + 1} / {dailyBatchQuestions.length}
              </span>
            </div>

            {currentQuestion.passage && (
              <div className="rounded-2xl border-2 border-orange-400 bg-orange-50 p-4 text-sm font-bold leading-relaxed text-slate-950">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b-2 border-orange-200 pb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-orange-600 px-2.5 py-0.5 text-xs font-black text-white">
                      अध्याय {chapterMeta?.chapterNo}
                    </span>
                    <span className="text-xs sm:text-sm font-black text-orange-950">
                      {chapterMeta?.chapterName}
                    </span>
                  </div>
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
                  className="btn-3d-glossy btn-3d-emerald inline-flex items-center gap-2 px-5 py-2.5 text-sm font-black"
                >
                  <span>
                    {currentIndex + 1 < dailyBatchQuestions.length
                      ? "अगला प्रश्न"
                      : "समाप्त करें"}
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

export default function SubjectPlayPage() {
  return (
    <Suspense fallback={null}>
      <SubjectPlayContent />
    </Suspense>
  );
}