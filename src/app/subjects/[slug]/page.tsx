"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Coins,
  Lock,
  RotateCcw,
  Unlock,
} from "lucide-react";
import { CoinDeltaEvent, TopHud } from "@/components/TopHud";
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
  const [coinEvent, setCoinEvent] = useState<CoinDeltaEvent | null>(null);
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
    setCoinEvent(null);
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
      <LoginGate
        onSuccess={(loggedState) => {
          setState(loggedState);
          setLoggedIn(true);
        }}
      />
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
    let deltaApplied = 0;

    if (!isFirstTimeAttempt) {
      deltaApplied = 0;
      setStatusNote(
        isCorrect
          ? "रीप्ले मोड: सही जवाब! (इस सवाल के सिक्के पहले ही मिल चुके हैं)"
          : "रीप्ले मोड: गलत जवाब। (दोबारा खेलने पर सिक्के नहीं कटते)"
      );
    } else if (isCorrect) {
      setRightAnimKey((k) => k + 1);
      if (dailyCoinCapReached) {
        deltaApplied = 0;
        setStatusNote(
          `शाबाश! सही जवाब। (आज के ${state.dailyCoinCap} सिक्के पूरे हो चुके हैं)`
        );
      } else {
        const roomLeft = state.dailyCoinCap - state.coinsEarnedToday;
        const gained = Math.min(state.correctPoints, roomLeft);
        deltaApplied = gained;
        nextTotalCoins += gained;
        nextEarnedToday += gained;
        setStatusNote(`शाबाश! सही जवाब: +${gained} सिक्के मिले!`);
      }
    } else {
      const flooredCoins = Math.max(0, state.totalCoins - state.wrongPenalty);
      const deducted = state.totalCoins - flooredCoins;
      deltaApplied = -deducted;
      nextTotalCoins = flooredCoins;
      setCooldownLeft(state.cooldownSeconds);
      setStatusNote(
        deducted > 0
          ? `गलत जवाब (-${deducted} सिक्का)। नीचे सही उत्तर समझो।`
          : `गलत जवाब। नीचे सही उत्तर समझो।`
      );
    }

    setCoinEvent({
      id: Date.now(),
      delta: deltaApplied,
      note: statusNote,
    });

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
    // हर 5 सवालों के नए सेट की शुरुआत पर संदर्भ अनुच्छेद दिखाएँ
    if (nextPos % 5 === 0) {
      setShowPassage(true);
    }
  }

  return (
    <div className="eye-safe-bg min-h-screen text-stone-900">
      <TopHud state={state} coinEvent={coinEvent} />

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span
              className={`inline-block rounded-xl bg-gradient-to-r ${subjectMeta.accent} px-3 py-1 text-xs font-black text-white`}
            >
              {subjectMeta.bookName}
            </span>
            <h1 className="mt-2 text-2xl font-black text-stone-900">
              {subjectMeta.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentPassage && (
              <button
                type="button"
                onClick={() => setShowPassage((s) => !s)}
                className="btn-3d-rich inline-flex items-center gap-1.5 bg-[#dcd7cb] px-3.5 py-2 text-xs font-black text-stone-900 border border-stone-300"
              >
                <BookOpen className="h-3.5 w-3.5 text-teal-700" />
                <span>
                  {showPassage ? "सवाल दिखाएँ" : "अनुच्छेद फिर देखें"}
                </span>
              </button>
            )}
            <div className="btn-3d-rich btn-gold-3d px-4 py-2 text-xs sm:text-sm font-black">
              आज खेले: {answeredTodayInSubject} • रीप्ले चालू
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {([1, 2, 3, 4] as TierNumber[]).map((t) => {
            const open = isTierUnlocked(state, subjectMeta.slug, t);
            const pct = getTierCompletionPct(state, subjectMeta.slug, t);
            const selected = activeTier === t;

            return (
              <button
                key={t}
                onClick={() => {
                  setActiveTier(t);
                  setQIndex(0);
                  setShowPassage(true);
                  setSelectedIdx(null);
                  setCooldownLeft(0);
                  setStatusNote("");
                }}
                className={`btn-3d-rich p-3 text-left ${
                  selected
                    ? "btn-indigo-3d"
                    : "bg-[#f3f1ea] text-stone-900 border border-stone-300"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-black">
                  <span>{TIER_INFO[t].name}</span>
                  {open ? (
                    <Unlock className="h-4 w-4 text-emerald-300" />
                  ) : (
                    <Lock className="h-4 w-4 text-stone-400" />
                  )}
                </div>
                <div className="mt-1 text-[11px] font-bold opacity-85">
                  {TIER_INFO[t].difficultyLabel}
                </div>
                <div className="mt-1.5 text-xs font-black">
                  {open ? `${pct}% पूरा` : `लेवल ${t - 1} में 90% चाहिए`}
                </div>
              </button>
            );
          })}
        </div>

        {!unlocked ? (
          <div className="eye-safe-card bg-[#f3ead6] p-6 text-center space-y-2">
            <Lock className="mx-auto h-8 w-8 text-amber-700" />
            <h2 className="text-xl font-black text-amber-950">
              लेवल {activeTier} अभी बंद है
            </h2>
            <p className="text-sm font-bold text-amber-900">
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
          </div>
        ) : showPassage && currentPassage ? (
          <PassageIntroCard
            passage={currentPassage}
            onStartQuestions={() => setShowPassage(false)}
          />
        ) : (
          currentQ && (
            <div className="eye-safe-card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-teal-800">
                <span>
                  लेवल {activeTier} ({tierPct}% पूरा) • {currentQ.chapter} •{" "}
                  {(currentPosInTier % 5) + 1}/5
                </span>
                <span className="rounded-xl bg-amber-200/80 px-3 py-1 text-amber-950">
                  पहली बार: सही +5 • गलत -1 (रीप्ले में 0)
                </span>
              </div>

              <h2 className="text-lg sm:text-xl font-black leading-snug text-stone-900">
                {currentQ.question}
              </h2>

              <div className="grid gap-3.5">
                {currentQ.options.map((opt, idx) => {
                  const picked = selectedIdx === idx;
                  const rightChoice = currentQ.correctIndex === idx;
                  let style =
                    "bg-[#e6e2d6] text-stone-900 border border-stone-300/80 hover:bg-[#dcd7cb]";

                  if (selectedIdx !== null) {
                    if (rightChoice) {
                      style = "btn-emerald-3d";
                    } else if (picked) {
                      style = "btn-coral-3d";
                    } else {
                      style = "bg-[#dfd9cc] text-stone-400";
                    }
                  }

                  return (
                    <button
                      key={idx}
                      disabled={selectedIdx !== null}
                      onClick={() => handleAnswer(idx)}
                      className={`btn-3d-rich flex items-center justify-between px-4 py-3.5 text-left text-sm sm:text-base font-black ${style}`}
                    >
                      <span>
                        <strong className="mr-2">
                          {["क", "ख", "ग", "घ"][idx]}.
                        </strong>
                        {opt}
                      </span>
                      {selectedIdx !== null && rightChoice && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-100" />
                      )}
                      {selectedIdx !== null && picked && !rightChoice && (
                        <AlertCircle className="h-5 w-5 shrink-0 text-rose-100" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedIdx !== null && (
                <div className="space-y-4 rounded-2xl bg-[#f3ead6] p-4 border border-amber-300/70">
                  {isRightAnswer && (
                    <div
                      key={rightAnimKey}
                      className="coin-3d-celebrate inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 to-amber-500 px-4 py-2 text-xs font-black text-stone-950"
                    >
                      <Coins className="h-4 w-4 text-stone-950" />
                      <span>3D राइट-आंसर बूस्ट!</span>
                    </div>
                  )}

                  <p className="text-base font-black text-stone-900">
                    {statusNote}
                  </p>
                  <p className="text-sm font-bold text-stone-700">
                    <strong>समझो:</strong> {currentQ.explanation}
                  </p>

                  <div className="flex items-center justify-between">
                    {cooldownLeft > 0 ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-black text-rose-700">
                        <Clock className="h-4 w-4" />
                        पहले उत्तर पढ़ो ({cooldownLeft} सेकंड)...
                      </span>
                    ) : (
                      <span className="text-xs font-black text-emerald-800">
                        अगला सवाल तैयार है!
                      </span>
                    )}

                    <button
                      disabled={cooldownLeft > 0}
                      onClick={handleNext}
                      className="btn-3d-rich btn-indigo-3d inline-flex items-center gap-1.5 px-4 py-2 text-sm font-black disabled:opacity-40"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>अगला सवाल</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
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
        <div className="eye-safe-bg flex min-h-screen items-center justify-center text-base font-black text-stone-900">
          सवाल लोड हो रहे हैं...
        </div>
      }
    >
      <SubjectArenaContent />
    </Suspense>
  );
}