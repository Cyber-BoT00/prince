"use client";

import React, { useState } from "react";
import { KeyRound, Lock, LogIn, User } from "lucide-react";
import { LocalPlayerState } from "@/lib/gameRules";
import { FIXED_LOGIN_ID, loginPlayer, verifyLoginCredentials } from "@/lib/auth";
import { HindiAksharMark } from "@/components/TopHud";

interface LoginGateProps {
  onSuccess: (state: LocalPlayerState) => void;
}

export function LoginGate({ onSuccess }: LoginGateProps) {
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!verifyLoginCredentials(FIXED_LOGIN_ID, password)) {
      setErrorMsg("पासवर्ड सही नहीं है। कृपया सही पासवर्ड डालें।");
      return;
    }
    setErrorMsg("");
    const loggedInState = loginPlayer();
    onSuccess(loggedInState);
  }

  return (
    <div className="eye-safe-bg flex min-h-screen items-center justify-center px-4 py-8 text-stone-900">
      <div className="eye-safe-card w-full max-w-md p-6 space-y-5">
        <div className="flex items-center justify-between">
          <span className="btn-3d-rich btn-indigo-3d inline-flex items-center gap-2 px-3 py-1.5 text-xs font-black">
            <HindiAksharMark className="h-6 w-6 text-sm" />
            <span>Redeem Code</span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-200 px-3 py-1 text-xs font-black text-amber-950">
            <Lock className="h-3.5 w-3.5" />
            <span>प्रोग्रेस लॉगिन</span>
          </span>
        </div>

        <div>
          <h1 className="text-2xl font-black text-stone-900">
            पासवर्ड डालकर लॉगिन करें
          </h1>
          <p className="mt-1 text-sm font-bold text-stone-600">
            आईडी पहले से सेट है। बस पासवर्ड डालें और अपनी प्रोग्रेस सेव रखें।
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-black text-stone-900">
              <User className="h-3.5 w-3.5 text-teal-700" />
              <span>लॉगिन आईडी (लॉक)</span>
            </label>
            <input
              type="text"
              value={FIXED_LOGIN_ID}
              readOnly
              disabled
              aria-readonly="true"
              className="w-full cursor-not-allowed rounded-xl border border-stone-300 bg-[#e2ddd2] px-4 py-2.5 text-sm font-black text-stone-900"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-black text-stone-900">
              <KeyRound className="h-3.5 w-3.5 text-teal-700" />
              <span>पासवर्ड</span>
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="पासवर्ड लिखें"
              required
              autoFocus
              className="w-full rounded-xl border border-stone-300 bg-[#ebe7dc] px-4 py-2.5 text-sm font-bold text-stone-900 focus:border-teal-700 focus:outline-none"
            />
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-rose-200 px-4 py-2.5 text-xs font-black text-rose-950">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            className="btn-3d-rich btn-indigo-3d flex w-full items-center justify-center gap-2 py-3 text-sm font-black"
          >
            <LogIn className="h-4 w-4 text-amber-300" />
            <span>लॉगिन करें</span>
          </button>
        </form>
      </div>
    </div>
  );
}