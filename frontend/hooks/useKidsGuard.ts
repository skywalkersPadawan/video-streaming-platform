"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  getActiveProfile,
  getMaturityRating,
  type MaturityRating,
} from "@/lib/profile";

const emptySubscribe = () => () => {};

function subscribeToStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getClientMaturity(): MaturityRating {
  const profile = getActiveProfile();
  return profile?.isKids
    ? "kids"
    : (profile?.maturityRating ?? getMaturityRating());
}

function getServerMaturity(): MaturityRating {
  return "all";
}

/**
 * Redirects Kids profiles to /kids and exposes the active maturity rating
 * once client-side profile state has been resolved.
 */
export function useKidsGuard(): {
  ready: boolean;
  maturity: MaturityRating;
} {
  const router = useRouter();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const maturity = useSyncExternalStore(
    subscribeToStorage,
    getClientMaturity,
    getServerMaturity,
  );

  useEffect(() => {
    if (mounted && maturity === "kids") {
      router.replace("/kids");
    }
  }, [mounted, maturity, router]);

  return {
    ready: mounted && maturity !== "kids",
    maturity,
  };
}
