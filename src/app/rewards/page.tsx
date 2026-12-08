"use client";

import React, { useEffect, useState } from "react";
import { Calendar, CheckCircle2, Clock, Copy, Gift, KeyRound, Lock } from "lucide-react";
import { TopHud, Coin3DIcon } from "@/components/TopHud";
import { LoginGate } from "@/components/LoginGate";
import { GlbStage3D } from "@/components/GlbStage3D";
import { triggerCoinFlyToStore } from "@/components/CoinBurstOverlay";
import { isPlayerLoggedIn, loginPlayerAsync, syncAccountProgress } from "@/lib/auth";
import {
  LocalPlayerState,
  REWARD_TIERS,
  RedemptionItem,
  RewardTier,
  canViewRedemptionCode,
  getCurrentWeekKey,
  getTodayKey,
  hasRedeemedThisWeek,
  isRedemptionDayAllowed,
  loadPlayerState,
} from "@/lib/gameRules";

function GooglePlayTriangleSvg({ className = "h-14 w-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 112" className={className} aria-hidden="true">
      <polygon points="10,6 68,56 10,56" fill="#00D2FF" />
      <polygon points="10,6 88,50 68,56" fill="#00E676" />
      <polygon points="68,56 88,50 88,62 68,56" fill="#FFC400" />
      <polygon points="10,56 68,56 88,62 10,106" fill="#FF1744" />
    </svg>
  );
}

function PlayRechargeCardShell({
  rewardLabel,
  children,
}: {
  rewardLabel: string;
  children: React.ReactNode;
}) {
  return (
    <div className="box-3d-slab overflow-hidden">
      <div
        className="relative px-4 pt-3 pb-5 text-center text-white"
        style={{
          background:
            "linear-gradient(125deg, #00b4f0 0%, #00d28c 48%, #f5b700 80%, #f04438 100%)",
        }}
      >
        <div className="mx-auto mb-2 flex h-5 w-14 items-center justify-center rounded-full bg-white/95 shadow-inner">
          <div className="h-2.5 w-8 rounded-full bg-stone-200" />
        </div>
        <div className="text-xs font-extrabold tracking-wide drop-shadow-sm">
          Recharge
        </div>
        <div className="mt-0.5 text-lg font-black leading-tight drop-shadow-sm">
          Google Play
        </div>
        <div className="text-3d-sub mt-1 text-2xl font-black tracking-tight">
          {rewardLabel}
        </div>
      </div>

      <div className="bg-white p-4 text-stone-900">{children}</div>
    </div>
  );
}

export default function RewardsPage() {
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [state, setState] = useState<LocalPlayerState | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [celebratingId, setCelebratingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function init() {
      const authed = isPlayerLoggedIn();
      if (!active) return;
      setLoggedIn(authed);

      if (authed) {
        setState(loadPlayerState());
        const synced = await loginPlayerAsync();
        if (active) setState(synced);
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
      <div className="theme-rewards-3d min-h-screen">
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

  const currentDate = now ?? new Date();
  const canRedeemToday = isRedemptionDayAllowed(currentDate);
  const alreadyRedeemedWeek = hasRedeemedThisWeek(state);

  function handleRedeem(tier: RewardTier, btnEl?: HTMLElement | null) {
    if (!state) return;

    if (!isRedemptionDayAllowed(new Date())) {
      setStatusMsg(
        "रविवार को नया रिडीम अनुरोध नहीं किया जा सकता। रिडीम सोमवार से शनिवार तक करें।"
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
      tierLabel: `${tier.rewardLabel} Google Play कार्ड`,
      coinsSpent: tier.coins,
      rewardValue: tier.rewardLabel,
      status: "pending_approval",
      date: new Date(nowMs).toLocaleString("hi-IN"),
      weekKey: getCurrentWeekKey(new Date(nowMs)),
      codeVisibilityMode: "sunday",
    };

    const updated: LocalPlayerState = {
      ...state,
      totalCoins: Math.max(0, state.totalCoins - tier.coins),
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
    triggerCoinFlyToStore(5, btnEl);
    setStatusMsg(
      `${tier.rewardLabel} कार्ड के लिए ${tier.coins} सिक्के कट गए हैं। गिफ्ट कोड एडमिन सेटिंग के अनुसार इसी रिडीम कार्ड में दिखेगा।`
    );
    syncAccountProgress(updated);
  }

  function handleCopyCode(id: string, code: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(code);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  return (
    <div className="theme-rewards-3d min-h-screen text-white">
      <TopHud state={state} />

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-7">
        <section className="box-3d-glass flex flex-col justify-between gap-4 p-6 md:flex-row md:items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-1 text-xs font-black text-amber-200">
                <Gift className="h-4 w-4" />
                <span>GOOGLE PLAY REWARD VAULT</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-1 text-xs font-black text-white">
                <Calendar className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  {canRedeemToday
                    ? "आज रिडीम अनुरोध खुला है"
                    : "आज रविवार है: नया रिडीम बंद"}
                </span>
              </span>
            </div>

            <h1 className="text-3d-title text-3xl sm:text-5xl font-black">
              गिफ्ट कार्ड स्टोर
            </h1>
            <p className="text-3d-sub text-xs sm:text-sm font-bold text-white/90">
              सोमवार से शनिवार तक कार्ड रिडीम करें; कोड एडमिन के समय विकल्प के
              अनुसार उसी कार्ड में दिखेगा।
            </p>

            {statusMsg && (
              <div className="rounded-2xl border border-white/40 bg-emerald-950/55 px-4 py-3 text-xs sm:text-sm font-black text-emerald-200">
                {statusMsg}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-center">
            <GlbStage3D
              modelUrl="/models/bird-reward.glb"
              className="h-36 w-36 sm:h-44 sm:w-44"
              spinSpeed={0.85}
              bobAmplitude={0.12}
              scaleMultiplier={1.7}
              cameraDistance={3.1}
            />
          </div>
        </section>

        <section className="box-3d-glass space-y-4 p-6">
          <div className="flex items-center gap-2 text-xl font-black text-white text-3d-sub">
            <KeyRound className="h-5 w-5 text-amber-300" />
            <h2>आपके रिडीम कार्ड्स</h2>
          </div>

          {state.redemptions.length === 0 ? (
            <p className="text-sm font-bold text-white/85">
              अभी कोई रिडीम कार्ड नहीं बनाया गया है।
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {state.redemptions.map((item) => {
                const codeVisible = canViewRedemptionCode(item, currentDate);
                const mode = item.codeVisibilityMode || "sunday";

                return (
                  <PlayRechargeCardShell
                    key={item.id}
                    rewardLabel={item.rewardValue}
                  >
                    <div className="flex flex-col items-center text-center space-y-2.5">
                      <GooglePlayTriangleSvg className="h-14 w-14" />

                      <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-black">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1 text-stone-800">
                          <Coin3DIcon className="h-4 w-4" />
                          <span>{item.coinsSpent} सिक्के</span>
                        </span>
                        <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-amber-900">
                          {item.status}
                        </span>
                      </div>

                      <p className="text-[11px] font-bold text-stone-500">
                        {item.date}
                      </p>

                      {item.delayNotice && (
                        <p className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-extrabold text-rose-800">
                          {item.delayNotice}
                        </p>
                      )}

                      {codeVisible && item.giftCode ? (
                        <div className="w-full rounded-xl border border-emerald-400 bg-emerald-50 px-3 py-2.5">
                          <div className="text-[11px] font-extrabold text-emerald-800">
                            आपका रिडीम कोड
                          </div>
                          <div className="mt-1 flex items-center justify-center gap-2">
                            <span className="select-all text-sm font-black tracking-wider text-emerald-950">
                              {item.giftCode}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyCode(item.id, item.giftCode!)
                              }
                              className="btn-3d-glossy btn-3d-emerald inline-flex items-center gap-1 px-2.5 py-1 text-[11px]"
                            >
                              <Copy className="h-3 w-3" />
                              <span>
                                {copiedId === item.id ? "कॉपी हुआ" : "कॉपी"}
                              </span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-stone-100 px-3 py-2 text-xs font-extrabold text-stone-700">
                          <Clock className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                          <span>
                            {!item.giftCode
                              ? "एडमिन द्वारा कोड डालने का इंतज़ार है।"
                              : mode === "today_to_sunday"
                              ? "यह कोड केवल आज से रविवार तक दिखने के लिए निर्धारित था।"
                              : "कोड केवल रविवार को इसी कार्ड में दिखेगा।"}
                          </span>
                        </div>
                      )}
                    </div>
                  </PlayRechargeCardShell>
                );
              })}
            </div>
          )}
        </section>

        <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {REWARD_TIERS.map((tier) => {
            const enoughCoins = state.totalCoins >= tier.coins;
            const disabled =
              !canRedeemToday || alreadyRedeemedWeek || !enoughCoins;

            return (
              <div
                key={tier.id}
                className={
                  celebratingId === tier.id ? "coin-3d-celebrate" : ""
                }
              >
                <PlayRechargeCardShell rewardLabel={tier.rewardLabel}>
                  <div className="flex flex-col items-center text-center">
                    <GooglePlayTriangleSvg className="h-14 w-14" />

                    <div className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-black text-amber-800">
                      <Coin3DIcon className="h-5 w-5" />
                      <span>{tier.coins} सिक्के</span>
                      {!canRedeemToday ||
                      alreadyRedeemedWeek ||
                      !enoughCoins ? (
                        <Lock className="h-3.5 w-3.5 text-stone-500" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={(e) => handleRedeem(tier, e.currentTarget)}
                      className={`btn-3d-glossy mt-4 w-full py-2.5 text-xs sm:text-sm ${
                        disabled
                          ? "cursor-not-allowed bg-stone-300 text-stone-600"
                          : "btn-3d-amber"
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
                </PlayRechargeCardShell>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}