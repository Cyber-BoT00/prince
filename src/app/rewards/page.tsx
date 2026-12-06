"use client";

import { useEffect, useState } from "react";
import { Calendar, CheckCircle2, Clock } from "lucide-react";
import { TopHud } from "@/components/TopHud";
import { WeekDayStrip } from "@/components/WeekDayStrip";
import { PlayStoreGiftCard } from "@/components/PlayStoreGiftCard";
import { LoginGate } from "@/components/LoginGate";
import { isPlayerLoggedIn, syncAccountProgress } from "@/lib/auth";
import {
  LocalPlayerState,
  REWARD_TIERS,
  RewardTier,
  getCurrentWeekKey,
  hasRedeemedThisWeek,
  isSundayRedeemWindowOpen,
  loadPlayerState,
} from "@/lib/gameRules";

export default function RewardsPage() {
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [state, setState] = useState<LocalPlayerState | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const authed = isPlayerLoggedIn();
    setLoggedIn(authed);
    if (authed) {
      setState(loadPlayerState());
    }
    setReady(true);
  }, []);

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

  const isWindowOpen = isSundayRedeemWindowOpen(new Date());
  const alreadyRedeemedWeek = hasRedeemedThisWeek(state);
  const hasEnoughSubjects =
    state.subjectsPlayedToday.length >= state.minSubjectsPerDay;

  function claimTier(tier: RewardTier) {
    if (!state) return;
    if (!isSundayRedeemWindowOpen(new Date())) {
      setMessage(
        "इनाम सिर्फ़ रविवार को सुबह 7:00 AM से रात 10:00 PM के बीच ही रिडीम होगा!"
      );
      return;
    }
    if (alreadyRedeemedWeek) {
      setMessage(
        "इस हफ्ते का 1 इनाम पहले ही लिया जा चुका है। अगले रविवार आएँ!"
      );
      return;
    }
    if (state.totalCoins < tier.coins) {
      setMessage(`इस इनाम के लिए ${tier.coins} सिक्के चाहिए।`);
      return;
    }
    if (!hasEnoughSubjects) {
      setMessage(
        `इनाम लेने से पहले आज कम से कम ${state.minSubjectsPerDay} विषय खेलें।`
      );
      return;
    }

    const updated: LocalPlayerState = {
      ...state,
      totalCoins: state.totalCoins - tier.coins,
      redemptions: [
        {
          id: `${Date.now()}`,
          tierLabel: tier.rewardLabel,
          coinsSpent: tier.coins,
          rewardValue: tier.rewardLabel,
          status: "pending_approval",
          date: new Date().toLocaleString("hi-IN"),
          weekKey: getCurrentWeekKey(),
        },
        ...state.redemptions,
      ],
    };

    setState(updated);
    syncAccountProgress(updated);
    setMessage(
      `${tier.rewardLabel} (${tier.coins} सिक्के) का अनुरोध भेज दिया गया है!`
    );
  }

  return (
    <div className="eye-safe-bg min-h-screen text-stone-900">
      <TopHud state={state} />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-stone-900">इनाम बॉक्स</h1>
            <p className="text-sm font-bold text-stone-600">
              तुम्हारे सिक्के: <strong>{state.totalCoins}</strong> • नियम:{" "}
              <strong>रविवार 7 AM – 10 PM, हफ्ते में 1 बार</strong>
            </p>
          </div>

          <div
            className={`btn-3d-rich inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-black ${
              isWindowOpen && !alreadyRedeemedWeek
                ? "btn-emerald-3d"
                : "bg-amber-200/90 text-amber-950"
            }`}
          >
            <Calendar className="h-4 w-4" />
            <span>
              {!isWindowOpen
                ? "रविवार 7 AM – 10 PM को खुलेगा"
                : alreadyRedeemedWeek
                ? "इस हफ्ते का 1 इनाम पूरा हो गया"
                : "इनाम रिडीम खुला है!"}
            </span>
          </div>
        </div>

        <WeekDayStrip />

        {message && (
          <div className="eye-safe-card bg-[#f3ead6] p-4 text-sm font-black text-stone-900">
            {message}
          </div>
        )}

        <div className="grid gap-6 sm:grid-cols-2">
          {REWARD_TIERS.map((tier) => {
            const canClaim =
              isWindowOpen &&
              !alreadyRedeemedWeek &&
              state.totalCoins >= tier.coins &&
              hasEnoughSubjects;

            const buttonLabel = !isWindowOpen
              ? "रविवार 7 AM – 10 PM में खुलेगा"
              : alreadyRedeemedWeek
              ? "हफ्ते की सीमा पूरी (1/1)"
              : state.totalCoins >= tier.coins
              ? hasEnoughSubjects
                ? "इनाम माँगें"
                : `आज ${state.minSubjectsPerDay} विषय खेलें`
              : `${tier.coins - state.totalCoins} सिक्के और चाहिए`;

            return (
              <PlayStoreGiftCard
                key={tier.id}
                coins={tier.coins}
                rewardLabel={tier.rewardLabel}
                minDaysAtCap={tier.minDaysAtCap}
                canClaim={canClaim}
                buttonLabel={buttonLabel}
                onClaim={() => claimTier(tier)}
              />
            );
          })}
        </div>

        {state.redemptions.length > 0 && (
          <section className="eye-safe-card p-5 space-y-3">
            <h2 className="text-lg font-black text-stone-900">
              तुम्हारे इनाम अनुरोध
            </h2>
            <div className="space-y-2.5">
              {state.redemptions.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#e3dfd3] px-4 py-3 text-xs sm:text-sm font-black text-stone-900"
                >
                  <div>
                    <span>{item.tierLabel} गिफ्ट कार्ड</span>
                    <span className="ml-2 text-stone-600">
                      ({item.coinsSpent} सिक्के • {item.date})
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1 text-xs font-black ${
                      item.status === "approved"
                        ? "bg-emerald-200 text-emerald-950"
                        : "bg-amber-200 text-amber-950"
                    }`}
                  >
                    {item.status === "approved" ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>मंजूर हो गया</span>
                      </>
                    ) : (
                      <>
                        <Clock className="h-3.5 w-3.5" />
                        <span>मंजूरी बाकी है</span>
                      </>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}