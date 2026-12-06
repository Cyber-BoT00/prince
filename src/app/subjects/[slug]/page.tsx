"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Lock,
  RotateCcw,
  Unlock,
} from "lucide-react";
import { TopHud } from "@/components/TopHud";
import { LoginGate } from "@/components/LoginGate";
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
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [statusNote, setStatusNote] = useState("");

  useEffect(() => {
    const authed = isPlayerLoggedIn();
    setLoggedIn(authed);
    if (authed) {
      setState(loadPlayerState());
    }
    setReady(true);
    setActiveTier(1);
    setQIndex(0);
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
  const dailySubjectLimitReached =
    answeredTodayInSubject >= state.dailyQuestionsPerSubject;
  const dailyCoinCapReached = state.coinsEarnedToday >= state.dailyCoinCap;
  const currentQ = tierPool[qIndex % tierPool.length];

  function handleAnswer(optionIdx: number) {
    if (!currentQ || selectedIdx !== null || !state) return;
    if (!unlocked || dailySubjectLimitReached) return;

    setSelectedIdx(optionIdx);

    const prevTierProg = state.tierProgress[subjectMeta.slug][activeTier];
    const nextAttempted = prevTierProg.attemptedIds.includes(currentQ.id)
      ? prevTierProg.attemptedIds
      : [...prevTierProg.attemptedIds, currentQ.id];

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

    if (isCorrect) {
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
          : `गलत जवाब। नीचे सही उत्तर समझो।`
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
    setSelectedIdx(null);
    setStatusNote("");
    setQIndex((i) => (i + 1) % tierPool.length);
  }

  return (
    <div className="eye-safe-bg min-h-screen text-slate-900">
      <TopHud state={state} />

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span
              className={`inline-block rounded-xl bg-gradient-to-r ${subjectMeta.accent} px-3 py-1 text-xs font-black text-white`}
            >
              {subjectMeta.bookName}
            </span>
            <h1 className="mt-2 text-2xl font-black text-indigo-950">
              {subjectMeta.title}
            </h1>
          </div>

          <div className="btn-3d-rich btn-gold-3d px-4 py-2 text-xs sm:text-sm font-black">
            आज के सवाल: {answeredTodayInSubject} /{" "}
            {state.dailyQuestionsPerSubject}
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
                  setSelectedIdx(null);
                  setCooldownLeft(0);
                  setStatusNote("");
                }}
                className={`btn-3d-rich p-3 text-left ${
                  selected
                    ? "btn-indigo-3d"
                    : "bg-[#f6f8fb] text-indigo-950 shadow-[0_5px_0_#cbd5e1]"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-black">
                  <span>{TIER_INFO[t].name}</span>
                  {open ? (
                    <Unlock className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Lock className="h-4 w-4 text-slate-400" />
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
          <div className="eye-safe-card bg-[#f5ebd6] p-6 text-center space-y-2">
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
        ) : dailySubjectLimitReached ? (
          <div className="eye-safe-card bg-[#e2f2ea] p-6 text-center space-y-2">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-700" />
            <h2 className="text-xl font-black text-emerald-950">
              आज के 5 सवाल पूरे हो गए!
            </h2>
            <p className="text-sm font-bold text-emerald-900">
              आपने आज {subjectMeta.title} के सभी {state.dailyQuestionsPerSubject}{" "}
              सवाल खेल लिए हैं। अब दूसरा विषय खेलें या कल फिर आएँ!
            </p>
          </div>
        ) : (
          currentQ && (
            <div className="eye-safe-card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-indigo-800">
                <span>
                  लेवल {activeTier} ({tierPct}% पूरा) • {currentQ.chapter}
                </span>
                <span className="rounded-xl bg-amber-200/80 px-3 py-1 text-amber-950">
                  सही +5 • गलत -1
                </span>
              </div>

              <h2 className="text-lg sm:text-xl font-black leading-snug text-indigo-950">
                {currentQ.question}
              </h2>

              <div className="grid gap-3.5">
                {currentQ.options.map((opt, idx) => {
                  const picked = selectedIdx === idx;
                  const rightChoice = currentQ.correctIndex === idx;
                  let style =
                    "bg-[#e8eff7] text-indigo-950 shadow-[0_5px_0_#cbd5e1] hover:bg-[#dce6f2]";

                  if (selectedIdx !== null) {
                    if (rightChoice) {
                      style = "btn-emerald-3d";
                    } else if (picked) {
                      style = "btn-coral-3d";
                    } else {
                      style =
                        "bg-[#e2e8f0] text-slate-400 shadow-[0_4px_0_#cbd5e1]";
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
                  <p className="text-base font-black text-indigo-950">
                    {statusNote}
                  </p>
                  <p className="text-sm font-bold text-slate-700">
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
        <div className="eye-safe-bg flex min-h-screen items-center justify-center text-base font-black text-indigo-950">
          सवाल लोड हो रहे हैं...
        </div>
      }
    >
      <SubjectArenaContent />
    </Suspense>
  );
}