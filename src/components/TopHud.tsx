"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Coins,
  Flame,
  Gift,
  Home,
  Layers,
  LogOut,
  Settings,
} from "lucide-react";
import { LocalPlayerState } from "@/lib/gameRules";
import { logoutPlayer } from "@/lib/auth";

export interface CoinDeltaEvent {
  id: number;
  delta: number;
  note: string;
}

export function HindiAksharMark({
  className = "h-7 w-7",
}: {
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-amber-300 font-black text-stone-950 ${className}`}
    >
      अ
    </span>
  );
}

export function TopHud({
  state,
  coinEvent,
}: {
  state: LocalPlayerState;
  coinEvent?: CoinDeltaEvent | null;
}) {
  const pathname = usePathname();
  const [pulseHud, setPulseHud] = useState(false);

  useEffect(() => {
    if (!coinEvent || coinEvent.delta === 0) return;
    setPulseHud(true);
    const t = setTimeout(() => setPulseHud(false), 500);
    return () => clearTimeout(t);
  }, [coinEvent]);

  const navItems = [
    { href: "/", label: "होम", icon: Home },
    { href: "/subjects", label: "विषय", icon: Layers },
    { href: "/rewards", label: "इनाम", icon: Gift },
    { href: "/settings", label: "सेटिंग", icon: Settings },
  ];

  function handleLogout() {
    logoutPlayer();
    window.location.assign("/");
  }

  return (
    <>
      {coinEvent && (
        <div
          key={coinEvent.id}
          className={`coin-delta-fly rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-black shadow ${
            coinEvent.delta > 0
              ? "bg-emerald-700 text-stone-50"
              : coinEvent.delta < 0
              ? "bg-rose-700 text-stone-50"
              : "bg-stone-800 text-stone-100"
          }`}
        >
          {coinEvent.delta > 0
            ? `+${coinEvent.delta} सिक्के`
            : coinEvent.delta < 0
            ? `${coinEvent.delta} सिक्का`
            : "0 सिक्के (रीप्ले)"}
        </div>
      )}

      <header className="sticky top-0 z-30 border-b border-stone-300 bg-[#e8ece8]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <span className="btn-3d-rich btn-indigo-3d inline-flex items-center gap-2 px-3 py-1.5 text-xs font-black">
                <HindiAksharMark className="h-6 w-6 text-sm" />
                <span>Redeem Code</span>
              </span>
              <span className="text-base font-black text-stone-900">
                पढ़ो और जीतो
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="btn-3d-rich btn-coral-3d inline-flex items-center gap-1 px-3 py-1.5 text-xs font-black lg:hidden"
              title="लॉगआउट"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>बाहर</span>
            </button>
          </div>

          <nav
            aria-label="मुख्य नेविगेशन"
            className="flex items-center justify-between gap-1 rounded-xl border border-stone-300 bg-[#e2ddd2] p-1"
          >
            {navItems.map(({ href, label, icon: Icon }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-black transition ${
                    active
                      ? "bg-[#0f766e] text-stone-50"
                      : "text-stone-800 hover:bg-[#efece4]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-black lg:justify-end">
            <div className="flex items-center gap-2">
              <div
                id="coins-hud-target"
                className={`btn-3d-rich btn-gold-3d flex items-center gap-1.5 px-3.5 py-1.5 ${
                  pulseHud ? "hud-coins-pop" : ""
                }`}
              >
                <Coins className="h-4 w-4 text-stone-900" />
                <span>{state.totalCoins} सिक्के</span>
              </div>
              <div className="btn-3d-rich btn-emerald-3d flex items-center gap-1.5 px-3.5 py-1.5">
                <Flame className="h-4 w-4 text-emerald-100" />
                <span>
                  आज: {state.coinsEarnedToday}/{state.dailyCoinCap}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="btn-3d-rich btn-coral-3d hidden items-center gap-1 px-3 py-1.5 text-xs font-black lg:inline-flex"
              title="लॉगआउट"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>बाहर</span>
            </button>
          </div>
        </div>
      </header>
    </>
  );
}