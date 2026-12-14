"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getSite, trackVisit } from "@/lib/public-api";
import { firstTimeThisSession } from "@/lib/session";
import type { SiteData } from "@/lib/types";

interface SiteState {
  site: SiteData | null;
  error: string | null;
  reload: () => void;
}

const SiteContext = createContext<SiteState>({ site: null, error: null, reload: () => {} });

export function useSite() {
  return useContext(SiteContext);
}

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [site, setSite] = useState<SiteData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getSite()
      .then(async (data) => {
        if (cancelled) return;
        setSite(data);
        setError(null);
        // Count this visit once per browser session.
        if (firstTimeThisSession("visit")) {
          const total = await trackVisit().catch(() => null);
          if (!cancelled && total !== null) setSite((s) => (s ? { ...s, totalVisits: total } : s));
        }
      })
      .catch(() => {
        if (!cancelled) setError("couldn't load the lookbook. please try again.");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const reload = useCallback(() => {
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  return <SiteContext.Provider value={{ site, error, reload }}>{children}</SiteContext.Provider>;
}
