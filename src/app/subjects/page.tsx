"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Lock } from "lucide-react";
import { TopHud } from "@/components/TopHud";
import { LoginGate } from "@/components/LoginGate";
import { isPlayerLoggedIn, loginPlayerAsync } from "@/lib/auth";
import {
  LocalPlayerState,
  SUBJECTS,
  getSubjectDailyAnswered,
  getTierCompletionPct,
  isTierUnlocked,
  loadPlayerState,
} from "@/lib/gameRules";

export default function SubjectsHubPage() {
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [state, setState] = useState<LocalPlayerState | null>(null);

  useEffect(() => {
    let active = true;
    async function init() {
      const authed = isPlayerLoggedIn();
      if (!active) return;
      setLoggedIn(authed);
      if (authed) {
        setState(loadPlayerState());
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
      <div className="theme-subjects-3d min-h-screen">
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

  return (
    <div className="theme-subjects-3d min-h-screen text-white">
      <TopHud state={state} />

      <main className="mx-auto max-w-6xl space-y-7 px-4 py-7">
        <section className="box-3d-glass p-6 sm:p-7">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3.5 py-1 text-xs font-black text-amber-200">
            <BookOpen className="h-4 w-4" />
            <span>कक्षा 6 • 6 विषय • प्रत्येक में 4 लेवल</span>
          </div>
          <h1 className="text-3d-title mt-3 text-3xl sm:text-5xl font-black">
            विषय और लेवल चुनें
          </h1>
          <p className="text-3d-sub mt-2 text-sm font-bold text-white/90">
            हर विषय में रोज़ <strong>5 सवाल</strong> हल करें और 90% पूरा करके
            अगला लेवल खोलें।
          </p>
        </section>

        <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SUBJECTS.map((sub, idx) => {
            const todayQs = getSubjectDailyAnswered(state, sub.slug);
            const unlockedCount = ([1, 2, 3, 4] as const).filter((t) =>
              isTierUnlocked(state, sub.slug, t)
            ).length;
            const t1Pct = getTierCompletionPct(state, sub.slug, 1);
            const colorIdx = idx % 6;

            return (
              <Link
                key={sub.slug}
                href={`/subjects/${sub.slug}`}
                className={`paper-3d-sheet paper-sheet-${colorIdx} flex flex-col justify-between p-5`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-stone-900 px-3 py-1 text-xs font-black text-white">
                      {sub.badgeText}
                    </span>
                    <span className="rounded-lg bg-stone-900/10 px-3 py-1 text-xs font-black text-stone-950">
                      आज: {todayQs}/{state.dailyQuestionsPerSubject}
                    </span>
                  </div>

                  <h2
                    className={`text-3d-subject-${colorIdx} mt-4 text-2xl font-black`}
                  >
                    {sub.title}
                  </h2>
                  <p className="mt-1 text-xs font-extrabold text-stone-900">
                    {sub.bookName} • माध्यम: {sub.medium}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-stone-900/15 pt-3.5 text-xs font-black text-stone-950">
                  <span className="inline-flex items-center gap-1">
                    {unlockedCount < 4 && (
                      <Lock className="h-3.5 w-3.5 text-stone-900" />
                    )}
                    {unlockedCount}/4 लेवल • L1: {t1Pct}%
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span>खोलें</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </section>
      </main>
    </div>
  );
}