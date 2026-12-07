"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Gift, Layers, Lock, Megaphone, Trophy } from "lucide-react";
import { TopHud } from "@/components/TopHud";
import { WeekDayStrip } from "@/components/WeekDayStrip";
import { LoginGate } from "@/components/LoginGate";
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

function getActiveBroadcast(state: LocalPlayerState | null): AdminBroadcastItem | null {
  if (typeof window === "undefined") return null;
  const nowMs = Date.now();

  try {
    const raw = window.localStorage.getItem("class6_quest_home_broadcast_v1");
    if (raw) {
      const parsed = JSON.parse(raw) as AdminBroadcastItem;
      if (parsed && typeof parsed.expiresAt === "number" && nowMs < parsed.expiresAt) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage parse error
  }

  if (state?.broadcastHistory?.length) {
    const activeFromState = state.broadcastHistory.find(
      (item) => typeof item.expiresAt === "number" && nowMs < item.expiresAt
    );
    if (activeFromState) return activeFromState;
  }

  return null;
}

export default function HomePage() {
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [state, setState] = useState<LocalPlayerState | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [activeBroadcast, setActiveBroadcast] = useState<AdminBroadcastItem | null>(
    null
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
        setActiveBroadcast(getActiveBroadcast(localFirst));

        const synced = await loginPlayerAsync();
        if (active) {
          setState(synced);
          setActiveBroadcast(getActiveBroadcast(synced));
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

  if (!ready) return null;

  if (!loggedIn || !state) {
    return (
      <LoginGate
        onSuccess={async (loggedState) => {
          setState(loggedState);
          setLoggedIn(true);
          setActiveBroadcast(getActiveBroadcast(loggedState));
          const synced = await loginPlayerAsync();
          setState(synced);
          setActiveBroadcast(getActiveBroadcast(synced));
        }}
      />
    );
  }

  const safeNow = now ?? new Date(2026, 11, 7);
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
    <div className="eye-safe-bg min-h-screen text-stone-900">
      <TopHud state={state} />

      <main className="mx-auto max-w-6xl space-y-7 px-4 py-6">
        {activeBroadcast && Date.now() < activeBroadcast.expiresAt && (
          <section className="rounded-2xl border border-amber-400 bg-amber-100/95 px-4 py-3.5 text-amber-950 shadow-sm">
            <div className="flex items-start gap-2.5">
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
              <div className="text-xs sm:text-sm font-black">
                <span>{activeBroadcast.message}</span>
                <span className="ml-2 text-[11px] font-extrabold text-amber-800">
                  ({activeBroadcast.createdAt} • 24 घंटे तक मान्य)
                </span>
              </div>
            </div>
          </section>
        )}

        <section className="eye-safe-card p-6 sm:p-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-200/80 px-3.5 py-1 text-xs font-black text-amber-950">
                  <Trophy className="h-4 w-4 text-amber-700" />
                  <span>सही +5 • गलत -1 • रोज़ 60 सिक्के</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-200/80 px-3.5 py-1 text-xs font-black text-teal-950">
                  <Calendar className="h-3.5 w-3.5 text-teal-800" />
                  <span>
                    {dayLabel}, {dateLabel}
                  </span>
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-stone-900">
                स्वागत है, {state.studentName}!
              </h1>
              <p className="text-sm font-bold text-stone-600">
                हर विषय में रोज़ <strong>5 सवाल</strong> खेलो और रविवार सुबह 7
                AM से रात 10 PM के बीच गिफ्ट कार्ड लो।
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/subjects"
                className="btn-3d-rich btn-indigo-3d inline-flex items-center gap-2 px-5 py-3 text-sm font-black"
              >
                <Layers className="h-4 w-4 text-amber-300" />
                <span>अभी खेलें</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/rewards"
                className="btn-3d-rich btn-gold-3d inline-flex items-center gap-2 px-5 py-3 text-sm font-black"
              >
                <Gift className="h-4 w-4 text-stone-950" />
                <span>इनाम देखें</span>
              </Link>
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-[#e3dfd3] p-4 border border-stone-300/80">
            <div className="mb-2 flex items-center justify-between text-xs sm:text-sm font-black text-stone-900">
              <span>
                अगला इनाम: {nextTier.rewardLabel} ({nextTier.coins} सिक्के)
              </span>
              <span>
                {state.totalCoins} / {nextTier.coins} ({progressPct}%)
              </span>
            </div>
            <div className="h-5 w-full overflow-hidden rounded-full bg-[#ccc6b8] p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs font-extrabold text-stone-700">
              <span>
                आज खेले गए विषय: {state.subjectsPlayedToday.length}/
                {state.minSubjectsPerDay}
              </span>
              <span>
                आज के सिक्के: {state.coinsEarnedToday}/{state.dailyCoinCap}
              </span>
            </div>
          </div>
        </section>

        <WeekDayStrip />

        <section className="space-y-4">
          <h2 className="text-xl font-black text-stone-900">
            अपने विषय चुनें
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {SUBJECTS.map((sub) => {
              const todayQs = getSubjectDailyAnswered(state, sub.slug);
              const unlockedCount = ([1, 2, 3, 4] as const).filter((t) =>
                isTierUnlocked(state, sub.slug, t)
              ).length;
              const t1Pct = getTierCompletionPct(state, sub.slug, 1);

              return (
                <Link
                  key={sub.slug}
                  href={`/subjects/${sub.slug}`}
                  className="eye-safe-card block p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-xl bg-gradient-to-r ${sub.accent} px-3 py-1 text-xs font-black text-white`}
                    >
                      {sub.badgeText}
                    </span>
                    <span className="rounded-xl bg-amber-200/80 px-3 py-1 text-xs font-black text-amber-950">
                      आज: {todayQs}/{state.dailyQuestionsPerSubject}
                    </span>
                  </div>

                  <h3 className="mt-3.5 text-xl font-black text-stone-900">
                    {sub.title}
                  </h3>
                  <p className="mt-1 text-xs font-bold text-stone-600">
                    {sub.bookName}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-stone-300/70 pt-3 text-xs font-black">
                    <span className="text-teal-800">
                      {unlockedCount}/4 लेवल खुले हैं
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-800">
                      {unlockedCount < 4 && (
                        <Lock className="h-3.5 w-3.5 text-amber-700" />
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