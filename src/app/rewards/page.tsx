"use client";

import React, { useEffect, useState } from "react";
import { Calendar, CheckCircle2, Clock, Gift, KeyRound, Lock } from "lucide-react";
import { TopHud } from "@/components/TopHud";
import { LoginGate } from "@/components/LoginGate";
import { isPlayerLoggedIn, loginPlayerAsync, syncAccountProgress } from "@/lib/auth";
import {
  LocalPlayerState,
  REWARD_TIERS,
  RedemptionItem,
  RewardTier,
  canViewGiftCodeToday,
  getCurrentWeekKey,
  getTodayKey,
  hasRedeemedThisWeek,
  isRedemptionDayAllowed,
  loadPlayerState,
} from "@/lib/gameRules";

export default function RewardsPage() {
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [state, setState] = useState<LocalPlayerState | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [celebratingId, setCelebratingId] = useState<string | null>(null);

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
          setState(synced);
        }
      }

      if (active) {
        setNow(new Date());
        setReady(true);
      }
    }

    void init();

    const timer = setInterval(() => setNow(new Date()), 1000);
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
          const synced = await loginPlayerAsync();
          setState(synced);
        }}
      />
    );
  }

  const currentDate = now ?? new Date();
  const canRedeemToday = isRedemptionDayAllowed(currentDate);
  const sundayCodeVisible = canViewGiftCodeToday(currentDate);
  const alreadyRedeemedWeek = hasRedeemedThisWeek(state);

  function handleRedeem(tier: RewardTier) {
    if (!state) return;

    if (!isRedemptionDayAllowed(new Date())) {
      setStatusMsg(
        "रविवार को नया रिडीम अनुरोध नहीं किया जा सकता। रिडीम सोमवार से शनिवार तक करें, और कोड रविवार को मिलेगा।"
      );
      return;
    }

    if (hasRedeemedThisWeek(state)) {
      setStatusMsg(
        "इस सप्ताह का रिडीम अनुरोध पहले ही किया जा चुका है (सप्ताह में 1 रिडीम मान्य)।"
      );
      return;
    }

    if (state.totalCoins < tier.coins) {
      setStatusMsg(
        `इस कार्ड के लिए ${tier.coins} सिक्के चाहिए। आपके पास अभी ${state.totalCoins} सिक्के हैं।`
      );
      return;
    }

    const nowMs = Date.now();
    const newRedemption: RedemptionItem = {
      id: `${nowMs}`,
      tierLabel: `${tier.rewardLabel} गिफ्ट कार्ड`,
      coinsSpent: tier.coins,
      rewardValue: tier.rewardLabel,
      status: "pending_approval",
      date: new Date(nowMs).toLocaleString("hi-IN"),
      weekKey: getCurrentWeekKey(new Date(nowMs)),
    };

    const nextCoins = Math.max(0, state.totalCoins - tier.coins);
    const updated: LocalPlayerState = {
      ...state,
      totalCoins: nextCoins,
      redemptions: [newRedemption, ...state.redemptions],
      activityHistory: [
        {
          id: `${nowMs}-redeem`,
          summary: `रिडीम अनुरोध दर्ज (${tier.rewardLabel} • -${tier.coins} सिक्के)`,
          coinDelta: -tier.coins,
          dateTime: new Date(nowMs).toLocaleString("hi-IN"),
          dateKey: getTodayKey(new Date(nowMs)),
        },
        ...(state.activityHistory || []),
      ],
    };

    setState(updated);
    setCelebratingId(tier.id);
    setTimeout(() => setCelebratingId(null), 800);
    setStatusMsg(
      `${tier.rewardLabel} कार्ड के लिए ${tier.coins} सिक्के कट गए हैं। गिफ्ट कोड रविवार को इसी रिडीम कार्ड में दिखेगा।`
    );
    syncAccountProgress(updated);
  }

  return (
    <div className="eye-safe-bg min-h-screen text-stone-900">
      <TopHud state={state} />

      <main className="mx-auto max-w-6xl space-y-7 px-4 py-6">
        <section className="eye-safe-card p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-200 px-3 py-1 text-xs font-black text-amber-950">
              <Gift className="h-4 w-4 text-amber-800" />
              <span>रिवॉर्ड स्टोर • कस्टम सिक्का दर</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-teal-200 px-3 py-1 text-xs font-black text-teal-950">
              <Calendar className="h-3.5 w-3.5 text-teal-800" />
              <span>
                {canRedeemToday
                  ? "आज रिडीम खुला है (रविवार को कोड दिखेगा)"
                  : "आज रविवार है: नया रिडीम बंद, कोड देखने का दिन"}
              </span>
            </span>
          </div>

          <h1 className="text-2xl font-black text-stone-900">
            गिफ्ट कार्ड रिडीम करें
          </h1>
          <p className="text-xs sm:text-sm font-bold text-stone-600">
            रिडीम <strong>सोमवार से शनिवार</strong> तक किया जा सकता है, लेकिन
            गिफ्ट कोड केवल <strong>रविवार</strong> को उसी रिडीम कार्ड में
            दिखेगा।
          </p>

          {statusMsg && (
            <div className="rounded-xl border border-teal-400 bg-teal-100/90 px-4 py-2.5 text-xs sm:text-sm font-black text-teal-950">
              {statusMsg}
            </div>
          )}
        </section>

        {/* रिडीम किए गए गिफ्ट कार्ड्स (कोड केवल रविवार को उसी कार्ड में दिखेगा) */}
        <section className="eye-safe-card space-y-4 p-6">
          <div className="flex items-center gap-2 text-lg font-black text-stone-900">
            <KeyRound className="h-5 w-5 text-teal-700" />
            <h2>आपके रिडीम कार्ड्स</h2>
          </div>

          {state.redemptions.length === 0 ? (
            <p className="text-sm font-bold text-stone-600">
              अभी कोई रिडीम कार्ड नहीं बनाया गया है।
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {state.redemptions.map((item) => (
                <div
                  key={item.id}
                  className="giftcard-metallic flex flex-col justify-between p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-stone-300/80 pb-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-300/90 px-3 py-1 text-xs font-black text-stone-950">
                      <Gift className="h-3.5 w-3.5" />
                      <span>{item.tierLabel}</span>
                    </span>
                    <span className="rounded-lg bg-teal-200/90 px-2.5 py-1 text-xs font-black text-teal-950">
                      {item.status}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-2xl font-black text-stone-900">
                      {item.rewardValue}
                    </span>
                    <span className="text-xs font-black text-stone-700">
                      खर्च: {item.coinsSpent} सिक्के
                    </span>
                  </div>

                  <p className="text-xs font-bold text-stone-600">
                    दिनांक: {item.date}
                  </p>

                  {item.delayNotice && (
                    <p className="text-xs font-extrabold text-rose-800">
                      {item.delayNotice}
                    </p>
                  )}

                  {sundayCodeVisible ? (
                    item.giftCode ? (
                      <div className="rounded-xl border border-emerald-500 bg-emerald-100 px-3.5 py-2 text-xs sm:text-sm font-black text-emerald-950">
                        गिफ्ट कोड:{" "}
                        <span className="select-all">{item.giftCode}</span>
                      </div>
                    ) : (
                      <div className="rounded-xl bg-[#dcd7cb] px-3.5 py-2 text-xs font-extrabold text-stone-700">
                        आज रविवार है — एडमिन द्वारा कोड डालने का इंतज़ार है।
                      </div>
                    )
                  ) : (
                    <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#dcd7cb] px-3.5 py-2 text-xs font-extrabold text-stone-700">
                      <Clock className="h-3.5 w-3.5 text-amber-700" />
                      <span>गिफ्ट कोड केवल रविवार को इसी कार्ड में दिखेगा।</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* उपलब्ध गिफ्ट कार्ड्स (मैटेलिक कार्ड डिज़ाइन) */}
        <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {REWARD_TIERS.map((tier) => {
            const enoughCoins = state.totalCoins >= tier.coins;
            const disabled =
              !canRedeemToday || alreadyRedeemedWeek || !enoughCoins;

            return (
              <div
                key={tier.id}
                className={`giftcard-metallic flex flex-col justify-between p-5 ${
                  celebratingId === tier.id ? "coin-3d-celebrate" : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-stone-300/80 pb-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-300/90 px-3 py-1 text-xs font-black text-stone-950">
                      <Gift className="h-3.5 w-3.5" />
                      <span>{tier.rewardLabel} कार्ड</span>
                    </span>
                    {!canRedeemToday || alreadyRedeemedWeek || !enoughCoins ? (
                      <Lock className="h-4 w-4 text-stone-600" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    )}
                  </div>

                  <div className="mt-4 text-2xl font-black text-stone-900">
                    {tier.rewardLabel}
                  </div>
                  <p className="mt-1 text-sm font-black text-amber-800">
                    {tier.coins} सिक्के
                  </p>
                </div>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleRedeem(tier)}
                  className={`btn-3d-rich mt-5 w-full py-2.5 text-xs sm:text-sm font-black ${
                    disabled
                      ? "cursor-not-allowed bg-stone-300 text-stone-600"
                      : "btn-indigo-3d"
                  }`}
                >
                  {!canRedeemToday
                    ? "रविवार को रिडीम बंद"
                    : alreadyRedeemedWeek
                    ? "इस सप्ताह रिडीम हो चुका"
                    : !enoughCoins
                    ? "सिक्के कम हैं"
                    : "अभी रिडीम करें"}
                </button>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}