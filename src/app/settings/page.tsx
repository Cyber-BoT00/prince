"use client";

import { useEffect, useState } from "react";
import { Check, Lock, RotateCcw } from "lucide-react";
import { TopHud } from "@/components/TopHud";
import {
  LocalPlayerState,
  getDefaultState,
  loadPlayerState,
  savePlayerState,
} from "@/lib/gameRules";

export default function SettingsPage() {
  const [state, setState] = useState<LocalPlayerState | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setState(loadPlayerState());
  }, []);

  if (!state) return null;

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!state) return;
    savePlayerState(state);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  }

  function approveAllPending() {
    if (!state) return;
    const updated: LocalPlayerState = {
      ...state,
      redemptions: state.redemptions.map((r) => ({
        ...r,
        status: "approved",
      })),
    };
    setState(updated);
    savePlayerState(updated);
  }

  function resetAll() {
    const fresh = getDefaultState();
    setState(fresh);
    savePlayerState(fresh);
  }

  return (
    <div className="rich-bg min-h-screen text-slate-900">
      <TopHud state={state} />

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
        <div>
          <h1 className="text-2xl font-black text-indigo-950">सेटिंग</h1>
          <p className="text-sm font-bold text-slate-600">
            +5/-1 स्कोर, रोज़ के 60 सिक्के, 5 सेकंड रुकने का समय और रविवार रिडीम
            नियम लॉक हैं।
          </p>
        </div>

        <form
          onSubmit={handleSave}
          className="card-3d-rich space-y-4 bg-white/95 p-6"
        >
          <div>
            <label className="block text-xs font-black text-indigo-950">
              बच्चे का नाम
            </label>
            <input
              type="text"
              value={state.studentName}
              onChange={(e) =>
                setState({ ...state, studentName: e.target.value })
              }
              className="mt-1 w-full rounded-xl border border-indigo-200 bg-indigo-50/40 px-3.5 py-2 text-sm font-bold text-indigo-950"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-100 p-3.5 border border-emerald-200">
              <div className="flex items-center justify-between text-xs font-black text-emerald-950">
                <span>सही जवाब (लॉक)</span>
                <Lock className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1 text-lg font-black text-emerald-700">
                +5 सिक्के
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-rose-50 to-pink-100 p-3.5 border border-rose-200">
              <div className="flex items-center justify-between text-xs font-black text-rose-950">
                <span>गलत जवाब (लॉक)</span>
                <Lock className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1 text-lg font-black text-rose-700">
                -1 सिक्का
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-yellow-100 p-3.5 border border-amber-200">
              <div className="flex items-center justify-between text-xs font-black text-amber-950">
                <span>रोज़ के सिक्कों की सीमा (लॉक)</span>
                <Lock className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1 text-lg font-black text-amber-800">
                {state.dailyCoinCap} सिक्के / दिन
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-indigo-50 to-sky-100 p-3.5 border border-indigo-200">
              <div className="flex items-center justify-between text-xs font-black text-indigo-950">
                <span>गलत जवाब रुकने का समय (लॉक)</span>
                <Lock className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1 text-lg font-black text-indigo-800">
                {state.cooldownSeconds} सेकंड
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-purple-50 p-3.5 border border-purple-200 text-xs font-black text-purple-950">
            इनाम नियम (लॉक): सिर्फ़ हर रविवार (Sunday) को, हफ्ते में अधिकतम 1 बार।
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              className="btn-3d-rich btn-indigo-3d inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-black"
            >
              <Check className="h-4 w-4" />
              <span>नाम सेव करें</span>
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
              <span className="text-xs font-black text-emerald-700">
                सेव हो गया!
              </span>
            )}
          </div>
        </form>
      </main>
    </div>
  );
}