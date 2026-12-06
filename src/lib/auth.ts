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

export async function loginPlayerAsync(): Promise<LocalPlayerState> {
  let stateToUse = readLocalAccountState();
  const supabase = getSupabaseClient();

  if (supabase) {
    const { data, error } = await supabase
      .from("player_progress")
      .select("state_json")
      .eq("login_id", FIXED_LOGIN_ID)
      .maybeSingle();

    if (!error && data?.state_json && typeof data.state_json === "object") {
      const cloudObj = data.state_json as Partial<LocalPlayerState>;
      if (typeof cloudObj.totalCoins === "number") {
        savePlayerState({
          ...(cloudObj as LocalPlayerState),
          studentName: FIXED_LOGIN_ID,
        });
        stateToUse = loadPlayerState();
      } else {
        await pushStateToSupabase(stateToUse);
      }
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
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  await supabase.from("player_progress").upsert(
    {
      login_id: FIXED_LOGIN_ID,
      state_json: { ...state, studentName: FIXED_LOGIN_ID },
      updated_at: new Date().toISOString(),
    },
    { onConflict: "login_id" }
  );
}

export function logoutPlayer(): void {
  if (typeof window === "undefined") return;
  const current = loadPlayerState();
  window.localStorage.setItem(ACCOUNT_DATA_KEY, JSON.stringify(current));
  void pushStateToSupabase(current);
  window.localStorage.removeItem(SESSION_KEY);
}

export function syncAccountProgress(state: LocalPlayerState): void {
  savePlayerState(state);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(ACCOUNT_DATA_KEY, JSON.stringify(state));
  }
  void pushStateToSupabase(state);
}