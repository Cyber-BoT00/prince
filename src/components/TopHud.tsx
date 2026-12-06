"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Coins,
  Flame,
  Gamepad2,
  Gift,
  Home,
  Layers,
  LogOut,
  Settings,
} from "lucide-react";
import { LocalPlayerState } from "@/lib/gameRules";
import { logoutPlayer } from "@/lib/auth";

export function TopHud({ state }: { state: LocalPlayerState }) {
  const pathname = usePathname();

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
    <header className="sticky top-0 z-30 border-b border-indigo-200/80 bg-[#e5edf6]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="btn-3d-rich btn-indigo-3d inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-black">
            <Gamepad2 className="h-4 w-4 text-amber-300" />
            <span>कक्षा 6 जोन</span>
          </span>
          <span className="text-base font-black text-indigo-950">
            पढ़ो और जीतो
          </span>
        </div>

        <nav className="flex items-center gap-2">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`btn-3d-rich flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-black ${
                  active
                    ? "btn-indigo-3d"
                    : "bg-[#dce5f0] text-indigo-950 shadow-[0_4px_0_#cbd5e1] hover:bg-[#d0dce9]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 text-xs sm:text-sm font-black">
          <div className="btn-3d-rich btn-gold-3d flex items-center gap-1.5 px-3.5 py-1.5">
            <Coins className="h-4 w-4 text-amber-950" />
            <span>{state.totalCoins} सिक्के</span>
          </div>
          <div className="btn-3d-rich btn-emerald-3d flex items-center gap-1.5 px-3.5 py-1.5">
            <Flame className="h-4 w-4 text-emerald-100" />
            <span>
              आज: {state.coinsEarnedToday}/{state.dailyCoinCap}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-3d-rich btn-coral-3d inline-flex items-center gap-1 px-3 py-1.5 text-xs font-black"
            title="लॉगआउट"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>बाहर</span>
          </button>
        </div>
      </div>
    </header>
  );
}