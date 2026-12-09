import { supabase } from "@/lib/supabase";
import {
  LocalPlayerState,
  loadPlayerState,
  normalizePlayerState,
  savePlayerState,
} from "@/lib/gameRules";

export const FIXED_LOGIN_ID = "student";
const FIXED_PASSWORD = "123";
const AUTH_SESSION_KEY = "class6_quest_logged_in_v1";
const PROGRESS_TABLE = "player_progress";

export function verifyLoginCredentials(id: string, password: string): boolean {
  return (
    id.trim().toLowerCase() === FIXED_LOGIN_ID.toLowerCase() &&
    password.trim() === FIXED_PASSWORD
  );
}

export function isPlayerLoggedIn(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(AUTH_SESSION_KEY) === "true";
}

export function loginPlayer(): LocalPlayerState {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(AUTH_SESSION_KEY, "true");
  }
  const current = loadPlayerState();
  const withName: LocalPlayerState = {
    ...current,
    studentName: FIXED_LOGIN_ID,
  };
  savePlayerState(withName);
  return withName;
}

export function logoutPlayer(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(AUTH_SESSION_KEY);
  }
}

/**
 * Push ALL progress (coins, daily batches, tiers, redemptions, broadcasts)
 * directly to Supabase. No Math.max — deducted/reset coins overwrite cloud.
 */
export async function syncAccountProgress(
  nextState: LocalPlayerState
): Promise<LocalPlayerState> {
  const normalized = normalizePlayerState({
    ...nextState,
    studentName: nextState.studentName || FIXED_LOGIN_ID,
  });

  savePlayerState(normalized);

  if (!supabase) return normalized;

  const { error } = await supabase.from(PROGRESS_TABLE).upsert(
    {
      login_id: FIXED_LOGIN_ID,
      state: normalized,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "login_id" }
  );

  if (error) {
    console.error("Supabase syncAccountProgress error:", error.message);
    throw error;
  }

  return normalized;
}

/**
 * Fetch the latest full state from Supabase.
 * Always trusts the cloud row so coin deletions/resets sync across all devices.
 */
export async function loginPlayerAsync(): Promise<LocalPlayerState> {
  const local = loadPlayerState();

  if (!supabase) return local;

  const { data, error } = await supabase
    .from(PROGRESS_TABLE)
    .select("state")
    .eq("login_id", FIXED_LOGIN_ID)
    .maybeSingle();

  if (error) {
    console.error("Supabase loginPlayerAsync error:", error.message);
    return local;
  }

  if (data?.state) {
    const cloudState = normalizePlayerState(
      data.state as Partial<LocalPlayerState>
    );
    savePlayerState(cloudState);
    return cloudState;
  }

  // First-time seed: push local state to Supabase if no cloud row exists yet
  try {
    await syncAccountProgress(local);
  } catch {
    // Ignore seed failure
  }
  return local;
}