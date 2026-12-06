import {
  LocalPlayerState,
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
      // लोकल डेटा खराब होने पर डिफ़ॉल्ट पर जाएं
    }
  }
  const fresh: LocalPlayerState = {
    ...getDefaultState(),
    studentName: FIXED_LOGIN_ID,
  };
  savePlayerState(fresh);
  return fresh;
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
    totalCoins: Math.max(localCoins, cloudCoins),
    coinsEarnedToday:
      base.todayDate === localState.todayDate
        ? Math.max(localState.coinsEarnedToday, base.coinsEarnedToday || 0)
        : base.coinsEarnedToday || 0,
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
        await pushStateToSupabase(stateToUse);
      } else {
        await pushStateToSupabase(stateToUse);
      }
    } else {
      await pushStateToSupabase(stateToUse);
    }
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

  const { error } = await supabase.from("player_progress").upsert(
    {
      login_id: FIXED_LOGIN_ID,
      state_json: { ...state, studentName: FIXED_LOGIN_ID },
      updated_at: new Date().toISOString(),
    },
    { onConflict: "login_id" }
  );

  if (error) {
    console.error("Supabase upsert error:", error.message);
    return false;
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
  };
  savePlayerState(cleanState);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(ACCOUNT_DATA_KEY, JSON.stringify(cleanState));
  }
  void pushStateToSupabase(cleanState);
}