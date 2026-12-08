"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export const ADMIN_GATE_TOKEN_KEY = "class6_quest_vikrant_gate_token";
export const ADMIN_PWD_UNLOCKED_KEY = "class6_quest_admin_pwd_841694_unlocked";

export default function VikrantGatePage() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const token = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      window.sessionStorage.setItem(ADMIN_GATE_TOKEN_KEY, token);
      // Require password 841694 each time /vikrant is entered
      window.sessionStorage.removeItem(ADMIN_PWD_UNLOCKED_KEY);
    }
    router.replace("/admin");
  }, [router]);

  return (
    <div className="eye-safe-bg flex min-h-screen items-center justify-center p-4 text-sm font-black text-stone-800">
      गेट सत्यापित किया जा रहा है...
    </div>
  );
}