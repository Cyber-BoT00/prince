"use client";

import React, { useEffect, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Copy,
  Gift,
  Lock,
  Sparkles,
} from "lucide-react";
import { TopHud, Coin3DIcon } from "@/components/TopHud";
import { LoginGate } from "@/components/LoginGate";
import { isPlayerLoggedIn, loginPlayerAsync, syncAccountProgress } from "@/lib/auth";
import {
  ActivityHistoryEntry,
  LocalPlayerState,
  REWARD_TIERS,
  RedemptionItem,
  canViewRedemptionCode,
  getCurrentWeekKey,
  getTodayKey,
  hasRedeemedThisWeek,
  isRedemptionDayAllowed,
  loadPlayerState,
  savePlayerState,
} from "@/lib/gameRules";

export default function RewardsPage() {
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [state, setState] = useState<LocalPlayerState | null>(null);
  const [statusNote, setStatusNote] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
        if (active) setState(synced);
      }

      if (active) setReady(true);
    }

    void init();
    return () => {
      active = false;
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

  const now = new Date();
  const isSunday = isRedemptionDayAllowed(now);
  const redeemedThisWeek = hasRedeemedThisWeek(state, now);
  const currentWeek = getCurrentWeekKey(now);
  const redemptions = state.redemptions ?? [];
  const dismissedIds = state.dismissedRedeemIds ?? [];
  const visibleRedemptions = redemptions.filter(
    (item) => !dismissedIds.includes(item.id)
  );
  const activityHistory = state.activityHistory ?? [];

  function handleRequestReward(tierCoins: number, rewardLabel: string) {
    if (!state) return;

    if (!isSunday) {
      setStatusNote("रिवॉर्ड रिडीम करने की अनुमति केवल रविवार (Sunday) को है।");
      return;
    }

    if (redeemedThisWeek) {
      setStatusNote(
        `इस सप्ताह (${currentWeek}) के लिए रिवॉर्ड अनुरोध पहले ही दर्ज हो चुका है।`
      );
      return;
    }

    if (state.totalCoins < tierCoins) {
      setStatusNote(
        `इस रिवॉर्ड के लिए ${tierCoins} सिक्के चाहिए (आपके पास अभी ${state.totalCoins} सिक्के हैं)।`
      );
      return;
    }

    const nowMs = Date.now();
    const newRedemption: RedemptionItem = {
      id: `rdm-${nowMs}`,
      tierId: `coins-${tierCoins}`,
      tierLabel: `${tierCoins} सिक्के (${rewardLabel})`,
      rewardLabel,
      coinsSpent: tierCoins,
      date: new Date(nowMs).toLocaleString("hi-IN"),
      createdAt: new Date(nowMs).toISOString(),
      status: "pending_approval",
    };

    const newActivity: ActivityHistoryEntry = {
      id: `act-${nowMs}`,
      summary: `रिवॉर्ड अनुरोध: ${rewardLabel}`,
      coinDelta: -tierCoins,
      dateTime: new Date(nowMs).toLocaleString("hi-IN"),
      dateKey: getTodayKey(new Date(nowMs)),
    };

    const updated: LocalPlayerState = {
      ...state,
      totalCoins: Math.max(0, state.totalCoins - tierCoins),
      redemptions: [newRedemption, ...redemptions],
      activityHistory: [newActivity, ...activityHistory],
    };

    setState(updated);
    savePlayerState(updated);
    void syncAccountProgress(updated);
    setStatusNote(
      `"${rewardLabel}" के लिए ${tierCoins} सिक्के खर्च कर अनुरोध भेज दिया गया है!`
    );
  }

  async function handleCopyCode(item: RedemptionItem) {
    const codeText = item.giftCode || item.code || "";
    if (!codeText || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(codeText);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  return (
    <div className="theme-rewards-3d min-h-screen text-slate-950">
      <TopHud state={state} />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-7">
        {/* Header Banner */}
        <section className="box-3d-glass p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-orange-500 bg-orange-100 px-3 py-1 text-xs font-black text-orange-950">
                <CalendarCheck className="h-4 w-4 text-orange-700" />
                <span>सप्ताह: {currentWeek} • {isSunday ? "आज रविवार (खुला)" : "रविवार को खुलता है"}</span>
              </span>
              <h1 className="text-3d-title mt-2 text-3xl sm:text-4xl font-black text-slate-950">
                रिवॉर्ड स्टोर व रिडीम कार्ड
              </h1>
              <p className="text-3d-sub mt-1 text-sm font-bold text-slate-800">
                सिक्के बचाएँ और रविवार को अपना रिवॉर्ड कार्ड अनलॉक करें।
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border-2 border-amber-500 bg-amber-100 px-4 py-2.5 text-base font-black text-amber-950">
              <Coin3DIcon className="h-7 w-7" />
              <span>{state.totalCoins} सिक्के</span>
            </div>
          </div>

          {statusNote && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border-2 border-blue-500 bg-blue-100 px-4 py-3 text-xs sm:text-sm font-black text-blue-950">
              <Sparkles className="h-4 w-4 shrink-0 text-blue-700" />
              <span>{statusNote}</span>
            </div>
          )}
        </section>

        {/* Reward Tiers Grid */}
        <section className="grid gap-4 sm:grid-cols-2">
          {REWARD_TIERS.map((tier, idx) => {
            const hasEnough = state.totalCoins >= tier.coins;
            const canClaim = isSunday && !redeemedThisWeek && hasEnough;
            const sheetClass = `paper-sheet-${idx % 6}`;

            return (
              <div
                key={tier.id}
                className={`paper-3d-sheet ${sheetClass} flex flex-col justify-between p-5`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500 bg-amber-100 px-3 py-1 text-xs font-black text-amber-950">
                      <Gift className="h-3.5 w-3.5 text-orange-600" />
                      <span>{tier.coins} सिक्के</span>
                    </span>
                    <span className="text-xs font-black text-slate-800">
                      {hasEnough ? "सिक्के पूरे" : `${tier.coins - state.totalCoins} और चाहिए`}
                    </span>
                  </div>

                  <h2 className="text-xl font-black text-slate-950">
                    {tier.rewardLabel}
                  </h2>
                </div>

                <div className="mt-4 pt-2">
                  <button
                    type="button"
                    disabled={!canClaim}
                    onClick={() => handleRequestReward(tier.coins, tier.rewardLabel)}
                    className={`btn-3d-glossy w-full py-2.5 text-xs sm:text-sm font-black ${
                      canClaim ? "btn-3d-emerald" : "btn-3d-amber opacity-70 cursor-not-allowed"
                    }`}
                  >
                    {canClaim ? (
                      <span>अभी रिडीम करें</span>
                    ) : !isSunday ? (
                      <span className="inline-flex items-center justify-center gap-1.5">
                        <Lock className="h-3.5 w-3.5" />
                        <span>केवल रविवार को</span>
                      </span>
                    ) : redeemedThisWeek ? (
                      <span>इस सप्ताह हो चुका है</span>
                    ) : (
                      <span>सिक्के पूरे करें</span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        {/* Active Redeem Code Cards (Filtered by dismissedRedeemIds) */}
        <section className="box-3d-slab p-6 space-y-4">
          <h2 className="text-xl font-black text-slate-950">
            मेरे रिडीम कार्ड ({visibleRedemptions.length})
          </h2>

          {visibleRedemptions.length === 0 ? (
            <div className="rounded-2xl border-2 border-blue-300 bg-blue-50 p-4 text-sm font-bold text-blue-950">
              कोई सक्रिय रिडीम कार्ड उपलब्ध नहीं है।
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {visibleRedemptions.map((item) => {
                const codeVisible = canViewRedemptionCode(item, Date.now());
                const codeValue = item.giftCode || item.code || "";

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border-2 border-green-500 bg-green-50 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-black text-slate-950">
                        {item.tierLabel}
                      </span>
                      <span className="rounded-xl border border-amber-500 bg-amber-100 px-2.5 py-0.5 text-xs font-black text-amber-950">
                        {item.status}
                      </span>
                    </div>

                    {item.delayNotice && (
                      <p className="text-xs font-extrabold text-red-700">
                        {item.delayNotice}
                      </p>
                    )}

                    {codeVisible && codeValue ? (
                      <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-amber-500 bg-amber-200 px-3 py-2">
                        <span className="font-mono text-sm font-black text-slate-950">
                          {codeValue}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(item)}
                          className="btn-3d-glossy btn-3d-amber inline-flex items-center gap-1 px-3 py-1 text-xs"
                        >
                          {copiedId === item.id ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>कॉपी</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>कॉपी करें</span>
                            </>
                          )}
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-slate-700">
                        कोड निर्धारित समय पर दिखेगा
                      </div>
                    )}

                    <div className="inline-flex items-center gap-1 text-xs font-bold text-slate-700">
                      <Clock className="h-3.5 w-3.5" />
                      <span>{item.date}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Activity History */}
        <section className="box-3d-slab p-6 space-y-3">
          <h2 className="text-xl font-black text-slate-950">
            रिवॉर्ड गतिविधि इतिहास ({activityHistory.length})
          </h2>

          {activityHistory.length === 0 ? (
            <p className="text-sm font-bold text-slate-700">
              अभी कोई गतिविधि दर्ज नहीं हुई है।
            </p>
          ) : (
            <div className="space-y-2">
              {activityHistory.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-bold"
                >
                  <span className="font-black text-slate-950">
                    {entry.summary}{" "}
                    {entry.coinDelta !== 0 && (
                      <span
                        className={
                          entry.coinDelta > 0
                            ? "text-green-700"
                            : "text-red-700"
                        }
                      >
                        ({entry.coinDelta > 0 ? `+${entry.coinDelta}` : entry.coinDelta})
                      </span>
                    )}
                  </span>
                  <span className="text-xs font-extrabold text-slate-700">
                    {entry.dateTime}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}