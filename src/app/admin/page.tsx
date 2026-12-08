"use client";

import React, { useEffect, useState } from "react";
import { notFound } from "next/navigation";
import {
  Clock,
  Coins,
  Gift,
  History,
  KeyRound,
  Lock,
  Megaphone,
  MinusCircle,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { TopHud } from "@/components/TopHud";
import { ADMIN_GATE_TOKEN_KEY, ADMIN_PWD_UNLOCKED_KEY } from "@/app/vikrant/page";
import { loginPlayerAsync, syncAccountProgress } from "@/lib/auth";
import {
  AdminBroadcastItem,
  CodeVisibilityMode,
  LocalPlayerState,
  RedemptionItem,
  getTodayKey,
  getUpcomingSundayEndMs,
  loadPlayerState,
} from "@/lib/gameRules";

const ADMIN_PASSWORD = "841694";
const ADMIN_HISTORY_KEY = "class6_quest_admin_history_v1";

interface AdminHistoryItem {
  id: string;
  summary: string;
  coinDelta: number;
  dateTime: string;
  dateKey: string;
}

export default function AdminPanelPage() {
  const [hasGate, setHasGate] = useState<boolean | null>(null);
  const [pwdVerified, setPwdVerified] = useState<boolean>(false);
  const [pwdInput, setPwdInput] = useState<string>("");
  const [pwdError, setPwdError] = useState<string>("");

  const [state, setState] = useState<LocalPlayerState | null>(null);
  const [coinDeltaInput, setCoinDeltaInput] = useState<number>(10);
  const [coinReason, setCoinReason] = useState<string>("मैनुअल एडजस्टमेंट");
  const [giftCodeMap, setGiftCodeMap] = useState<Record<string, string>>({});
  const [visibilityModeMap, setVisibilityModeMap] = useState<
    Record<string, CodeVisibilityMode>
  >({});
  const [delayDaysMap, setDelayDaysMap] = useState<Record<string, number>>({});
  const [broadcastText, setBroadcastText] = useState<string>("");
  const [historyList, setHistoryList] = useState<AdminHistoryItem[]>([]);
  const [statusBanner, setStatusBanner] = useState<string>("");

  useEffect(() => {
    let active = true;

    async function loadAdmin() {
      if (typeof window === "undefined") return;
      const gateToken = window.sessionStorage.getItem(ADMIN_GATE_TOKEN_KEY);
      if (!active) return;
      if (!gateToken) {
        setHasGate(false);
        return;
      }

      setHasGate(true);
      const alreadyVerified =
        window.sessionStorage.getItem(ADMIN_PWD_UNLOCKED_KEY) === "true";
      setPwdVerified(alreadyVerified);

      const localLoaded = loadPlayerState();
      setState(localLoaded);

      try {
        const hRaw = window.localStorage.getItem(ADMIN_HISTORY_KEY);
        if (hRaw) setHistoryList(JSON.parse(hRaw));
      } catch {
        // Ignore parse errors
      }

      const synced = await loginPlayerAsync();
      if (active) {
        setState(synced);
      }
    }

    void loadAdmin();
    return () => {
      active = false;
    };
  }, []);

  if (hasGate === false) {
    notFound();
  }

  if (hasGate === null || !state) {
    return null;
  }

  function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pwdInput.trim() !== ADMIN_PASSWORD) {
      setPwdError("गलत पासवर्ड। कृपया सही एडमिन पासवर्ड डालें।");
      return;
    }
    setPwdError("");
    setPwdInput("");
    setPwdVerified(true);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(ADMIN_PWD_UNLOCKED_KEY, "true");
    }
  }

  if (!pwdVerified) {
    return (
      <div className="eye-safe-bg flex min-h-screen items-center justify-center px-4 py-8 text-stone-900">
        <div className="eye-safe-card w-full max-w-md space-y-5 p-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-teal-200 px-3 py-1 text-xs font-black text-teal-950">
              <ShieldCheck className="h-4 w-4" />
              <span>सुरक्षित एडमिन गेट</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-200 px-3 py-1 text-xs font-black text-amber-950">
              <Lock className="h-3.5 w-3.5" />
              <span>पासवर्ड आवश्यक</span>
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-black text-stone-900">
              एडमिन पासवर्ड दर्ज करें
            </h1>
            <p className="mt-1 text-sm font-bold text-stone-600">
              एडमिन पैनल खोलने के लिए पासवर्ड डालें।
            </p>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-black text-stone-900">
                <KeyRound className="h-3.5 w-3.5 text-teal-700" />
                <span>पासवर्ड</span>
              </label>
              <input
                type="password"
                inputMode="numeric"
                value={pwdInput}
                onChange={(e) => setPwdInput(e.target.value)}
                placeholder="••••••"
                required
                autoFocus
                className="w-full rounded-xl border border-stone-300 bg-[#ebe7dc] px-4 py-2.5 text-sm font-black tracking-widest text-stone-900 focus:border-teal-700 focus:outline-none"
              />
            </div>

            {pwdError && (
              <div className="rounded-xl bg-rose-200 px-4 py-2.5 text-xs font-black text-rose-950">
                {pwdError}
              </div>
            )}

            <button
              type="submit"
              className="btn-3d-rich btn-indigo-3d flex w-full items-center justify-center gap-2 py-3 text-sm font-black"
            >
              <Lock className="h-4 w-4 text-amber-300" />
              <span>पैनल खोलें</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  const todayKey = getTodayKey();
  const todayLogs = historyList.filter((item) => item.dateKey === todayKey);
  const upcomingOrScheduledLogs = historyList.filter(
    (item) => item.dateKey > todayKey
  );
  const redemptions = state.redemptions || [];
  const broadcasts = state.broadcastHistory || [];

  function persistAll(
    nextState: LocalPlayerState,
    nextHistory: AdminHistoryItem[],
    bannerText: string
  ) {
    setState(nextState);
    setHistoryList(nextHistory);
    setStatusBanner(bannerText);
    syncAccountProgress(nextState);

    if (typeof window !== "undefined") {
      window.localStorage.setItem(ADMIN_HISTORY_KEY, JSON.stringify(nextHistory));
    }
  }

  function appendHistory(summary: string, coinDelta: number): AdminHistoryItem[] {
    const entry: AdminHistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      summary,
      coinDelta,
      dateTime: new Date().toLocaleString("hi-IN"),
      dateKey: getTodayKey(),
    };
    return [entry, ...historyList];
  }

  function handleCoinChange(mode: "add" | "deduct") {
    if (!state) return;
    const amt = Math.max(1, Number(coinDeltaInput) || 0);
    const actualDelta =
      mode === "add" ? amt : -Math.min(state.totalCoins, amt);
    const nextCoins = Math.max(0, state.totalCoins + actualDelta);
    const updated: LocalPlayerState = {
      ...state,
      totalCoins: nextCoins,
    };
    const nextHist = appendHistory(
      `${coinReason || "सिक्का अपडेट"} (${mode === "add" ? "+" : "-"}${amt})`,
      actualDelta
    );
    persistAll(
      updated,
      nextHist,
      `सिक्के अपडेट हो गए: अब कुल ${nextCoins} सिक्के हैं।`
    );
  }

  function getModeLabel(mode: CodeVisibilityMode): string {
    if (mode === "now") return "अभी से (Current Time)";
    if (mode === "today_to_sunday") return "आज से रविवार तक (बाद में बंद)";
    return "केवल रविवार को";
  }

  function handleSaveGiftCode(item: RedemptionItem) {
    if (!state) return;
    const code = (giftCodeMap[item.id] ?? item.giftCode ?? "").trim();
    const mode: CodeVisibilityMode =
      visibilityModeMap[item.id] ?? item.codeVisibilityMode ?? "now";

    const nowDate = new Date();
    const nowMs = nowDate.getTime();
    const revealFromMs = nowMs;
    const revealUntilMs =
      mode === "today_to_sunday" ? getUpcomingSundayEndMs(nowDate) : undefined;

    const updatedRedemptions: RedemptionItem[] = redemptions.map((r) =>
      r.id === item.id
        ? {
            ...r,
            status: "approved",
            giftCode: code || "GIFT-SENT",
            codeVisibilityMode: mode,
            codeRevealFromMs: revealFromMs,
            codeRevealUntilMs: revealUntilMs,
          }
        : r
    );

    const updated: LocalPlayerState = {
      ...state,
      redemptions: updatedRedemptions,
    };

    const nextHist = appendHistory(
      `गिफ्ट कोड सेव (${item.tierLabel}) • मोड: ${getModeLabel(mode)} • कोड: ${
        code || "भेजा गया"
      }`,
      0
    );

    persistAll(
      updated,
      nextHist,
      `${item.tierLabel} का कोड (${getModeLabel(mode)}) सेव कर दिया गया।`
    );
  }

  function handleDelayRefund(item: RedemptionItem) {
    if (!state) return;
    const days = Math.max(1, Number(delayDaysMap[item.id]) || 2);
    const delayNotice = `रिडीम कोड मिलने में ${days} दिन की देरी होगी; आपके ${item.coinsSpent} सिक्के वापस जोड़ दिए गए हैं।`;
    const refundedCoins = state.totalCoins + item.coinsSpent;

    const updatedRedemptions: RedemptionItem[] = redemptions.map((r) =>
      r.id === item.id
        ? {
            ...r,
            status: "delayed_refunded",
            delayDays: days,
            delayNotice,
          }
        : r
    );

    const nowMs = Date.now();
    const newBroadcast: AdminBroadcastItem = {
      id: `${nowMs}`,
      message: delayNotice,
      createdAt: new Date(nowMs).toLocaleString("hi-IN"),
      expiresAt: nowMs + 24 * 60 * 60 * 1000,
    };

    const updated: LocalPlayerState = {
      ...state,
      totalCoins: refundedCoins,
      redemptions: updatedRedemptions,
      broadcastHistory: [newBroadcast, ...(state.broadcastHistory || [])],
    };

    const nextHist = appendHistory(
      `देरी (${days} दिन) पर ${item.coinsSpent} सिक्के वापस जोड़े गए (${item.tierLabel})`,
      item.coinsSpent
    );

    persistAll(
      updated,
      nextHist,
      `${item.coinsSpent} सिक्के वापस जुड़ गए और ${days} दिन देरी का संदेश 24 घंटे के लिए लगा दिया गया।`
    );
  }

  function handlePostBroadcast(e: React.FormEvent) {
    e.preventDefault();
    if (!state || !broadcastText.trim()) return;
    const nowMs = Date.now();
    const record: AdminBroadcastItem = {
      id: `${nowMs}`,
      message: broadcastText.trim(),
      createdAt: new Date(nowMs).toLocaleString("hi-IN"),
      expiresAt: nowMs + 24 * 60 * 60 * 1000,
    };
    const nextHist = appendHistory(
      `होमस्क्रीन संदेश (24 घंटे): "${record.message}"`,
      0
    );
    const updated: LocalPlayerState = {
      ...state,
      broadcastHistory: [record, ...(state.broadcastHistory || [])],
    };
    setBroadcastText("");
    persistAll(
      updated,
      nextHist,
      "संदेश होमस्क्रीन के ऊपर 24 घंटे के लिए लगा दिया गया है और एडमिन लॉग में स्थायी रूप से सेव है।"
    );
  }

  return (
    <div className="eye-safe-bg min-h-screen text-stone-900">
      <TopHud state={state} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <div className="eye-safe-card flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-teal-200 px-3 py-1 text-xs font-black text-teal-950">
              <ShieldCheck className="h-4 w-4" />
              <span>एडमिन पैनल</span>
            </div>
            <h1 className="mt-2 text-2xl font-black text-stone-900">
              यूज़र स्टेटस: {state.studentName}
            </h1>
            <p className="text-xs sm:text-sm font-bold text-stone-600">
              स्टेट स्थिति: <strong>Genuine</strong> • कुल सिक्के:{" "}
              <strong>{state.totalCoins}</strong> • आज के सिक्के:{" "}
              <strong>
                {state.coinsEarnedToday}/{state.dailyCoinCap}
              </strong>
            </p>
          </div>

          <button
            type="button"
            onClick={async () => {
              const synced = await loginPlayerAsync();
              setState(synced);
              setStatusBanner("लेटेस्ट डेटा रीफ्रेश और सिंक हो गया।");
            }}
            className="btn-3d-rich btn-indigo-3d inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-black"
          >
            <RefreshCw className="h-4 w-4" />
            <span>डेटा रीफ्रेश करें</span>
          </button>
        </div>

        {statusBanner && (
          <div className="rounded-2xl border border-teal-400 bg-teal-100/90 px-4 py-3 text-xs sm:text-sm font-black text-teal-950">
            {statusBanner}
          </div>
        )}

        <section className="eye-safe-card space-y-4 p-5">
          <div className="flex items-center gap-2 text-lg font-black text-stone-900">
            <Coins className="h-5 w-5 text-amber-700" />
            <h2>सिक्के जोड़ें या घटाएँ (Coins Control)</h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="number"
              min={1}
              value={coinDeltaInput}
              onChange={(e) => setCoinDeltaInput(Number(e.target.value))}
              className="rounded-xl border border-stone-300 bg-[#ebe7dc] px-3.5 py-2 text-sm font-black text-stone-900"
              placeholder="सिक्कों की संख्या"
            />
            <input
              type="text"
              value={coinReason}
              onChange={(e) => setCoinReason(e.target.value)}
              className="rounded-xl border border-stone-300 bg-[#ebe7dc] px-3.5 py-2 text-sm font-bold text-stone-900"
              placeholder="कारण लिखें"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleCoinChange("add")}
                className="btn-3d-rich btn-emerald-3d inline-flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-black"
              >
                <PlusCircle className="h-4 w-4" />
                <span>सिक्के जोड़ें</span>
              </button>
              <button
                type="button"
                onClick={() => handleCoinChange("deduct")}
                className="btn-3d-rich btn-coral-3d inline-flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-black"
              >
                <MinusCircle className="h-4 w-4" />
                <span>सिक्के घटाएँ</span>
              </button>
            </div>
          </div>
        </section>

        <section className="eye-safe-card space-y-4 p-5">
          <div className="flex items-center gap-2 text-lg font-black text-stone-900">
            <Gift className="h-5 w-5 text-amber-700" />
            <h2>रिडीम अनुरोध व कोड दिखने का समय चुनें</h2>
          </div>

          {redemptions.length === 0 ? (
            <p className="text-sm font-bold text-stone-600">
              अभी कोई रिडीम अनुरोध दर्ज नहीं है।
            </p>
          ) : (
            <div className="space-y-3">
              {redemptions.map((item) => {
                const selectedMode: CodeVisibilityMode =
                  visibilityModeMap[item.id] ??
                  item.codeVisibilityMode ??
                  "now";

                return (
                  <div
                    key={item.id}
                    className="space-y-3 rounded-2xl border border-stone-300 bg-[#e6e2d6] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-black">
                      <span>
                        {item.tierLabel} ({item.coinsSpent} सिक्के) — {item.date}
                      </span>
                      <span className="rounded-lg bg-amber-200 px-3 py-1 text-xs font-black text-amber-950">
                        स्थिति: {item.status}
                      </span>
                    </div>

                    {item.delayNotice && (
                      <p className="text-xs font-extrabold text-rose-800">
                        {item.delayNotice}
                      </p>
                    )}

                    <div className="grid gap-2.5 lg:grid-cols-3">
                      <input
                        type="text"
                        value={giftCodeMap[item.id] ?? item.giftCode ?? ""}
                        onChange={(e) =>
                          setGiftCodeMap((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        placeholder="गिफ्ट कोड दर्ज करें"
                        className="rounded-xl border border-stone-300 bg-[#f4f2ec] px-3 py-2 text-xs sm:text-sm font-bold"
                      />

                      <select
                        value={selectedMode}
                        onChange={(e) =>
                          setVisibilityModeMap((prev) => ({
                            ...prev,
                            [item.id]: e.target.value as CodeVisibilityMode,
                          }))
                        }
                        className="rounded-xl border border-stone-300 bg-[#f4f2ec] px-3 py-2 text-xs sm:text-sm font-black text-stone-900"
                      >
                        <option value="now">
                          अभी से दिखाएँ (Current Time से)
                        </option>
                        <option value="sunday">
                          केवल रविवार को दिखाएँ
                        </option>
                        <option value="today_to_sunday">
                          आज से रविवार तक दिखाएँ (बाद में बंद)
                        </option>
                      </select>

                      <button
                        type="button"
                        onClick={() => handleSaveGiftCode(item)}
                        className="btn-3d-rich btn-emerald-3d px-3.5 py-2 text-xs sm:text-sm font-black"
                      >
                        कोड व समय सेव करें
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="number"
                        min={1}
                        value={delayDaysMap[item.id] ?? item.delayDays ?? 2}
                        onChange={(e) =>
                          setDelayDaysMap((prev) => ({
                            ...prev,
                            [item.id]: Number(e.target.value),
                          }))
                        }
                        className="w-20 rounded-xl border border-stone-300 bg-[#f4f2ec] px-2.5 py-2 text-xs sm:text-sm font-black"
                        title="देरी के दिन"
                      />
                      <button
                        type="button"
                        onClick={() => handleDelayRefund(item)}
                        className="btn-3d-rich btn-gold-3d px-3.5 py-2 text-xs font-black"
                      >
                        देरी संदेश + सिक्के वापस जोड़ें
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="eye-safe-card space-y-4 p-5">
          <div className="flex items-center gap-2 text-lg font-black text-stone-900">
            <Megaphone className="h-5 w-5 text-teal-700" />
            <h2>होमस्क्रीन संदेश (24 घंटे तक ऊपर दिखेगा, यहाँ स्थायी सेव)</h2>
          </div>

          <form
            onSubmit={handlePostBroadcast}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={broadcastText}
              onChange={(e) => setBroadcastText(e.target.value)}
              placeholder="होमस्क्रीन पर दिखाने वाला संदेश लिखें..."
              className="flex-1 rounded-xl border border-stone-300 bg-[#ebe7dc] px-4 py-2.5 text-sm font-bold text-stone-900"
            />
            <button
              type="submit"
              className="btn-3d-rich btn-indigo-3d px-5 py-2.5 text-sm font-black"
            >
              24 घंटे के लिए लगाएँ
            </button>
          </form>

          <div className="space-y-2">
            {broadcasts.map((b) => {
              const expired = Date.now() > b.expiresAt;
              return (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#e6e2d6] px-3.5 py-2.5 text-xs font-bold"
                >
                  <span className="font-black text-stone-900">{b.message}</span>
                  <span className="text-stone-600">
                    {b.createdAt} •{" "}
                    {expired
                      ? "24 घंटे पूरे (एडमिन लॉग में सुरक्षित)"
                      : "होम पर सक्रिय"}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="eye-safe-card space-y-4 p-5">
          <div className="flex items-center gap-2 text-lg font-black text-stone-900">
            <History className="h-5 w-5 text-teal-700" />
            <h2>संपूर्ण प्रोग्रेस इतिहास (आज, आगे व ऑल-टाइम)</h2>
          </div>

          <div className="grid gap-3 text-xs font-black sm:grid-cols-3">
            <div className="rounded-xl bg-[#e6e2d6] p-3">
              आज के लॉग: {todayLogs.length}
            </div>
            <div className="rounded-xl bg-[#e6e2d6] p-3">
              आगे/शेड्यूल लॉग: {upcomingOrScheduledLogs.length}
            </div>
            <div className="rounded-xl bg-[#e6e2d6] p-3">
              कुल ऑल-टाइम लॉग: {historyList.length}
            </div>
          </div>

          {historyList.length === 0 ? (
            <p className="text-sm font-bold text-stone-600">
              अभी कोई इतिहास लॉग दर्ज नहीं हुआ है।
            </p>
          ) : (
            <div className="space-y-2">
              {historyList.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-300/70 bg-[#f4f2ec] px-4 py-2.5 text-xs sm:text-sm font-bold"
                >
                  <span className="font-black text-stone-900">
                    {entry.summary}{" "}
                    {entry.coinDelta !== 0 && (
                      <span
                        className={
                          entry.coinDelta > 0
                            ? "text-emerald-700"
                            : "text-rose-700"
                        }
                      >
                        (
                        {entry.coinDelta > 0
                          ? `+${entry.coinDelta}`
                          : entry.coinDelta}
                        )
                      </span>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-stone-600">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{entry.dateTime}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}