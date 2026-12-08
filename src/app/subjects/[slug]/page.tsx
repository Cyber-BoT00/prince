"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Coins,
  Lock,
  RotateCcw,
  Unlock,
} from "lucide-react";
import { TopHud } from "@/components/TopHud";
import { LoginGate } from "@/components/LoginGate";
import { PassageIntroCard } from "@/components/PassageIntroCard";
import { isPlayerLoggedIn, syncAccountProgress } from "@/lib/auth";
import {
  LocalPlayerState,
  McqItem,
  SUBJECTS,
  SubjectSlug,
  TIER_INFO,
  TierNumber,
  getSubjectDailyAnswered,
  getTierCompletionPct,
  isTierUnlocked,
  loadPlayerState,
} from "@/lib/gameRules";
import { getPassageForQuestion, getSubjectBlockIndex } from "@/lib/passages";
import { QUESTIONS } from "@/data/questions";

function SubjectArenaContent() {
  const params = useParams<{ slug: string }>();
  const slug = (params?.slug || "maths") as SubjectSlug;
  const subjectMeta = SUBJECTS.find((s) => s.slug === slug) || SUBJECTS[2];

  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [state, setState] = useState<LocalPlayerState | null>(null);
  const [activeTier, setActiveTier] = useState<TierNumber>(1);
  const [qIndex, setQIndex] = useState(0);
  const [showPassage, setShowPassage] = useState(true);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [statusNote, setStatusNote] = useState("");
  const [rightAnimKey, setRightAnimKey] = useState(0);

  useEffect(() => {
    const authed = isPlayerLoggedIn();
    setLoggedIn(authed);
    if (authed) {
      setState(loadPlayerState());
    }
    setReady(true);
    setActiveTier(1);
    setQIndex(0);
    setShowPassage(true);
    setSelectedIdx(null);
    setCooldownLeft(0);
    setStatusNote("");
  }, [slug]);

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const timer = setTimeout(() => setCooldownLeft((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldownLeft]);

  const tierPool: McqItem[] = useMemo(() => {
    return QUESTIONS.filter(
      (q) => q.subject === subjectMeta.slug && q.tier === activeTier
    );
  }, [subjectMeta.slug, activeTier]);

  if (!ready) return null;

  if (!loggedIn || !state) {
    return (
      <div className="theme-subject-play-3d min-h-screen">
        <LoginGate
          onSuccess={(loggedState) => {
            setState(loggedState);
            setLoggedIn(true);
          }}
        />
      </div>
    );
  }

  const unlocked = isTierUnlocked(state, subjectMeta.slug, activeTier);
  const tierPct = getTierCompletionPct(state, subjectMeta.slug, activeTier);
  const answeredTodayInSubject = getSubjectDailyAnswered(
    state,
    subjectMeta.slug
  );
  const dailyCoinCapReached = state.coinsEarnedToday >= state.dailyCoinCap;
  const safePoolLength = Math.max(1, tierPool.length);
  const currentPosInTier = qIndex % safePoolLength;
  const currentQ = tierPool[currentPosInTier];
  const isRightAnswer =
    selectedIdx !== null && selectedIdx === currentQ?.correctIndex;

  const blockIndex = getSubjectBlockIndex(
    subjectMeta.slug,
    activeTier,
    currentPosInTier
  );
  const groupStart = (blockIndex - 1) * 5 + 1;
  const groupEnd = blockIndex * 5;
  const currentPassage = currentQ
    ? getPassageForQuestion(
        currentQ,
        subjectMeta,
        blockIndex,
        groupStart,
        groupEnd
      )
    : null;

  function handleAnswer(optionIdx: number) {
    if (!currentQ || selectedIdx !== null || !state) return;
    if (!unlocked) return;

    setSelectedIdx(optionIdx);

    const prevTierProg = state.tierProgress[subjectMeta.slug][activeTier];
    const isFirstTimeAttempt = !prevTierProg.attemptedIds.includes(currentQ.id);
    const nextAttempted = isFirstTimeAttempt
      ? [...prevTierProg.attemptedIds, currentQ.id]
      : prevTierProg.attemptedIds;

    const isCorrect = optionIdx === currentQ.correctIndex;
    const nextCorrect =
      isCorrect && !prevTierProg.correctIds.includes(currentQ.id)
        ? [...prevTierProg.correctIds, currentQ.id]
        : prevTierProg.correctIds;

    const prevDaily = state.dailyBySubject[subjectMeta.slug];
    const nextDaily: LocalPlayerState["dailyBySubject"][SubjectSlug] = {
      date: state.todayDate,
      questionsAnswered: prevDaily.questionsAnswered + 1,
      answeredIds: [...prevDaily.answeredIds, currentQ.id],
    };

    let nextTotalCoins = state.totalCoins;
    let nextEarnedToday = state.coinsEarnedToday;

    if (!isFirstTimeAttempt) {
      setStatusNote(
        isCorrect
          ? "रीप्ले मोड: सही जवाब! (इस सवाल के सिक्के पहले ही मिल चुके हैं)"
          : "रीप्ले मोड: गलत जवाब। (दोबारा खेलने पर सिक्के नहीं कटते)"
      );
    } else if (isCorrect) {
      setRightAnimKey((k) => k + 1);
      if (dailyCoinCapReached) {
        setStatusNote(
          `शाबाश! सही जवाब। (आज के ${state.dailyCoinCap} सिक्के पूरे हो चुके हैं)`
        );
      } else {
        const roomLeft = state.dailyCoinCap - state.coinsEarnedToday;
        const gained = Math.min(state.correctPoints, roomLeft);
        nextTotalCoins += gained;
        nextEarnedToday += gained;
        setStatusNote(`शाबाश! सही जवाब: +${gained} सिक्के मिले!`);
      }
    } else {
      const flooredCoins = Math.max(0, state.totalCoins - state.wrongPenalty);
      const deducted = state.totalCoins - flooredCoins;
      nextTotalCoins = flooredCoins;
      setCooldownLeft(state.cooldownSeconds);
      setStatusNote(
        deducted > 0
          ? `गलत जवाब (-${deducted} सिक्का)। नीचे सही उत्तर समझो।`
          : "गलत जवाब। नीचे सही उत्तर समझो।"
      );
    }

    const updated: LocalPlayerState = {
      ...state,
      totalCoins: nextTotalCoins,
      coinsEarnedToday: nextEarnedToday,
      subjectsPlayedToday: state.subjectsPlayedToday.includes(subjectMeta.slug)
        ? state.subjectsPlayedToday
        : [...state.subjectsPlayedToday, subjectMeta.slug],
      dailyBySubject: {
        ...state.dailyBySubject,
        [subjectMeta.slug]: nextDaily,
      },
      tierProgress: {
        ...state.tierProgress,
        [subjectMeta.slug]: {
          ...state.tierProgress[subjectMeta.slug],
          [activeTier]: {
            attemptedIds: nextAttempted,
            correctIds: nextCorrect,
          },
        },
      },
    };

    setState(updated);
    syncAccountProgress(updated);
  }

  function handleNext() {
    if (cooldownLeft > 0) return;
    const nextIndex = qIndex + 1;
    const nextPos = nextIndex % safePoolLength;
    setSelectedIdx(null);
    setStatusNote("");
    setQIndex(nextIndex);
    if (nextPos % 5 === 0) {
      setShowPassage(true);
    }
  }

  return (
    <div className="theme-subject-play-3d min-h-screen text-slate-900">
      <TopHud state={state} />

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-7">
        {/* Subject Banner Slab */}
        <section className="box-3d-glass p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/subjects"
              className="btn-3d-glossy btn-3d-amber inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>सभी विषय</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              {currentPassage && (
                <button
                  type="button"
                  onClick={() => setShowPassage((s) => !s)}
                  className="btn-3d-glossy btn-3d-emerald inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-black"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>
                    {showPassage ? "सवाल दिखाएँ" : "अनुच्छेद फिर देखें"}
                  </span>
                </button>
              )}
              <div className="rounded-full border-2 border-amber-500 bg-amber-100 px-4 py-2 text-xs sm:text-sm font-black text-amber-950">
                आज खेले: {answeredTodayInSubject} • रीप्ले चालू
              </div>
            </div>
          </div>

          <div className="mt-4">
            <span className="inline-block rounded-xl border-2 border-blue-500 bg-blue-100 px-3 py-1 text-xs font-black text-blue-950">
              {subjectMeta.bookName}
            </span>
            <h1 className="text-3d-title mt-2 text-3xl sm:text-4xl font-black text-slate-950">
              {subjectMeta.title}
            </h1>
          </div>
        </section>

        {/* 4 Tier Selector Cards */}
        <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          {([1, 2, 3, 4] as TierNumber[]).map((t) => {
            const open = isTierUnlocked(state, subjectMeta.slug, t);
            const pct = getTierCompletionPct(state, subjectMeta.slug, t);
            const selected = activeTier === t;

            return (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setActiveTier(t);
                  setQIndex(0);
                  setShowPassage(true);
                  setSelectedIdx(null);
                  setCooldownLeft(0);
                  setStatusNote("");
                }}
                className={`box-3d-slab p-4 text-left transition cursor-pointer ${
                  selected
                    ? "border-4 border-emerald-600 bg-emerald-50"
                    : "border-2 border-blue-400 bg-white"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-black text-slate-950">
                  <span>{TIER_INFO[t].name}</span>
                  {open ? (
                    <Unlock className="h-4 w-4 text-emerald-700" />
                  ) : (
                    <Lock className="h-4 w-4 text-red-600" />
                  )}
                </div>
                <div className="mt-1 text-[11px] font-bold text-slate-700">
                  {TIER_INFO[t].difficultyLabel}
                </div>
                <div className="mt-1.5 text-xs font-black text-blue-900">
                  {open ? `${pct}% पूरा` : `लेवल ${t - 1} में 90% चाहिए`}
                </div>
              </button>
            );
          })}
        </section>

        {/* Locked Tier / Passage / Question Stage */}
        {!unlocked ? (
          <section className="box-3d-glass bg-amber-50 p-6 text-center space-y-2 border-2 border-amber-500">
            <Lock className="mx-auto h-8 w-8 text-amber-700" />
            <h2 className="text-xl font-black text-slate-950">
              लेवल {activeTier} अभी बंद है
            </h2>
            <p className="text-sm font-bold text-slate-800">
              इसे खोलने के लिए पहले लेवल {activeTier - 1} के{" "}
              <strong>90% सवाल</strong> पूरे करो (अभी{" "}
              <strong>
                {getTierCompletionPct(
                  state,
                  subjectMeta.slug,
                  (activeTier - 1) as TierNumber
                )}
                %
              </strong>{" "}
              हुए हैं)।
            </p>
          </section>
        ) : showPassage && currentPassage ? (
          <div className="box-3d-slab p-5 sm:p-6">
            <PassageIntroCard
              passage={currentPassage}
              onStartQuestions={() => setShowPassage(false)}
            />
          </div>
        ) : (
          currentQ && (
            <section className="box-3d-slab p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-blue-900">
                <span>
                  लेवल {activeTier} ({tierPct}% पूरा) • {currentQ.chapter} •{" "}
                  {(currentPosInTier % 5) + 1}/5
                </span>
                <span className="rounded-xl border border-amber-400 bg-amber-100 px-3 py-1 text-amber-950">
                  पहली बार: सही +5 • गलत -1 (रीप्ले में 0)
                </span>
              </div>

              <h2 className="text-lg sm:text-2xl font-black leading-snug text-slate-950">
                {currentQ.question}
              </h2>

              <div className="grid gap-3.5">
                {currentQ.options.map((opt, idx) => {
                  const picked = selectedIdx === idx;
                  const rightChoice = currentQ.correctIndex === idx;
                  let style =
                    "border-2 border-blue-400 bg-white text-slate-950 hover:bg-blue-50";

                  if (selectedIdx !== null) {
                    if (rightChoice) {
                      style =
                        "border-2 border-green-600 bg-green-100 text-green-950";
                    } else if (picked) {
                      style = "border-2 border-red-600 bg-red-100 text-red-950";
                    } else {
                      style =
                        "border-2 border-slate-200 bg-slate-100 text-slate-500";
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={selectedIdx !== null}
                      onClick={() => handleAnswer(idx)}
                      className={`flex items-center justify-between rounded-2xl px-4 py-3.5 text-left text-sm sm:text-base font-black transition cursor-pointer ${style}`}
                    >
                      <span>
                        <strong className="mr-2">
                          {["क", "ख", "ग", "घ"][idx]}.
                        </strong>
                        {opt}
                      </span>
                      {selectedIdx !== null && rightChoice && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-green-700" />
                      )}
                      {selectedIdx !== null && picked && !rightChoice && (
                        <AlertCircle className="h-5 w-5 shrink-0 text-red-700" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedIdx !== null && (
                <div className="space-y-4 rounded-2xl border-2 border-amber-400 bg-amber-50 p-4">
                  {isRightAnswer && (
                    <div
                      key={rightAnimKey}
                      className="inline-flex items-center gap-2 rounded-2xl border-2 border-yellow-500 bg-yellow-300 px-4 py-2 text-xs font-black text-slate-950"
                    >
                      <Coins className="h-4 w-4 text-slate-950" />
                      <span>राइट-आंसर बूस्ट!</span>
                    </div>
                  )}

                  <p className="text-base font-black text-slate-950">
                    {statusNote}
                  </p>
                  <p className="text-sm font-bold text-slate-800">
                    <strong>समझो:</strong> {currentQ.explanation}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {cooldownLeft > 0 ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-black text-red-700">
                        <Clock className="h-4 w-4" />
                        पहले उत्तर पढ़ो ({cooldownLeft} सेकंड)...
                      </span>
                    ) : (
                      <span className="text-xs font-black text-green-800">
                        अगला सवाल तैयार है!
                      </span>
                    )}

                    <button
                      type="button"
                      disabled={cooldownLeft > 0}
                      onClick={handleNext}
                      className="btn-3d-glossy btn-3d-emerald inline-flex items-center gap-1.5 px-4 py-2 text-sm font-black disabled:opacity-40"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>अगला सवाल</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          )
        )}
      </main>
    </div>
  );
}

export default function SubjectDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="theme-subject-play-3d flex min-h-screen items-center justify-center text-base font-black text-slate-950">
          सवाल लोड हो रहे हैं...
        </div>
      }
    >
      <SubjectArenaContent />
    </Suspense>
  );
}