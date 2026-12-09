"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame, Gift, Home, Layers, LogOut, Settings } from "lucide-react";
import { isPlayerLoggedIn, loginPlayerAsync, logoutPlayer } from "@/lib/auth";
import {
  LocalPlayerState,
  loadPlayerState,
  savePlayerState,
} from "@/lib/gameRules";
import { GlbStage3D } from "@/components/GlbStage3D";
import { CoinBurstOverlay } from "@/components/CoinBurstOverlay";

export const COINS_SYNCED_EVENT = "class6-quest:coins-synced";

export interface CoinsSyncedDetail {
  totalCoins: number;
  coinsEarnedToday: number;
}

let pauseCloudCoinPollUntil = 0;

export function markLocalCoinWrite(holdMs = 4500) {
  pauseCloudCoinPollUntil = Date.now() + holdMs;
}

interface TopHudProps {
  state: LocalPlayerState;
}

export function HindiAksharMark({
  className = "h-7 w-7 text-xs",
}: {
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-yellow-400 via-orange-500 to-red-500 font-black text-white ${className}`}
      aria-hidden="true"
    >
      क6
    </span>
  );
}

export function Coin3DIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <GlbStage3D
      modelUrl="/models/coin.glb"
      className={className}
      spinSpeed={2.2}
      bobAmplitude={0.03}
      scaleMultiplier={1.75}
      cameraDistance={2.5}
      goldenTint
    />
  );
}

export function TopHud({ state }: TopHudProps) {
  const pathname = usePathname();
  const [liveCoins, setLiveCoins] = useState<number>(state.totalCoins);
  const [liveTodayCoins, setLiveTodayCoins] = useState<number>(
    state.coinsEarnedToday
  );

  // Keep HUD in sync with immediate local state changes
  useEffect(() => {
    setLiveCoins(state.totalCoins);
    setLiveTodayCoins(state.coinsEarnedToday);
  }, [state.totalCoins, state.coinsEarnedToday]);

  // Refresh ONLY coins from Supabase every 5 seconds across all devices
  useEffect(() => {
    let active = true;
    let inFlight = false;

    async function refreshCoinsFromCloud() {
      if (!active || inFlight) return;
      if (typeof window === "undefined" || !isPlayerLoggedIn()) return;
      if (Date.now() < pauseCloudCoinPollUntil) return;

      inFlight = true;
      try {
        const cloudState = await loginPlayerAsync();
        if (!active || Date.now() < pauseCloudCoinPollUntil) return;

        const nextTotal = Math.max(0, Number(cloudState.totalCoins) || 0);
        const nextToday = Math.max(0, Number(cloudState.coinsEarnedToday) || 0);

        const currentLocal = loadPlayerState();
        if (
          currentLocal.totalCoins !== nextTotal ||
          currentLocal.coinsEarnedToday !== nextToday
        ) {
          const patched: LocalPlayerState = {
            ...currentLocal,
            totalCoins: nextTotal,
            coinsEarnedToday: nextToday,
          };
          savePlayerState(patched);
        }

        setLiveCoins(nextTotal);
        setLiveTodayCoins(nextToday);

        window.dispatchEvent(
          new CustomEvent<CoinsSyncedDetail>(COINS_SYNCED_EVENT, {
            detail: {
              totalCoins: nextTotal,
              coinsEarnedToday: nextToday,
            },
          })
        );
      } catch {
        // Ignore transient network errors and retry on next 5s tick
      } finally {
        inFlight = false;
      }
    }

    const timer = window.setInterval(() => {
      void refreshCoinsFromCloud();
    }, 5000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const navItems = [
    { href: "/", label: "होम", icon: Home },
    { href: "/subjects", label: "विषय", icon: Layers },
    { href: "/rewards", label: "इनाम", icon: Gift },
    { href: "/settings", label: "सेटिंग", icon: Settings },
  ];

  return (
    <>
      <CoinBurstOverlay />
      <header className="sticky top-0 z-30 border-b-2 border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <HindiAksharMark className="h-9 w-9 text-sm transition-transform group-hover:scale-105" />
            <div className="leading-tight">
              <div className="text-base font-black tracking-wide text-slate-900">
                Class 6 Quest
              </div>
              <div className="text-[11px] font-extrabold text-slate-600">
                {state.studentName}
              </div>
            </div>
          </Link>

          <nav className="flex items-center gap-1.5 sm:gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-black transition ${
                    active
                      ? "bg-blue-600 text-white"
                      : "border-2 border-slate-200 bg-slate-50 text-slate-800 hover:border-blue-400 hover:bg-blue-50"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <div
              id="top-coin-store"
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-yellow-400 bg-yellow-100 px-3 py-1 text-xs font-black text-amber-950"
            >
              <Coin3DIcon className="h-6 w-6" />
              <span>{liveCoins}</span>
            </div>

            <div className="hidden sm:inline-flex items-center gap-1 rounded-full border-2 border-orange-300 bg-orange-100 px-3 py-1 text-xs font-black text-orange-950">
              <Flame className="h-3.5 w-3.5 text-orange-600" />
              <span>
                {liveTodayCoins}/{state.dailyCoinCap}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                logoutPlayer();
                window.location.reload();
              }}
              title="लॉगआउट"
              className="inline-flex items-center gap-1 rounded-full border-2 border-red-300 bg-red-100 px-3 py-1.5 text-xs font-black text-red-900 hover:bg-red-200 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">बाहर</span>
            </button>
          </div>
        </div>
      </header>
    </>
  );
}