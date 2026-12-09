"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock, Gift } from "lucide-react";
import { HindiAksharMark } from "@/components/TopHud";
import { isRedemptionDayAllowed, isSundayToday } from "@/lib/gameRules";

const DAYS_SUN_TO_SAT = [
  { dayIndex: 0, short: "रवि", full: "रविवार" },
  { dayIndex: 1, short: "सोम", full: "सोमवार" },
  { dayIndex: 2, short: "मंगल", full: "मंगलवार" },
  { dayIndex: 3, short: "बुध", full: "बुधवार" },
  { dayIndex: 4, short: "गुरु", full: "गुरुवार" },
  { dayIndex: 5, short: "शुक्र", full: "शुक्रवार" },
  { dayIndex: 6, short: "शनि", full: "शनिवार" },
];

export function WeekDayStrip() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!now) {
    return (
      <section className="box-3d-slab p-5">
        <div className="h-24 animate-pulse rounded-2xl bg-amber-100" />
      </section>
    );
  }

  const todayIndex = now.getDay();
  const isSunday = isSundayToday(now);
  const redeemAllowed = isRedemptionDayAllowed(now);

  return (
    <section className="box-3d-slab p-5 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500 bg-amber-100 px-3 py-1 text-xs font-black text-amber-950">
              {isSunday ? (
                <HindiAksharMark className="h-4 w-4 text-[11px]" />
              ) : (
                <CalendarDays className="h-3.5 w-3.5 text-amber-800" />
              )}
              <span>
                {isSunday
                  ? "रविवार: रिडीम और गिफ्ट कार्ड दिन"
                  : "रविवार को रिडीम खुलता है"}
              </span>
            </span>

            <span className="inline-flex items-center gap-1 rounded-xl border border-blue-400 bg-blue-50 px-3 py-1 text-xs font-extrabold text-slate-900">
              <Clock className="h-3.5 w-3.5 text-blue-700" />
              <span>
                {redeemAllowed
                  ? "आज रविवार है: रिडीम अनुरोध खुला है"
                  : "रिडीम केवल रविवार को खुलता है"}
              </span>
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-black text-slate-950">
            साप्ताहिक रिडीम और कोड शेड्यूल
          </h2>
          <p className="text-xs sm:text-sm font-bold text-slate-700">
            सोमवार से शनिवार तक सिक्के कमाएँ और रविवार को Google Play Recharge
            गिफ्ट कार्ड रिडीम करें।
          </p>
        </div>

        <Link
          href="/rewards"
          className="btn-3d-glossy btn-3d-amber inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-black"
        >
          <Gift className="h-4 w-4 text-slate-950" />
          <span>इनाम पेज खोलें</span>
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
        {DAYS_SUN_TO_SAT.map((d) => {
          const isToday = d.dayIndex === todayIndex;
          const isSun = d.dayIndex === 0;
          return (
            <div
              key={d.dayIndex}
              className={`rounded-xl border-2 px-2 py-2.5 text-center transition ${
                isToday
                  ? "border-green-700 bg-green-600 text-white"
                  : isSun
                    ? "border-orange-500 bg-amber-100 text-amber-950"
                    : "border-blue-300 bg-white text-slate-900"
              }`}
            >
              <div className="text-xs font-black">{d.short}</div>
              <div className="mt-0.5 text-[10px] font-bold opacity-90">
                {isSun ? "रिडीम" : "अभ्यास"}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}