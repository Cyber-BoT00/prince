import {
  ActivityLogEntry,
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

function writeAllLocalCopies(state: LocalPlayerState): LocalPlayerState {
  const normalized: LocalPlayerState = {
    ...state,
    studentName: FIXED_LOGIN_ID,
    stateVerification: "Genuine",
  };
  savePlayerState(normalized);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(ACCOUNT_DATA_KEY, JSON.stringify(normalized));
  }
  return normalized;
}

function readLocalAccountState(): LocalPlayerState {
  if (typeof window === "undefined") {
    return { ...getDefaultState(), studentName: FIXED_LOGIN_ID };
  }

  const primary = loadPlayerState();
  const savedRaw = window.localStorage.getItem(ACCOUNT_DATA_KEY);

  if (savedRaw) {
    try {
      const parsed = JSON.parse(savedRaw) as Partial<LocalPlayerState>;
      if (parsed && typeof parsed.totalCoins === "number") {
        const mergedInitial: LocalPlayerState = {
          ...primary,
          ...(parsed as LocalPlayerState),
          totalCoins: Math.max(primary.totalCoins, Number(parsed.totalCoins) || 0),
          redemptions: mergeRedemptions(
            primary.redemptions || [],
            Array.isArray(parsed.redemptions) ? parsed.redemptions : []
          ),
          activityHistory: mergeHistory(
            primary.activityHistory || [],
            Array.isArray(parsed.activityHistory) ? parsed.activityHistory : []
          ),
          broadcastHistory: mergeBroadcasts(
            primary.broadcastHistory || [],
            Array.isArray(parsed.broadcastHistory) ? parsed.broadcastHistory : []
          ),
          studentName: FIXED_LOGIN_ID,
          stateVerification: "Genuine",
        };
        return writeAllLocalCopies(mergedInitial);
      }
    } catch {
      // Fallback to primary state
    }
  }

  return writeAllLocalCopies(primary);
}

function mergeRedemptions(
  localList: RedemptionItem[] = [],
  cloudList: RedemptionItem[] = []
): RedemptionItem[] {
  const map = new Map<string, RedemptionItem>();

  for (const r of localList) {
    if (r && r.id) {
      map.set(r.id, { ...r });
    }
  }

  for (const c of cloudList) {
    if (!c || !c.id) continue;
    const existing = map.get(c.id);
    if (!existing) {
      map.set(c.id, { ...c });
    } else {
      const hasCloudCode = Boolean(c.giftCode && c.giftCode.trim().length > 0);
      const hasLocalCode = Boolean(
        existing.giftCode && existing.giftCode.trim().length > 0
      );

      map.set(c.id, {
        ...existing,
        ...c,
        giftCode: hasCloudCode ? c.giftCode : existing.giftCode,
        codeVisibilityMode:
          c.codeVisibilityMode ?? existing.codeVisibilityMode ?? "sunday",
        codeRevealFromMs: c.codeRevealFromMs ?? existing.codeRevealFromMs,
        codeRevealUntilMs: c.codeRevealUntilMs ?? existing.codeRevealUntilMs,
        delayDays: c.delayDays ?? existing.delayDays,
        delayNotice: c.delayNotice ?? existing.delayNotice,
        status:
          c.status === "approved" ||
          c.status === "delayed_refunded" ||
          existing.status === "approved" ||
          existing.status === "delayed_refunded"
            ? c.status === "delayed_refunded" ||
              existing.status === "delayed_refunded"
              ? "delayed_refunded"
              : "approved"
            : c.status || existing.status,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => Number(b.id) - Number(a.id));
}

function mergeHistory(
  localList: ActivityLogEntry[] = [],
  cloudList: ActivityLogEntry[] = []
): ActivityLogEntry[] {
  const map = new Map<string, ActivityLogEntry>();
  for (const item of [...cloudList, ...localList]) {
    if (!item || !item.id) continue;
    map.set(item.id, { ...map.get(item.id), ...item });
  }
  return Array.from(map.values()).slice(0, 200);
}

function mergeBroadcasts(
  localList: AdminBroadcastItem[] = [],
  cloudList: AdminBroadcastItem[] = []
): AdminBroadcastItem[] {
  const map = new Map<string, AdminBroadcastItem>();
  for (const item of [...cloudList, ...localList]) {
    if (!item || !item.id) continue;
    map.set(item.id, { ...map.get(item.id), ...item });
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

  const mergedRedemptions = mergeRedemptions(
    localState.redemptions || [],
    Array.isArray(cloudObj.redemptions) ? cloudObj.redemptions : []
  );

  // If cloud has a newer admin approval or refund, respect cloud coins when cloud approved/refunded
  const cloudHasApprovedOrRefunded = Array.isArray(cloudObj.redemptions)
    ? cloudObj.redemptions.some(
        (r) => r.status === "approved" || r.status === "delayed_refunded"
      )
    : false;

  const resolvedCoins = cloudHasApprovedOrRefunded
    ? cloudCoins
    : Math.max(localCoins, cloudCoins);

  const base: LocalPlayerState =
    cloudCoins >= localCoins || cloudHasApprovedOrRefunded
      ? {
          ...localState,
          ...(cloudObj as LocalPlayerState),
          studentName: FIXED_LOGIN_ID,
          stateVerification: "Genuine",
        }
      : {
          ...localState,
          studentName: FIXED_LOGIN_ID,
          stateVerification: "Genuine",
        };

  return {
    ...base,
    studentName: FIXED_LOGIN_ID,
    stateVerification: "Genuine",
    totalCoins: Math.max(0, resolvedCoins),
    coinsEarnedToday:
      base.todayDate === localState.todayDate
        ? Math.max(localState.coinsEarnedToday, base.coinsEarnedToday || 0)
        : base.coinsEarnedToday || 0,
    redemptions: mergedRedemptions,
    activityHistory: mergeHistory(
      localState.activityHistory || [],
      Array.isArray(cloudObj.activityHistory) ? cloudObj.activityHistory : []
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
      if (typeof cloudObj.totalCoins === "number" || Array.isArray(cloudObj.redemptions)) {
        stateToUse = mergeStates(localState, cloudObj);
        writeAllLocalCopies(stateToUse);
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

  return true;
}

export function logoutPlayer(): void {
  if (typeof window === "undefined") return;
  const current = writeAllLocalCopies(loadPlayerState());
  void pushStateToSupabase(current);
  window.localStorage.removeItem(SESSION_KEY);
}

export function syncAccountProgress(state: LocalPlayerState): void {
  const cleanState = writeAllLocalCopies({
    ...state,
    studentName: FIXED_LOGIN_ID,
    stateVerification: "Genuine",
  });
  void pushStateToSupabase(cleanState);
}