"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Gift,
  Layers,
  Lock,
  Megaphone,
  Trophy,
} from "lucide-react";
import { TopHud, Coin3DIcon } from "@/components/TopHud";
import { WeekDayStrip } from "@/components/WeekDayStrip";
import { LoginGate } from "@/components/LoginGate";
import { GlbStage3D } from "@/components/GlbStage3D";
import { triggerCoinFlyToStore } from "@/components/CoinBurstOverlay";
import { isPlayerLoggedIn, loginPlayerAsync } from "@/lib/auth";
import {
  AdminBroadcastItem,
  LocalPlayerState,
  REWARD_TIERS,
  SUBJECTS,
  getSubjectDailyAnswered,
  getTierCompletionPct,
  isTierUnlocked,
  loadPlayerState,
  savePlayerState,
} from "@/lib/gameRules";

const HINDI_DAYS = [
  "रविवार",
  "सोमवार",
  "मंगलवार",
  "बुधवार",
  "गुरुवार",
  "शुक्रवार",
  "शनिवार",
];

function getActiveBroadcast(
  state: LocalPlayerState | null
): AdminBroadcastItem | null {
  if (!state?.broadcastHistory?.length) return null;
  const nowMs = Date.now();
  return (
    state.broadcastHistory.find(
      (item) => typeof item.expiresAt === "number" && nowMs < item.expiresAt
    ) || null
  );
}

export default function HomePage() {
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [state, setState] = useState<LocalPlayerState | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [activeBroadcast, setActiveBroadcast] =
    useState<AdminBroadcastItem | null>(null);

  const birdRef = useRef<HTMLDivElement | null>(null);
  const prevCoinsRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;

    async function init() {
      const authed = isPlayerLoggedIn();
      if (!active) return;
      setLoggedIn(authed);

      if (authed) {
        const localFirst = loadPlayerState();
        setState(localFirst);
        prevCoinsRef.current = localFirst.totalCoins;
        setActiveBroadcast(getActiveBroadcast(localFirst));

        const synced = await loginPlayerAsync();
        if (active) {
          const merged: LocalPlayerState =
            localFirst.totalCoins > synced.totalCoins
              ? { ...synced, totalCoins: localFirst.totalCoins }
              : synced;
          setState(merged);
          savePlayerState(merged);
          setActiveBroadcast(getActiveBroadcast(merged));
        }
      }

      if (active) {
        setNow(new Date());
        setReady(true);
      }
    }

    void init();

    const timer = setInterval(() => {
      const currentDate = new Date();
      setNow(currentDate);
      setActiveBroadcast((prev) =>
        prev && currentDate.getTime() < prev.expiresAt ? prev : null
      );
    }, 1000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!state) return;
    if (
      prevCoinsRef.current !== null &&
      state.totalCoins > prevCoinsRef.current
    ) {
      triggerCoinFlyToStore(6, birdRef.current);
    }
    prevCoinsRef.current = state.totalCoins;
  }, [state?.totalCoins, state]);

  if (!ready) return null;

  if (!loggedIn || !state) {
    return (
      <div className="theme-home-3d min-h-screen">
        <LoginGate
          onSuccess={async (loggedState) => {
            setState(loggedState);
            prevCoinsRef.current = loggedState.totalCoins;
            setLoggedIn(true);
            setActiveBroadcast(getActiveBroadcast(loggedState));
            const synced = await loginPlayerAsync();
            setState(synced);
            setActiveBroadcast(getActiveBroadcast(synced));
          }}
        />
      </div>
    );
  }

  const safeNow = now ?? new Date(2026, 11, 8);
  const dayLabel = HINDI_DAYS[safeNow.getDay()];
  const dateLabel = safeNow.toLocaleDateString("hi-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const nextTier =
    REWARD_TIERS.find((t) => state.totalCoins < t.coins) ||
    REWARD_TIERS[REWARD_TIERS.length - 1];
  const progressPct = Math.min(
    100,
    Math.round((state.totalCoins / nextTier.coins) * 100)
  );

  return (
    <div className="theme-home-3d min-h-screen text-slate-900">
      <TopHud state={state} />

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-7">
        {activeBroadcast && Date.now() < activeBroadcast.expiresAt && (
          <section className="box-3d-glass px-5 py-3.5 text-slate-900">
            <div className="flex items-start gap-2.5">
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
              <div className="text-xs sm:text-sm font-black">
                <span>{activeBroadcast.message}</span>
                <span className="ml-2 text-[11px] font-bold text-slate-700">
                  ({activeBroadcast.createdAt} • 24 घंटे तक मान्य)
                </span>
              </div>
            </div>
          </section>
        )}

        <section className="grid items-center gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/70 px-3.5 py-1 text-xs font-black text-slate-900 shadow-sm">
                <Trophy className="h-4 w-4 text-amber-600" />
                <span>सही +5 • गलत -1 • रोज़ 60 सिक्के</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/70 px-3.5 py-1 text-xs font-black text-slate-900 shadow-sm">
                <Calendar className="h-3.5 w-3.5 text-rose-700" />
                <span>
                  {dayLabel}, {dateLabel}
                </span>
              </span>
            </div>

            <h1 className="text-3d-title text-4xl sm:text-6xl font-black uppercase tracking-tight leading-[1.04]">
              CLASS 6 QUEST
              <span className="text-3d-sub mt-1 block text-2xl sm:text-4xl text-rose-800">
                स्वागत है, {state.studentName}!
              </span>
            </h1>

            <p className="text-3d-sub max-w-xl text-sm sm:text-base font-extrabold text-slate-800">
              हर विषय में रोज़ <strong>5 सवाल</strong> खेलो, सिक्के कमाओ और
              रिवॉर्ड कार्ड अनलॉक करो।
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/subjects"
                className="btn-3d-glossy btn-3d-amber inline-flex items-center gap-2 px-6 py-3.5 text-sm"
              >
                <Layers className="h-4 w-4" />
                <span>अभी खेलें</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/rewards"
                className="btn-3d-glossy btn-3d-emerald inline-flex items-center gap-2 px-6 py-3.5 text-sm"
              >
                <Gift className="h-4 w-4" />
                <span>इनाम देखें</span>
              </Link>
            </div>
          </div>

          <div
            ref={birdRef}
            onClick={() => triggerCoinFlyToStore(6, birdRef.current)}
            title="3D बर्ड मैस्कॉट"
            className="box-3d-glass flex cursor-pointer items-center justify-center p-4 lg:col-span-5"
          >
            <GlbStage3D
              modelUrl="/models/bird-home.glb"
              className="h-56 w-56 sm:h-64 sm:w-64"
              spinSpeed={0}
              bobAmplitude={0.14}
              scaleMultiplier={1.75}
              cameraDistance={3.2}
            />
          </div>
        </section>

        <section className="box-3d-glass p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-amber-300 bg-amber-100/90 shadow-sm">
                <Coin3DIcon className="h-10 w-10" />
              </div>
              <div>
                <div className="text-xs font-black uppercase tracking-wider text-rose-800">
                  NEXT REWARD GOAL
                </div>
                <div className="text-lg sm:text-xl font-black text-slate-950">
                  {nextTier.rewardLabel} ({nextTier.coins} सिक्के) •{" "}
                  {state.totalCoins}/{nextTier.coins} ({progressPct}%)
                </div>
                <div className="text-xs font-extrabold text-slate-700">
                  आज के विषय: {state.subjectsPlayedToday.length}/
                  {state.minSubjectsPerDay} • आज के सिक्के:{" "}
                  {state.coinsEarnedToday}/{state.dailyCoinCap}
                </div>
              </div>
            </div>

            <Link
              href="/rewards"
              className="btn-3d-glossy btn-3d-amber inline-flex items-center justify-center gap-2 px-5 py-3 text-xs sm:text-sm"
            >
              <span>REWARD CARDS</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-4 h-3.5 w-full overflow-hidden rounded-full border border-white/80 bg-white/55 p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </section>

        <WeekDayStrip />

        <section className="space-y-4">
          <h2 className="text-3d-sub text-2xl font-black text-slate-950">
            अपने विषय चुनें
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {SUBJECTS.map((sub, idx) => {
              const todayQs = getSubjectDailyAnswered(state, sub.slug);
              const unlockedCount = ([1, 2, 3, 4] as const).filter((t) =>
                isTierUnlocked(state, sub.slug, t)
              ).length;
              const t1Pct = getTierCompletionPct(state, sub.slug, 1);
              const colorIdx = idx % 6;

              return (
                <Link
                  key={sub.slug}
                  href={`/subjects/${sub.slug}`}
                  className={`paper-3d-sheet paper-sheet-${colorIdx} block p-5`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-xl bg-slate-900 px-3 py-1 text-xs font-black text-white">
                      {sub.badgeText}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-xl border border-white/80 bg-white/75 px-3 py-1 text-xs font-black text-slate-950">
                      <Coin3DIcon className="h-4 w-4" />
                      <span>
                        आज: {todayQs}/{state.dailyQuestionsPerSubject}
                      </span>
                    </span>
                  </div>

                  <h3
                    className={`text-3d-subject-${colorIdx} mt-3.5 text-2xl font-black`}
                  >
                    {sub.title}
                  </h3>
                  <p className="mt-1 text-xs font-extrabold text-slate-900">
                    {sub.bookName}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-900/15 pt-3 text-xs font-black text-slate-950">
                    <span>{unlockedCount}/4 लेवल खुले हैं</span>
                    <span className="inline-flex items-center gap-1">
                      {unlockedCount < 4 && (
                        <Lock className="h-3.5 w-3.5 text-slate-900" />
                      )}
                      लेवल 1: {t1Pct}%
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}