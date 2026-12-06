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
import { LocalPlayerState, getDefaultState, loadPlayerState } from "@/lib/gameRules";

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
      <LoginGate
        onSuccess={(loggedState) => {
          setState(loggedState);
          setLoggedIn(true);
        }}
      />
    );
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!state) return;
    const lockedNameState = { ...state, studentName: FIXED_LOGIN_ID };
    setState(lockedNameState);
    syncAccountProgress(lockedNameState);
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
    syncAccountProgress(updated);
  }

  function resetAll() {
    const fresh: LocalPlayerState = {
      ...getDefaultState(),
      studentName: FIXED_LOGIN_ID,
    };
    setState(fresh);
    syncAccountProgress(fresh);
  }

  return (
    <div className="eye-safe-bg min-h-screen text-stone-900">
      <TopHud state={state} />

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
        <div>
          <h1 className="text-2xl font-black text-stone-900">सेटिंग</h1>
          <p className="text-sm font-bold text-stone-600">
            +5/-1 स्कोर, रोज़ के 60 सिक्के, 5 सेकंड रुकने का समय और रविवार रिडीम
            नियम लॉक हैं। डेटा Supabase में सेव होता है।
          </p>
        </div>

        <form
          onSubmit={handleSave}
          className="eye-safe-card space-y-4 p-6"
        >
          <div>
            <label className="block text-xs font-black text-stone-900">
              लॉगिन आईडी (लॉक)
            </label>
            <input
              type="text"
              value={FIXED_LOGIN_ID}
              readOnly
              disabled
              className="mt-1 w-full cursor-not-allowed rounded-xl border border-stone-300 bg-[#dfd9cc] px-3.5 py-2 text-sm font-black text-stone-900"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-[#e2f2ea] p-3.5 border border-emerald-300/70">
              <div className="flex items-center justify-between text-xs font-black text-emerald-950">
                <span>सही जवाब (लॉक)</span>
                <Lock className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1 text-lg font-black text-emerald-800">
                +5 सिक्के
              </div>
            </div>

            <div className="rounded-2xl bg-[#f7e1e6] p-3.5 border border-rose-300/70">
              <div className="flex items-center justify-between text-xs font-black text-rose-950">
                <span>गलत जवाब (लॉक)</span>
                <Lock className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1 text-lg font-black text-rose-800">
                -1 सिक्का
              </div>
            </div>

            <div className="rounded-2xl bg-[#f3ead6] p-3.5 border border-amber-300/70">
              <div className="flex items-center justify-between text-xs font-black text-amber-950">
                <span>रोज़ के सिक्कों की सीमा (लॉक)</span>
                <Lock className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1 text-lg font-black text-amber-900">
                {state.dailyCoinCap} सिक्के / दिन
              </div>
            </div>

            <div className="rounded-2xl bg-[#e3ecea] p-3.5 border border-teal-300/70">
              <div className="flex items-center justify-between text-xs font-black text-teal-950">
                <span>गलत जवाब रुकने का समय (लॉक)</span>
                <Lock className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1 text-lg font-black text-teal-900">
                {state.cooldownSeconds} सेकंड
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#e3dfd3] p-3.5 border border-stone-300 text-xs font-black text-stone-900">
            इनाम नियम (लॉक): रविवार 7:00 AM से रात 10:00 PM तक, हफ्ते में 1 बार।
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              className="btn-3d-rich btn-indigo-3d inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-black"
            >
              <Check className="h-4 w-4" />
              <span>क्लाउड सिंक करें</span>
            </button>

            <button
              type="button"
              onClick={approveAllPending}
              className="btn-3d-rich btn-emerald-3d px-4 py-2.5 text-sm font-black"
            >
              इनाम मंजूर करें
            </button>

            <button
              type="button"
              onClick={resetAll}
              className="btn-3d-rich btn-coral-3d inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-black"
            >
              <RotateCcw className="h-4 w-4" />
              <span>डेटा रीसेट करें</span>
            </button>

            {savedNotice && (
              <span className="text-xs font-black text-emerald-800">
                Supabase में सेव हो गया!
              </span>
            )}
          </div>
        </form>
      </main>
    </div>
  );
}