"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock, Gift, PartyPopper } from "lucide-react";
import { isSundayRedeemWindowOpen } from "@/lib/gameRules";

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
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const safeNow = now ?? new Date(2026, 11, 7);
  const currentDay = safeNow.getDay();
  const currentDayInfo =
    DAYS_SUN_TO_SAT.find((d) => d.dayIndex === currentDay) ||
    DAYS_SUN_TO_SAT[0];
  const redeemOpenNow = isSundayRedeemWindowOpen(safeNow);

  const formattedDate = safeNow.toLocaleDateString("hi-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const formattedTime = safeNow.toLocaleTimeString("hi-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return (
    <div className="space-y-4">
      <div className="eye-safe-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex flex-wrap items-center gap-2 text-xs sm:text-sm font-black text-stone-900">
            <CalendarDays className="h-4 w-4 text-teal-700" />
            <span>
              {currentDayInfo.full} • {formattedDate}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-stone-900/10 px-2.5 py-0.5 text-[11px] font-extrabold text-stone-900">
              <Clock className="h-3 w-3" />
              <span>{formattedTime}</span>
            </span>
          </div>

          <span className="text-xs font-black text-amber-800">
            इनाम: रविवार सुबह 7 AM से रात 10 PM
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5 text-center">
          {DAYS_SUN_TO_SAT.map((d) => {
            const isToday = d.dayIndex === currentDay;
            const isSun = d.dayIndex === 0;

            return (
              <div
                key={d.dayIndex}
                className={`rounded-2xl py-2 px-1 text-xs font-black transition ${
                  isToday
                    ? "btn-emerald-3d"
                    : isSun
                    ? "bg-amber-200/80 text-amber-950 border border-amber-400"
                    : "bg-[#dfd9cc] text-stone-700"
                }`}
              >
                <div className="text-[11px] sm:text-xs">{d.short}</div>
                <div className="mt-0.5 text-[10px] font-extrabold opacity-90">
                  {isToday ? "आज" : isSun ? "7AM–10PM" : "•"}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {redeemOpenNow && (
        <div className="sunday-excited-card flex flex-col sm:flex-row items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-amber-400 p-3 text-stone-950">
              <PartyPopper className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-amber-900">
                रविवार धमाका • इनाम अनलॉक (सुबह 7 AM – रात 10 PM)!
              </div>
              <h3 className="text-lg sm:text-xl font-black text-emerald-950">
                अभी इनाम रिडीम करने का समय खुला है! अपना गिफ्ट कार्ड लो!
              </h3>
            </div>
          </div>

          <Link
            href="/rewards"
            className="btn-3d-rich btn-gold-3d inline-flex items-center gap-2 px-5 py-3 text-sm font-black shrink-0"
          >
            <Gift className="h-4 w-4" />
            <span>अभी इनाम लो!</span>
          </Link>
        </div>
      )}
    </div>
  );
}