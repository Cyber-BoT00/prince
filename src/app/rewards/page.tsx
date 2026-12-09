"use client";

import React, { useEffect, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Lock,
  Sparkles,
} from "lucide-react";
import { TopHud, Coin3DIcon } from "@/components/TopHud";
import { LoginGate } from "@/components/LoginGate";
import { GlbStage3D } from "@/components/GlbStage3D";
import { isPlayerLoggedIn, loginPlayerAsync, syncAccountProgress } from "@/lib/auth";
import {
  ActivityHistoryEntry,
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
  savePlayerState,
} from "@/lib/gameRules";

function formatRewardAmount(
  coinsSpent: number,
  rewardLabel?: string,
  amountRupees?: number
): string {
  if (typeof amountRupees === "number" && amountRupees > 0) {
    return `₹${amountRupees}`;
  }
  const match = rewardLabel?.match(/₹\s*\d+/);
  if (match) return match[0].replace(/\s+/g, "");
  const rupeeValue = Math.max(9, Math.round(coinsSpent / 10) * 10);
  return `₹${rupeeValue}`;
}

function GooglePlayTriangleSvg({ className = "h-16 w-16" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      aria-label="Google Play Logo"
    >
      <defs>
        <clipPath id="gplay-tri-clip">
          <path d="M22 14 C22 8, 28 5, 34 8 L104 49 C110 53, 110 61, 104 65 L34 106 C28 109, 22 106, 22 100 Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#gplay-tri-clip)">
        <polygon points="18,4 74,57 18,112" fill="#00B4F0" />
        <polygon points="18,4 114,42 74,57" fill="#00D26A" />
        <polygon points="18,112 74,57 114,72" fill="#F43F5E" />
        <polygon points="74,57 114,42 114,72" fill="#FACC15" />
      </g>
    </svg>
  );
}

function RetailHangerPunchhole() {
  return (
    <div className="gplay-hanger-slot" aria-hidden="true" title="Gift Card Hanger Slot">
      <div className="gplay-hanger-arch" />
      <div className="gplay-hanger-base" />
      <div className="gplay-hanger-mask" />
    </div>
  );
}

function GooglePlayGiftCard({
  item,
  copiedId,
  onCopy,
}: {
  item: RedemptionItem;
  copiedId: string | null;
  onCopy: (item: RedemptionItem) => void;
}) {
  const codeVisible = canViewRedemptionCode(item, Date.now());
  const rawCode = (item.giftCode || item.code || "").trim();
  const displayCode =
    codeVisible && rawCode
      ? rawCode
      : item.status === "delayed_refunded"
        ? "REFUNDED"
        : "SUNDAY-CODE";
  const amountLabel = formatRewardAmount(
    item.coinsSpent,
    item.rewardLabel,
    item.amountRupees
  );

  return (
    <article className="gplay-retail-card mx-auto w-full max-w-sm flex flex-col justify-between">
      <div className="gplay-retail-top">
        <RetailHangerPunchhole />

        <div className="flex items-center justify-center">
          <span className="inline-flex items-center gap-1 rounded-full border-2 border-white bg-amber-300 px-3 py-0.5 text-xs font-black text-slate-950">
            <Coins className="h-3.5 w-3.5 text-amber-800" />
            <span>{item.coinsSpent} Coins</span>
          </span>
        </div>

        <div className="mt-2 text-lg sm:text-xl font-extrabold tracking-tight text-white">
          Recharge
        </div>
        <div className="text-3xl sm:text-4xl font-black leading-tight tracking-tight text-white">
          Google Play
        </div>
        <div className="mt-1 text-4xl sm:text-5xl font-black tracking-tight text-white">
          {amountLabel}
        </div>
      </div>

      <div className="gplay-retail-bottom flex flex-col items-center space-y-3.5 text-slate-950">
        <GooglePlayTriangleSvg className="h-20 w-20" />

        <div className="w-full text-center">
          <div className="inline-block rounded-full border border-blue-400 bg-blue-100 px-3 py-0.5 text-[11px] font-black uppercase text-blue-950">
            {item.status}
          </div>
          <h3 className="mt-1 text-sm font-black text-slate-900">
            {item.rewardLabel || item.tierLabel}
          </h3>
        </div>

        {item.delayNotice && (
          <p className="w-full rounded-xl border border-red-400 bg-red-100 px-3 py-2 text-center text-xs font-extrabold text-red-900">
            {item.delayNotice}
          </p>
        )}

        <div className="flex w-full items-center justify-between gap-2 rounded-2xl border-2 border-dashed border-blue-500 bg-amber-100 px-3.5 py-2.5">
          <div className="text-left">
            <div className="text-[10px] font-black uppercase text-slate-700">
              {codeVisible && rawCode ? "Redeem Code" : "Code Status"}
            </div>
            <div className="font-mono text-sm sm:text-base font-black tracking-wider text-slate-950">
              {displayCode}
            </div>
          </div>

          {codeVisible && rawCode && (
            <button
              type="button"
              onClick={() => onCopy(item)}
              className="btn-3d-glossy btn-3d-emerald inline-flex items-center gap-1 px-3 py-1.5 text-xs font-black"
            >
              {copiedId === item.id ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>कॉपी</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>कॉपी</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="flex w-full items-center justify-between text-[11px] font-bold text-slate-600">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>{item.date}</span>
          </span>
          <span className="font-black text-blue-800">{item.coinsSpent} Coins</span>
        </div>
      </div>
    </article>
  );
}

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
        if (active) {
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

  function handleRequestReward(tier: RewardTier) {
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

    if (state.totalCoins < tier.coins) {
      setStatusNote(
        `₹${tier.amountRupees} कार्ड के लिए ${tier.coins} सिक्के चाहिए (आपके पास अभी ${state.totalCoins} सिक्के हैं)।`
      );
      return;
    }

    const nowMs = Date.now();
    const newRedemption: RedemptionItem = {
      id: `rdm-${nowMs}`,
      tierId: tier.id,
      tierLabel: `${tier.coins} Coins • ₹${tier.amountRupees}`,
      rewardLabel: tier.rewardLabel,
      amountRupees: tier.amountRupees,
      coinsSpent: tier.coins,
      date: new Date(nowMs).toLocaleString("hi-IN"),
      createdAt: new Date(nowMs).toISOString(),
      status: "pending_approval",
    };

    const newActivity: ActivityHistoryEntry = {
      id: `act-${nowMs}`,
      summary: `रिवॉर्ड अनुरोध: ${tier.rewardLabel} (${tier.coins} Coins)`,
      coinDelta: -tier.coins,
      dateTime: new Date(nowMs).toLocaleString("hi-IN"),
      dateKey: getTodayKey(new Date(nowMs)),
    };

    const updated: LocalPlayerState = {
      ...state,
      totalCoins: Math.max(0, state.totalCoins - tier.coins),
      redemptions: [newRedemption, ...redemptions],
      activityHistory: [newActivity, ...activityHistory],
    };

    setState(updated);
    savePlayerState(updated);
    void syncAccountProgress(updated);
    setStatusNote(
      `"${tier.rewardLabel}" (${tier.coins} Coins) के लिए अनुरोध भेज दिया गया है!`
    );
  }

  async function handleCopyCode(item: RedemptionItem) {
    const codeText = (item.giftCode || item.code || "").trim();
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

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-7">
        <section className="box-3d-glass p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-orange-500 bg-orange-100 px-3 py-1 text-xs font-black text-orange-950">
                <CalendarCheck className="h-4 w-4 text-orange-700" />
                <span>
                  सप्ताह: {currentWeek} •{" "}
                  {isSunday ? "आज रविवार (खुला)" : "रविवार को खुलता है"}
                </span>
              </span>
              <h1 className="text-3d-title mt-2 text-3xl sm:text-4xl font-black text-slate-950">
                रिवॉर्ड स्टोर व गिफ्ट कार्ड माउंट
              </h1>
              <p className="text-3d-sub mt-1 text-sm font-bold text-slate-800">
                ₹9 से ₹799 तक के Google Play Recharge कार्ड माउंट—सिक्के जोड़ें और रविवार को रिडीम करें।
              </p>
            </div>

            <div className="flex items-center gap-4">
              <GlbStage3D
                modelUrl="/models/bird-reward.glb"
                className="h-28 w-28 sm:h-32 sm:w-32"
                spinSpeed={0}
                bobAmplitude={0.14}
                scaleMultiplier={1.75}
                cameraDistance={3.2}
              />
              <div className="inline-flex items-center gap-2 rounded-full border-2 border-amber-500 bg-amber-100 px-4 py-2.5 text-base font-black text-amber-950">
                <Coin3DIcon className="h-7 w-7" />
                <span>{state.totalCoins} सिक्के</span>
              </div>
            </div>
          </div>

          {statusNote && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border-2 border-blue-500 bg-blue-100 px-4 py-3 text-xs sm:text-sm font-black text-blue-950">
              <Sparkles className="h-4 w-4 shrink-0 text-blue-700" />
              <span>{statusNote}</span>
            </div>
          )}
        </section>

        {/* 8 Card Mount Tiers: ₹9–70 to ₹799–4700 */}
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {REWARD_TIERS.map((tier) => {
            const hasEnough = state.totalCoins >= tier.coins;
            const canClaim = isSunday && !redeemedThisWeek && hasEnough;

            return (
              <div
                key={tier.id}
                className="gplay-retail-card flex flex-col justify-between"
              >
                <div className="gplay-retail-top">
                  <RetailHangerPunchhole />
                  <div className="inline-flex items-center gap-1 rounded-full border border-white bg-amber-300 px-2.5 py-0.5 text-[11px] font-black text-slate-950">
                    <Coins className="h-3 w-3 text-amber-800" />
                    <span>{tier.coins} Coins</span>
                  </div>
                  <div className="mt-1.5 text-sm font-extrabold text-white">
                    Recharge
                  </div>
                  <div className="text-2xl font-black leading-tight text-white">
                    Google Play
                  </div>
                  <div className="mt-0.5 text-3xl font-black text-white">
                    ₹{tier.amountRupees}
                  </div>
                </div>

                <div className="gplay-retail-bottom flex flex-1 flex-col items-center justify-between space-y-3 text-center text-slate-950">
                  <GooglePlayTriangleSvg className="h-14 w-14" />

                  <div>
                    <h2 className="text-xs font-black text-slate-900">
                      ₹{tier.amountRupees} • {tier.coins} Coins
                    </h2>
                    <p className="mt-0.5 text-[11px] font-extrabold text-slate-600">
                      {hasEnough
                        ? "सिक्के पूरे हैं"
                        : `${tier.coins - state.totalCoins} सिक्के और चाहिए`}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!canClaim}
                    onClick={() => handleRequestReward(tier)}
                    className={`btn-3d-glossy w-full py-2 text-xs font-black ${
                      canClaim
                        ? "btn-3d-emerald"
                        : "btn-3d-amber opacity-75 cursor-not-allowed"
                    }`}
                  >
                    {canClaim ? (
                      <span>रिडीम करें</span>
                    ) : !isSunday ? (
                      <span className="inline-flex items-center justify-center gap-1">
                        <Lock className="h-3 w-3" />
                        <span>केवल रविवार</span>
                      </span>
                    ) : redeemedThisWeek ? (
                      <span>हो चुका है</span>
                    ) : (
                      <span>सिक्के पूरे करें</span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        {/* Redeemed Google Play Gift Cards (Shown only after redemption exists) */}
        <section className="box-3d-slab p-6 space-y-4">
          <h2 className="text-xl font-black text-slate-950">
            मेरे गिफ्ट कार्ड ({visibleRedemptions.length})
          </h2>

          {visibleRedemptions.length === 0 ? (
            <div className="rounded-2xl border-2 border-blue-300 bg-blue-50 p-5 text-center text-sm font-black text-blue-950">
              अभी कोई गिफ्ट कार्ड मौजूद नहीं है। रविवार को सिक्कों से रिवॉर्ड रिडीम करने पर आपका Google Play गिफ्ट कार्ड यहाँ दिखेगा।
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2">
              {visibleRedemptions.map((item) => (
                <GooglePlayGiftCard
                  key={item.id}
                  item={item}
                  copiedId={copiedId}
                  onCopy={handleCopyCode}
                />
              ))}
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
                        (
                        {entry.coinDelta > 0
                          ? `+${entry.coinDelta}`
                          : entry.coinDelta}
                        )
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