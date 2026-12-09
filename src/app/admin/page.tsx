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
  RotateCcw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  COINS_SYNCED_EVENT,
  CoinsSyncedDetail,
  TopHud,
  markLocalCoinWrite,
} from "@/components/TopHud";
import { ADMIN_GATE_TOKEN_KEY, ADMIN_PWD_UNLOCKED_KEY } from "@/app/vikrant/page";
import { loginPlayerAsync, syncAccountProgress } from "@/lib/auth";
import {
  AdminBroadcastItem,
  CodeVisibilityMode,
  LocalPlayerState,
  RedemptionItem,
  getDefaultState,
  getTodayKey,
  getUpcomingSundayEndMs,
  loadPlayerState,
  savePlayerState,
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
      setPwdVerified(
        window.sessionStorage.getItem(ADMIN_PWD_UNLOCKED_KEY) === "true"
      );

      setState(loadPlayerState());
      try {
        const hRaw = window.localStorage.getItem(ADMIN_HISTORY_KEY);
        if (hRaw) setHistoryList(JSON.parse(hRaw));
      } catch {
        // Ignore parse error
      }

      const synced = await loginPlayerAsync();
      if (active) {
        setState(synced);
        savePlayerState(synced);
      }
    }
    void loadAdmin();
    return () => {
      active = false;
    };
  }, []);

  // Keep ONLY coins synced every 5 seconds from Supabase
  useEffect(() => {
    const onCoinsSynced = (ev: Event) => {
      const detail = (ev as CustomEvent<CoinsSyncedDetail>).detail;
      if (!detail) return;
      setState((prev) =>
        prev
          ? {
              ...prev,
              totalCoins: detail.totalCoins,
              coinsEarnedToday: detail.coinsEarnedToday,
            }
          : prev
      );
    };
    window.addEventListener(COINS_SYNCED_EVENT, onCoinsSynced);
    return () => window.removeEventListener(COINS_SYNCED_EVENT, onCoinsSynced);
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
      <div className="theme-admin-3d flex min-h-screen items-center justify-center px-4 py-8 text-slate-950">
        <div className="box-3d-slab w-full max-w-md space-y-5 p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-teal-600 bg-teal-100 px-3 py-1 text-xs font-black text-teal-950">
              <ShieldCheck className="h-4 w-4" />
              <span>सुरक्षित एडमिन गेट</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl border-2 border-amber-500 bg-amber-100 px-3 py-1 text-xs font-black text-amber-950">
              <Lock className="h-3.5 w-3.5" />
              <span>पासवर्ड आवश्यक</span>
            </span>
          </div>

          <div>
            <h1 className="text-3d-title text-2xl font-black text-slate-950">
              एडमिन पासवर्ड दर्ज करें
            </h1>
            <p className="text-3d-sub mt-1 text-sm font-bold text-slate-700">
              एडमिन पैनल खोलने के लिए पासवर्ड डालें।
            </p>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-black text-slate-950">
                <KeyRound className="h-3.5 w-3.5 text-blue-700" />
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
                className="w-full rounded-2xl border-2 border-blue-500 bg-white px-4 py-2.5 text-sm font-black tracking-widest text-slate-950 focus:border-red-500 focus:outline-none"
              />
            </div>

            {pwdError && (
              <div className="rounded-2xl border-2 border-red-500 bg-red-100 px-4 py-2.5 text-xs font-black text-red-950">
                {pwdError}
              </div>
            )}

            <button
              type="submit"
              className="btn-3d-glossy btn-3d-emerald flex w-full items-center justify-center gap-2 py-3 text-sm"
            >
              <Lock className="h-4 w-4" />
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
  const dismissedIds = state.dismissedRedeemIds ?? [];

  async function persistAll(
    nextState: LocalPlayerState,
    nextHistory: AdminHistoryItem[],
    bannerText: string
  ) {
    markLocalCoinWrite(5000);
    setState(nextState);
    savePlayerState(nextState);
    setHistoryList(nextHistory);
    setStatusBanner(`${bannerText} (Supabase में सिंक हो रहा है...)`);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(ADMIN_HISTORY_KEY, JSON.stringify(nextHistory));
    }
    try {
      await syncAccountProgress(nextState);
      setStatusBanner(`${bannerText} (Supabase में सेव हो गया)`);
    } catch {
      setStatusBanner(
        `${bannerText} — लेकिन Supabase सिंक में त्रुटि आई (src/lib/auth.ts और RLS चेक करें)।`
      );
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

  function handleResetAllData() {
    if (!state) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        "क्या आप वाकई पूरा यूज़र डेटा (सिक्के, प्रश्न प्रोग्रेस और रिडीम कार्ड) रीसेट करना चाहते हैं?"
      )
    ) {
      return;
    }

    const fresh: LocalPlayerState = {
      ...getDefaultState(state.studentName),
      studentName: state.studentName,
    };
    const nextHist = appendHistory(
      "एडमिन द्वारा पूरा यूज़र डेटा रीसेट किया गया",
      -state.totalCoins
    );
    void persistAll(fresh, nextHist, "पूरा यूज़र डेटा रीसेट कर दिया गया है।");
  }

  function handleCoinChange(mode: "add" | "deduct") {
    if (!state) return;
    const amt = Math.max(1, Number(coinDeltaInput) || 0);
    const actualDelta =
      mode === "add" ? amt : -Math.min(state.totalCoins, amt);
    const nextCoins = Math.max(0, state.totalCoins + actualDelta);
    const nextTodayCoins =
      mode === "deduct"
        ? Math.max(0, state.coinsEarnedToday + actualDelta)
        : state.coinsEarnedToday;

    const updated: LocalPlayerState = {
      ...state,
      totalCoins: nextCoins,
      coinsEarnedToday: nextTodayCoins,
    };
    const nextHist = appendHistory(
      `${coinReason || "सिक्का अपडेट"} (${mode === "add" ? "+" : "-"}${amt})`,
      actualDelta
    );
    void persistAll(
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
    const revealUntilMs =
      mode === "today_to_sunday" ? getUpcomingSundayEndMs(nowDate) : undefined;

    const updatedRedemptions: RedemptionItem[] = redemptions.map((r) =>
      r.id === item.id
        ? {
            ...r,
            status: "approved",
            giftCode: code || "GIFT-SENT",
            codeVisibilityMode: mode,
            codeRevealFromMs: nowMs,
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

    void persistAll(
      updated,
      nextHist,
      `${item.tierLabel} का कोड (${getModeLabel(mode)}) सेव कर दिया गया।`
    );
  }

  function handleRemoveRedeemCard(item: RedemptionItem) {
    if (!state) return;
    const nextDismissed = Array.from(
      new Set([...(state.dismissedRedeemIds ?? []), item.id])
    );
    const updated: LocalPlayerState = {
      ...state,
      dismissedRedeemIds: nextDismissed,
    };
    const nextHist = appendHistory(
      `रिडीम कार्ड हटाया गया (${item.tierLabel} • कोड: ${item.giftCode || "N/A"})`,
      0
    );
    void persistAll(
      updated,
      nextHist,
      `${item.tierLabel} का रिडीम कोड कार्ड रिवॉर्ड पेज से हटा दिया गया है।`
    );
  }

  function handleRestoreRedeemCard(item: RedemptionItem) {
    if (!state) return;
    const nextDismissed = (state.dismissedRedeemIds ?? []).filter(
      (id) => id !== item.id
    );
    const updated: LocalPlayerState = {
      ...state,
      dismissedRedeemIds: nextDismissed,
    };
    const nextHist = appendHistory(
      `रिडीम कार्ड वापस चालू किया गया (${item.tierLabel} • कोड: ${item.giftCode || "N/A"})`,
      0
    );
    void persistAll(
      updated,
      nextHist,
      `${item.tierLabel} का रिडीम कोड कार्ड रिवॉर्ड पेज पर वापस दिखा दिया गया है।`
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

    void persistAll(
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
    void persistAll(
      updated,
      nextHist,
      "संदेश होमस्क्रीन के ऊपर 24 घंटे के लिए लगा दिया गया है और एडमिन लॉग में स्थायी रूप से सेव है।"
    );
  }

  return (
    <div className="theme-admin-3d min-h-screen text-slate-950">
      <TopHud state={state} />

      <main className="mx-auto max-w-6xl space-y-7 px-4 py-7">
        <div className="box-3d-slab flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-xl border-2 border-teal-600 bg-teal-100 px-3 py-1 text-xs font-black text-teal-950">
              <ShieldCheck className="h-4 w-4" />
              <span>एडमिन कंसोल</span>
            </div>
            <h1 className="text-3d-title mt-2 text-2xl sm:text-3xl font-black text-slate-950">
              यूज़र स्टेटस: {state.studentName}
            </h1>
            <p className="text-3d-sub text-xs sm:text-sm font-bold text-slate-700">
              स्थिति: <strong>Genuine</strong> • कुल सिक्के:{" "}
              <strong>{state.totalCoins}</strong> • आज के सिक्के:{" "}
              <strong>
                {state.coinsEarnedToday}/{state.dailyCoinCap}
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={async () => {
                const synced = await loginPlayerAsync();
                setState(synced);
                savePlayerState(synced);
                setStatusBanner("लेटेस्ट डेटा रीफ्रेश और सिंक हो गया।");
              }}
              className="btn-3d-glossy btn-3d-emerald inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm"
            >
              <RefreshCw className="h-4 w-4" />
              <span>डेटा रीफ्रेश करें</span>
            </button>

            <button
              type="button"
              onClick={handleResetAllData}
              className="btn-3d-glossy btn-3d-rose inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm"
            >
              <RotateCcw className="h-4 w-4" />
              <span>डेटा रीसेट करें</span>
            </button>
          </div>
        </div>

        {statusBanner && (
          <div className="box-3d-glass px-4 py-3 text-xs sm:text-sm font-black text-slate-950">
            {statusBanner}
          </div>
        )}

        <section className="box-3d-slab space-y-4 p-6">
          <div className="flex items-center gap-2 text-lg font-black text-slate-950">
            <Coins className="h-5 w-5 text-amber-600" />
            <h2>सिक्के जोड़ें या घटाएँ (Coins Control)</h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="number"
              min={1}
              value={coinDeltaInput}
              onChange={(e) => setCoinDeltaInput(Number(e.target.value))}
              className="rounded-2xl border-2 border-blue-500 bg-white px-3.5 py-2 text-sm font-black text-slate-950"
              placeholder="सिक्कों की संख्या"
            />
            <input
              type="text"
              value={coinReason}
              onChange={(e) => setCoinReason(e.target.value)}
              className="rounded-2xl border-2 border-blue-500 bg-white px-3.5 py-2 text-sm font-bold text-slate-950"
              placeholder="कारण लिखें"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleCoinChange("add")}
                className="btn-3d-glossy btn-3d-emerald inline-flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm"
              >
                <PlusCircle className="h-4 w-4" />
                <span>सिक्के जोड़ें</span>
              </button>
              <button
                type="button"
                onClick={() => handleCoinChange("deduct")}
                className="btn-3d-glossy btn-3d-rose inline-flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm"
              >
                <MinusCircle className="h-4 w-4" />
                <span>सिक्के घटाएँ</span>
              </button>
            </div>
          </div>
        </section>

        <section className="box-3d-slab space-y-4 p-6">
          <div className="flex items-center gap-2 text-lg font-black text-slate-950">
            <Gift className="h-5 w-5 text-orange-600" />
            <h2>रिडीम अनुरोध, कोड समय व कार्ड हटाएँ</h2>
          </div>

          {redemptions.length === 0 ? (
            <p className="text-sm font-bold text-slate-700">
              अभी कोई रिडीम अनुरोध दर्ज नहीं है।
            </p>
          ) : (
            <div className="space-y-3">
              {redemptions.map((item) => {
                const selectedMode: CodeVisibilityMode =
                  visibilityModeMap[item.id] ??
                  item.codeVisibilityMode ??
                  "now";
                const isCardRemoved = dismissedIds.includes(item.id);

                return (
                  <div
                    key={item.id}
                    className={`space-y-3 rounded-2xl border-2 p-4 ${
                      isCardRemoved
                        ? "border-red-500 bg-red-50"
                        : "border-blue-400 bg-white"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-black text-slate-950">
                      <span>
                        {item.tierLabel} ({item.coinsSpent} सिक्के) — {item.date}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-xl border border-amber-500 bg-amber-100 px-3 py-1 text-xs font-black text-amber-950">
                          स्थिति: {item.status}
                        </span>
                        <span
                          className={`rounded-xl px-3 py-1 text-xs font-black text-white ${
                            isCardRemoved ? "bg-red-600" : "bg-green-600"
                          }`}
                        >
                          {isCardRemoved ? "कार्ड हटाया गया" : "कार्ड सक्रिय"}
                        </span>
                      </div>
                    </div>

                    {item.delayNotice && (
                      <p className="text-xs font-extrabold text-red-800">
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
                        className="rounded-2xl border-2 border-blue-400 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-slate-950"
                      />

                      <select
                        value={selectedMode}
                        onChange={(e) =>
                          setVisibilityModeMap((prev) => ({
                            ...prev,
                            [item.id]: e.target.value as CodeVisibilityMode,
                          }))
                        }
                        className="rounded-2xl border-2 border-blue-400 bg-white px-3 py-2 text-xs sm:text-sm font-black text-slate-950"
                      >
                        <option value="now">
                          अभी से दिखाएँ (Current Time से)
                        </option>
                        <option value="sunday">केवल रविवार को दिखाएँ</option>
                        <option value="today_to_sunday">
                          आज से रविवार तक दिखाएँ (बाद में बंद)
                        </option>
                      </select>

                      <button
                        type="button"
                        onClick={() => handleSaveGiftCode(item)}
                        className="btn-3d-glossy btn-3d-emerald px-3.5 py-2 text-xs sm:text-sm"
                      >
                        कोड व समय सेव करें
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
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
                          className="w-20 rounded-2xl border-2 border-orange-400 bg-white px-2.5 py-2 text-xs sm:text-sm font-black text-slate-950"
                          title="देरी के दिन"
                        />
                        <button
                          type="button"
                          onClick={() => handleDelayRefund(item)}
                          className="btn-3d-glossy btn-3d-amber px-3.5 py-2 text-xs"
                        >
                          देरी संदेश + सिक्के वापस जोड़ें
                        </button>
                      </div>

                      {!isCardRemoved ? (
                        <button
                          type="button"
                          onClick={() => handleRemoveRedeemCard(item)}
                          className="btn-3d-glossy btn-3d-rose inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-black"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>कार्ड हटाएँ</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRestoreRedeemCard(item)}
                          className="btn-3d-glossy btn-3d-emerald inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-black"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>कार्ड वापस दिखाएँ</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="box-3d-slab space-y-4 p-6">
          <div className="flex items-center gap-2 text-lg font-black text-slate-950">
            <Megaphone className="h-5 w-5 text-red-600" />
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
              className="flex-1 rounded-2xl border-2 border-blue-500 bg-white px-4 py-2.5 text-sm font-bold text-slate-950"
            />
            <button
              type="submit"
              className="btn-3d-glossy btn-3d-emerald px-5 py-2.5 text-sm"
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
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold"
                >
                  <span className="font-black text-slate-950">{b.message}</span>
                  <span className="text-slate-700">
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

        <section className="box-3d-slab space-y-4 p-6">
          <div className="flex items-center gap-2 text-lg font-black text-slate-950">
            <History className="h-5 w-5 text-blue-700" />
            <h2>संपूर्ण प्रोग्रेस इतिहास (आज, आगे व ऑल-टाइम)</h2>
          </div>

          <div className="grid gap-3 text-xs font-black sm:grid-cols-3 text-slate-950">
            <div className="rounded-2xl border-2 border-blue-400 bg-blue-50 p-3">
              आज के लॉग: {todayLogs.length}
            </div>
            <div className="rounded-2xl border-2 border-orange-400 bg-orange-50 p-3">
              आगे/शेड्यूल लॉग: {upcomingOrScheduledLogs.length}
            </div>
            <div className="rounded-2xl border-2 border-green-500 bg-green-50 p-3">
              कुल ऑल-टाइम लॉग: {historyList.length}
            </div>
          </div>

          {historyList.length === 0 ? (
            <p className="text-sm font-bold text-slate-700">
              अभी कोई इतिहास लॉग दर्ज नहीं हुआ है।
            </p>
          ) : (
            <div className="space-y-2">
              {historyList.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-bold"
                >
                  <span className="font-black text-slate-950">
                    {entry.summary}{" "}
                    {entry.coinDelta !== 0 && (
                      <span
                        className={
                          entry.coinDelta > 0
                            ? "text-green-700"
                            : "text-red-700"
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
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-700">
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