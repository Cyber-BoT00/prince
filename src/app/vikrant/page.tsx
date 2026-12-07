"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export const ADMIN_UNLOCK_KEY = "class6_quest_admin_unlocked_vikrant";
export const ADMIN_PWD_VERIFIED_KEY = "class6_quest_admin_pwd_841694_ok";

export default function VikrantUnlockPage() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(ADMIN_UNLOCK_KEY, "granted");
    }
    router.replace("/admin");
  }, [router]);

  return (
    <div className="eye-safe-bg flex min-h-screen items-center justify-center p-4 text-sm font-black text-stone-800">
      एडमिन एक्सेस सत्यापित किया जा रहा है...
    </div>
  );
}