"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import { TopHud } from "@/components/TopHud";
import {
  LocalPlayerState,
  SUBJECTS,
  getSubjectDailyAnswered,
  getTierCompletionPct,
  isTierUnlocked,
  loadPlayerState,
} from "@/lib/gameRules";

export default function SubjectsPage() {
  const [state, setState] = useState<LocalPlayerState | null>(null);

  useEffect(() => {
    setState(loadPlayerState());
  }, []);

  if (!state) return null;

  return (
    <div className="eye-safe-bg min-h-screen text-slate-900">
      <TopHud state={state} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <div>
          <h1 className="text-2xl font-black text-indigo-950">सभी 6 विषय</h1>
          <p className="text-sm font-bold text-slate-600">
            हर विषय में 4 लेवल हैं। रोज़ हर विषय के 5 सवाल खेल सकते हैं।
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SUBJECTS.map((sub) => {
            const todayCount = getSubjectDailyAnswered(state, sub.slug);
            return (
              <div
                key={sub.slug}
                className="eye-safe-card flex flex-col justify-between p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-xl bg-gradient-to-r ${sub.accent} px-3 py-1 text-xs font-black text-white`}
                    >
                      {sub.badgeText}
                    </span>
                    <span className="rounded-xl bg-sky-200/80 px-2.5 py-1 text-xs font-black text-sky-950">
                      आज: {todayCount}/{state.dailyQuestionsPerSubject}
                    </span>
                  </div>

                  <h2 className="mt-3.5 text-xl font-black text-indigo-950">
                    {sub.title}
                  </h2>
                  <p className="mt-1 text-xs font-bold text-slate-600">
                    {sub.bookName}
                  </p>

                  <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs font-black">
                    {([1, 2, 3, 4] as const).map((t) => {
                      const open = isTierUnlocked(state, sub.slug, t);
                      const pct = getTierCompletionPct(state, sub.slug, t);
                      return (
                        <div
                          key={t}
                          className={`rounded-xl p-2 ${
                            open
                              ? "bg-[#dce7f5] text-indigo-950"
                              : "bg-[#e2e8f0] text-slate-400"
                          }`}
                        >
                          <div>लेवल {t}</div>
                          <div>{open ? `${pct}%` : "बंद"}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <Link
                  href={`/subjects/${sub.slug}`}
                  className="btn-3d-rich btn-indigo-3d mt-5 inline-flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-black"
                >
                  <Play className="h-4 w-4 text-amber-300" />
                  <span>सवाल खेलें</span>
                </Link>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}