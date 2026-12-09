import {
  LocalPlayerState,
  getDefaultState,
  loadPlayerState,
  normalizePlayerState,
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
  const normalized = normalizePlayerState({
    ...state,
    studentName: FIXED_LOGIN_ID,
    stateVerification: "Genuine",
  });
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
  return writeAllLocalCopies(primary);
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
      // Always trust the latest Supabase state so coin deletions & resets sync across all devices
      const cloudObj = data.state_json as Partial<LocalPlayerState>;
      stateToUse = writeAllLocalCopies(
        normalizePlayerState({
          ...cloudObj,
          studentName: FIXED_LOGIN_ID,
          stateVerification: "Genuine",
        })
      );
    } else {
      // First-time seed only if no cloud row exists yet
      await pushStateToSupabase(localState);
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

  const nowIso = new Date().toISOString();
  const cleanState = normalizePlayerState({
    ...state,
    studentName: FIXED_LOGIN_ID,
    stateVerification: "Genuine",
  });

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
    throw progressErr;
  }

  return true;
}

export function logoutPlayer(): void {
  if (typeof window === "undefined") return;
  const current = writeAllLocalCopies(loadPlayerState());
  void pushStateToSupabase(current);
  window.localStorage.removeItem(SESSION_KEY);
}

export async function syncAccountProgress(
  state: LocalPlayerState
): Promise<boolean> {
  const cleanState = writeAllLocalCopies({
    ...state,
    studentName: FIXED_LOGIN_ID,
    stateVerification: "Genuine",
  });
  return pushStateToSupabase(cleanState);
}