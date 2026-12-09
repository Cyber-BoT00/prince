"use client";

import { useEffect, useState } from "react";
import { Check, Lock, RotateCcw } from "lucide-react";
import { TopHud } from "@/components/TopHud";
import { LoginGate } from "@/components/LoginGate";
import {
  FIXED_LOGIN_ID,
  isPlayerLoggedIn,
  syncAccountProgress,
} from "@/lib/auth";
import {
  LocalPlayerState,
  getDefaultState,
  loadPlayerState,
  savePlayerState,
} from "@/lib/gameRules";

export default function SettingsPage() {
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [state, setState] = useState<LocalPlayerState | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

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
      <div className="theme-home-3d min-h-screen">
        <LoginGate
          onSuccess={(loggedState) => {
            setState(loggedState);
            setLoggedIn(true);
          }}
        />
      </div>
    );
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!state) return;
    const lockedNameState = { ...state, studentName: FIXED_LOGIN_ID };
    setState(lockedNameState);
    savePlayerState(lockedNameState);
    void syncAccountProgress(lockedNameState);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  }

  function approveAllPending() {
    if (!state) return;
    const updated: LocalPlayerState = {
      ...state,
      studentName: FIXED_LOGIN_ID,
      redemptions: state.redemptions.map((r) => ({
        ...r,
        status: "approved",
      })),
    };
    setState(updated);
    savePlayerState(updated);
    void syncAccountProgress(updated);
  }

  function resetAll() {
    const fresh: LocalPlayerState = {
      ...getDefaultState(),
      studentName: FIXED_LOGIN_ID,
    };
    setState(fresh);
    savePlayerState(fresh);
    void syncAccountProgress(fresh);
  }

  return (
    <div className="theme-home-3d min-h-screen text-slate-950">
      <TopHud state={state} />

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
        <section className="box-3d-glass p-6">
          <h1 className="text-3d-title text-2xl sm:text-3xl font-black text-slate-950">
            सेटिंग
          </h1>
          <p className="mt-1 text-sm font-bold text-slate-800">
            +5/-1 स्कोर, रोज़ के 60 सिक्के, रुकने का समय और रविवार रिडीम नियम
            लॉक हैं। डेटा Supabase और लोकल स्टोरेज दोनों में सेव होता है।
          </p>
        </section>

        <form onSubmit={handleSave} className="box-3d-slab space-y-4 p-6">
          <div>
            <label className="block text-xs font-black text-slate-900">
              लॉगिन आईडी (लॉक)
            </label>
            <input
              type="text"
              value={FIXED_LOGIN_ID}
              readOnly
              disabled
              className="mt-1 w-full cursor-not-allowed rounded-xl border-2 border-slate-300 bg-slate-100 px-3.5 py-2 text-sm font-black text-slate-900"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border-2 border-green-500 bg-green-100 p-3.5">
              <div className="flex items-center justify-between text-xs font-black text-green-950">
                <span>सही जवाब (लॉक)</span>
                <Lock className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1 text-lg font-black text-green-800">
                +5 सिक्के
              </div>
            </div>

            <div className="rounded-2xl border-2 border-red-400 bg-red-100 p-3.5">
              <div className="flex items-center justify-between text-xs font-black text-red-950">
                <span>गलत जवाब (लॉक)</span>
                <Lock className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1 text-lg font-black text-red-800">
                -1 सिक्का
              </div>
            </div>

            <div className="rounded-2xl border-2 border-amber-500 bg-amber-100 p-3.5">
              <div className="flex items-center justify-between text-xs font-black text-amber-950">
                <span>रोज़ के सिक्कों की सीमा (लॉक)</span>
                <Lock className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1 text-lg font-black text-amber-900">
                {state.dailyCoinCap} सिक्के / दिन
              </div>
            </div>

            <div className="rounded-2xl border-2 border-blue-400 bg-blue-100 p-3.5">
              <div className="flex items-center justify-between text-xs font-black text-blue-950">
                <span>गलत जवाब रुकने का समय (लॉक)</span>
                <Lock className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1 text-lg font-black text-blue-900">
                {state.cooldownSeconds} सेकंड
              </div>
            </div>
          </div>

          <div className="rounded-2xl border-2 border-orange-400 bg-orange-100 p-3.5 text-xs font-black text-orange-950">
            इनाम नियम (लॉक): रविवार 7:00 AM से रात 10:00 PM तक, हफ्ते में 1 बार।
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              className="btn-3d-glossy btn-3d-amber inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-black"
            >
              <Check className="h-4 w-4" />
              <span>क्लाउड सिंक करें</span>
            </button>

            <button
              type="button"
              onClick={approveAllPending}
              className="btn-3d-glossy btn-3d-emerald px-4 py-2.5 text-sm font-black"
            >
              इनाम मंजूर करें
            </button>

            <button
              type="button"
              onClick={resetAll}
              className="btn-3d-glossy btn-3d-rose inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-black"
            >
              <RotateCcw className="h-4 w-4" />
              <span>डेटा रीसेट करें</span>
            </button>

            {savedNotice && (
              <span className="text-xs font-black text-green-800">
                Supabase में सेव हो गया!
              </span>
            )}
          </div>
        </form>
      </main>
    </div>
  );
}