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
    <header className="sticky top-0 z-30 border-b border-stone-300/80 bg-[#e6ece6]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="btn-3d-rich btn-indigo-3d inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-black">
              <Gamepad2 className="h-4 w-4 text-amber-300" />
              <span>कक्षा 6 जोन</span>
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
          className="flex items-center justify-between gap-1.5 rounded-2xl border border-stone-300/80 bg-[#dcd8cc] p-1.5"
        >
          {navItems.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs sm:text-sm font-black transition ${
                  active
                    ? "bg-[#0f766e] text-stone-50"
                    : "text-stone-800 hover:bg-[#e9e5da]"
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
            <div className="btn-3d-rich btn-gold-3d flex items-center gap-1.5 px-3.5 py-1.5">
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
  );
}