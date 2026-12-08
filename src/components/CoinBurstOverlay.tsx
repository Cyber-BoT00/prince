"use client";

import React, { useEffect, useState } from "react";
import { GlbStage3D } from "@/components/GlbStage3D";

export interface CoinFlightEventDetail {
  count?: number;
  startX?: number;
  startY?: number;
}

interface FlyingCoinItem {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  delayMs: number;
  active: boolean;
}

const COIN_EVENT_NAME = "class6-quest:fly-coins";

export function triggerCoinFlyToStore(
  count = 6,
  sourceEl?: HTMLElement | null
) {
  if (typeof window === "undefined") return;
  let startX = window.innerWidth * 0.5;
  let startY = window.innerHeight * 0.55;

  if (sourceEl) {
    const rect = sourceEl.getBoundingClientRect();
    startX = rect.left + rect.width / 2;
    startY = rect.top + rect.height / 2;
  }

  window.dispatchEvent(
    new CustomEvent<CoinFlightEventDetail>(COIN_EVENT_NAME, {
      detail: { count, startX, startY },
    })
  );
}

export function CoinBurstOverlay() {
  const [coins, setCoins] = useState<FlyingCoinItem[]>([]);

  useEffect(() => {
    const onFlyCoins = (ev: Event) => {
      const custom = ev as CustomEvent<CoinFlightEventDetail>;
      const requested = Math.min(12, Math.max(2, custom.detail?.count ?? 6));
      const baseX = custom.detail?.startX ?? window.innerWidth * 0.5;
      const baseY = custom.detail?.startY ?? window.innerHeight * 0.55;

      const storeEl = document.getElementById("top-coin-store");
      const storeRect = storeEl?.getBoundingClientRect();
      const targetX = storeRect
        ? storeRect.left + storeRect.width / 2
        : window.innerWidth - 90;
      const targetY = storeRect
        ? storeRect.top + storeRect.height / 2
        : 36;

      const created: FlyingCoinItem[] = Array.from({ length: requested }).map(
        (_, idx) => ({
          id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          startX: baseX + (idx - (requested - 1) / 2) * 28,
          startY: baseY + ((idx % 3) - 1) * 18,
          endX: targetX,
          endY: targetY,
          delayMs: idx * 75,
          active: false,
        })
      );

      setCoins((prev) => [...prev, ...created]);

      for (const item of created) {
        setTimeout(() => {
          setCoins((prev) =>
            prev.map((c) => (c.id === item.id ? { ...c, active: true } : c))
          );
        }, item.delayMs + 25);

        setTimeout(() => {
          setCoins((prev) => prev.filter((c) => c.id !== item.id));
        }, item.delayMs + 820);
      }
    };

    window.addEventListener(COIN_EVENT_NAME, onFlyCoins);
    return () => window.removeEventListener(COIN_EVENT_NAME, onFlyCoins);
  }, []);

  if (!coins.length) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {coins.map((c) => (
        <div
          key={c.id}
          style={{
            position: "fixed",
            left: 0,
            top: 0,
            transform: c.active
              ? `translate3d(${c.endX - 24}px, ${c.endY - 24}px, 0) scale(0.65)`
              : `translate3d(${c.startX - 24}px, ${c.startY - 24}px, 0) scale(1.05)`,
            transition: "transform 680ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <GlbStage3D
            modelUrl="/models/coin.glb"
            className="h-12 w-12"
            spinSpeed={4.2}
            bobAmplitude={0.04}
            scaleMultiplier={1.7}
            cameraDistance={2.5}
          />
        </div>
      ))}
    </div>
  );
}