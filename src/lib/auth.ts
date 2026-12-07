import {
  AdminBroadcastItem,
  LocalPlayerState,
  RedemptionItem,
  getDefaultState,
  loadPlayerState,
  savePlayerState,
} from "@/lib/gameRules";
import { getSupabaseClient } from "@/lib/supabaseClient";

export const FIXED_LOGIN_ID = "Prince Pal";
export const VALID_PASSWORDS = ["Prince", "prince", "PRINCE"] as const;

const SESSION_KEY = "class6_quest_logged_in_prince_pal";
const ACCOUNT_DATA_KEY = "class6_quest_account_prince_pal_v1";

export function verifyLoginCredentials(
  loginId: string,
  password: string
): boolean {
  const cleanId = loginId.trim();
  const cleanPwd = password.trim();
  return (
    cleanId === FIXED_LOGIN_ID &&
    (VALID_PASSWORDS as readonly string[]).includes(cleanPwd)
  );
}

export function isPlayerLoggedIn(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(SESSION_KEY) === "true";
}

function readLocalAccountState(): LocalPlayerState {
  if (typeof window === "undefined") {
    return { ...getDefaultState(), studentName: FIXED_LOGIN_ID };
  }
  const savedRaw = window.localStorage.getItem(ACCOUNT_DATA_KEY);
  if (savedRaw) {
    try {
      const parsed = JSON.parse(savedRaw) as LocalPlayerState;
      if (parsed && typeof parsed.totalCoins === "number") {
        savePlayerState({ ...parsed, studentName: FIXED_LOGIN_ID });
        return loadPlayerState();
      }
    } catch {
      // Fallback to default state
    }
  }
  const fresh: LocalPlayerState = {
    ...getDefaultState(),
    studentName: FIXED_LOGIN_ID,
  };
  savePlayerState(fresh);
  return fresh;
}

function mergeRedemptions(
  localList: RedemptionItem[] = [],
  cloudList: RedemptionItem[] = []
): RedemptionItem[] {
  const map = new Map<string, RedemptionItem>();
  for (const r of [...cloudList, ...localList]) {
    if (!r || !r.id) continue;
    const prev = map.get(r.id);
    map.set(r.id, {
      ...prev,
      ...r,
      giftCode: r.giftCode ?? prev?.giftCode,
      codeVisibilityMode: r.codeVisibilityMode ?? prev?.codeVisibilityMode,
      codeRevealFromMs: r.codeRevealFromMs ?? prev?.codeRevealFromMs,
      codeRevealUntilMs: r.codeRevealUntilMs ?? prev?.codeRevealUntilMs,
      delayDays: r.delayDays ?? prev?.delayDays,
      delayNotice: r.delayNotice ?? prev?.delayNotice,
    });
  }
  return Array.from(map.values()).sort((a, b) => Number(b.id) - Number(a.id));
}

function mergeBroadcasts(
  localList: AdminBroadcastItem[] = [],
  cloudList: AdminBroadcastItem[] = []
): AdminBroadcastItem[] {
  const map = new Map<string, AdminBroadcastItem>();
  for (const b of [...cloudList, ...localList]) {
    if (!b || !b.id) continue;
    map.set(b.id, { ...map.get(b.id), ...b });
  }
  return Array.from(map.values()).sort((a, b) => Number(b.id) - Number(a.id));
}

function mergeStates(
  localState: LocalPlayerState,
  cloudObj: Partial<LocalPlayerState>
): LocalPlayerState {
  const cloudCoins =
    typeof cloudObj.totalCoins === "number" ? cloudObj.totalCoins : 0;
  const localCoins = localState.totalCoins;

  const base: LocalPlayerState =
    cloudCoins >= localCoins
      ? {
          ...localState,
          ...(cloudObj as LocalPlayerState),
          studentName: FIXED_LOGIN_ID,
        }
      : {
          ...localState,
          studentName: FIXED_LOGIN_ID,
        };

  return {
    ...base,
    studentName: FIXED_LOGIN_ID,
    stateVerification: "Genuine",
    totalCoins: Math.max(localCoins, cloudCoins),
    coinsEarnedToday:
      base.todayDate === localState.todayDate
        ? Math.max(localState.coinsEarnedToday, base.coinsEarnedToday || 0)
        : base.coinsEarnedToday || 0,
    redemptions: mergeRedemptions(
      localState.redemptions || [],
      Array.isArray(cloudObj.redemptions) ? cloudObj.redemptions : []
    ),
    broadcastHistory: mergeBroadcasts(
      localState.broadcastHistory || [],
      Array.isArray(cloudObj.broadcastHistory) ? cloudObj.broadcastHistory : []
    ),
  };
}

export async function loginPlayerAsync(): Promise<LocalPlayerState> {
  const localState = readLocalAccountState();
  let stateToUse = localState;
  const supabase = getSupabaseClient();

  if (supabase) {
    const { data, error } = await supabase
      .from("player_progress")
      .select("state_json")
      .eq("login_id", FIXED_LOGIN_ID)
      .maybeSingle();

    if (error) {
      console.error("Supabase read error:", error.message);
    } else if (data?.state_json && typeof data.state_json === "object") {
      const cloudObj = data.state_json as Partial<LocalPlayerState>;
      if (typeof cloudObj.totalCoins === "number") {
        stateToUse = mergeStates(localState, cloudObj);
        savePlayerState(stateToUse);
      }
    }

    if (!stateToUse.redemptions.length) {
      const { data: reqRows } = await supabase
        .from("redemption_requests")
        .select("id, tier_label, coins_spent, reward_value, status, week_key, created_at")
        .eq("login_id", FIXED_LOGIN_ID);

      if (Array.isArray(reqRows) && reqRows.length > 0) {
        stateToUse = {
          ...stateToUse,
          redemptions: reqRows.map((row) => ({
            id: String(row.id),
            tierLabel: String(row.tier_label || "गिफ्ट कार्ड"),
            coinsSpent: Number(row.coins_spent) || 0,
            rewardValue: String(row.reward_value || ""),
            status:
              row.status === "approved" || row.status === "delayed_refunded"
                ? row.status
                : "pending_approval",
            date: row.created_at
              ? new Date(String(row.created_at)).toLocaleString("hi-IN")
              : new Date().toLocaleString("hi-IN"),
            weekKey: row.week_key ? String(row.week_key) : undefined,
          })),
        };
        savePlayerState(stateToUse);
      }
    }

    await pushStateToSupabase(stateToUse);
  }

  if (typeof window !== "undefined") {
    window.localStorage.setItem(SESSION_KEY, "true");
    window.localStorage.setItem(ACCOUNT_DATA_KEY, JSON.stringify(stateToUse));
  }

  return stateToUse;
}

export function loginPlayer(): LocalPlayerState {
  const localState = readLocalAccountState();
  if (typeof window !== "undefined") {
    window.localStorage.setItem(SESSION_KEY, "true");
    window.localStorage.setItem(ACCOUNT_DATA_KEY, JSON.stringify(localState));
  }
  void loginPlayerAsync();
  return localState;
}

export async function pushStateToSupabase(
  state: LocalPlayerState
): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    console.warn(
      "Supabase client not initialized. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
    return false;
  }

  const nowIso = new Date().toISOString();
  const cleanState: LocalPlayerState = {
    ...state,
    studentName: FIXED_LOGIN_ID,
    stateVerification: "Genuine",
  };

  const totalQuestionsToday = Object.values(cleanState.dailyBySubject || {}).reduce(
    (sum, log) => sum + (log?.questionsAnswered || 0),
    0
  );

  const { error: progressErr } = await supabase.from("player_progress").upsert(
    {
      login_id: FIXED_LOGIN_ID,
      password_hint: "Prince",
      state_json: cleanState,
      updated_at: nowIso,
    },
    { onConflict: "login_id" }
  );

  if (progressErr) {
    console.error("player_progress upsert error:", progressErr.message);
    return false;
  }

  const { error: profileErr } = await supabase.from("student_profiles").upsert(
    {
      login_id: FIXED_LOGIN_ID,
      student_name: FIXED_LOGIN_ID,
      total_coins: cleanState.totalCoins,
      updated_at: nowIso,
    },
    { onConflict: "login_id" }
  );

  if (profileErr) {
    console.error("student_profiles upsert error:", profileErr.message);
  }

  const { error: dailyErr } = await supabase.from("daily_progress").upsert(
    {
      login_id: FIXED_LOGIN_ID,
      play_date: cleanState.todayDate,
      coins_earned_today: cleanState.coinsEarnedToday,
      subjects_played: cleanState.subjectsPlayedToday || [],
      questions_answered: totalQuestionsToday,
      updated_at: nowIso,
    },
    { onConflict: "login_id,play_date" }
  );

  if (dailyErr) {
    console.error("daily_progress upsert error:", dailyErr.message);
  }

  if (Array.isArray(cleanState.redemptions) && cleanState.redemptions.length > 0) {
    const rows = cleanState.redemptions.map((r) => ({
      id: r.id,
      login_id: FIXED_LOGIN_ID,
      tier_label: r.tierLabel,
      coins_spent: r.coinsSpent,
      reward_value: r.rewardValue,
      status: r.status,
      week_key: r.weekKey ?? null,
    }));

    const { error: redeemErr } = await supabase
      .from("redemption_requests")
      .upsert(rows, { onConflict: "id" });

    if (redeemErr) {
      console.error("redemption_requests upsert error:", redeemErr.message);
    }
  }

  return true;
}

export function logoutPlayer(): void {
  if (typeof window === "undefined") return;
  const current = loadPlayerState();
  window.localStorage.setItem(ACCOUNT_DATA_KEY, JSON.stringify(current));
  void pushStateToSupabase(current);
  window.localStorage.removeItem(SESSION_KEY);
}

export function syncAccountProgress(state: LocalPlayerState): void {
  const cleanState: LocalPlayerState = {
    ...state,
    studentName: FIXED_LOGIN_ID,
    stateVerification: "Genuine",
  };
  savePlayerState(cleanState);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(ACCOUNT_DATA_KEY, JSON.stringify(cleanState));
  }
  void pushStateToSupabase(cleanState);
}