import { useCallback, useEffect, useRef, useState } from "react";
import { Creator, creatorsService, DashboardStats, SignupRecord } from "../creators/services/creators.service";

export type DashboardRange = "live" | "24h" | "7d" | "30d";

export interface DashboardData {
    /** The range this data was loaded for, which lags the selection during a refresh. */
    range: DashboardRange;
    stats: DashboardStats;
    recentSignups: Creator[];
    signups: SignupRecord[];
}

const LIVE_REFRESH_MS = 60_000;

/** Start of the window. "Live" is the last 7 days, refreshed every minute. */
export function rangeStart(range: DashboardRange): Date {
    const d = new Date();
    if (range === "24h") {
        d.setHours(d.getHours() - 23, 0, 0, 0);
    } else {
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - (range === "30d" ? 29 : 6));
    }
    return d;
}

export const useDashboard = (range: DashboardRange) => {
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const request = useRef(0);

    const refresh = useCallback(async () => {
        const id = ++request.current;
        setLoading(true);
        setError(null);
        try {
            const since = rangeStart(range);
            const [stats, recentSignups, signups] = await Promise.all([
                creatorsService.getDashboardStats(since),
                creatorsService.getRecentCreatorSignups(5),
                creatorsService.getSignupsSince(since),
            ]);
            if (id === request.current) setData({ range, stats, recentSignups, signups });
        } catch (e: any) {
            if (id === request.current) setError(e.message || "Failed to load dashboard");
        } finally {
            if (id === request.current) setLoading(false);
        }
    }, [range]);

    useEffect(() => {
        refresh();
        if (range !== "live") return;
        const timer = setInterval(() => { if (!document.hidden) refresh(); }, LIVE_REFRESH_MS);
        return () => clearInterval(timer);
    }, [refresh, range]);

    const updateSignup = (id: string, patch: Partial<Creator>) =>
        setData((prev) => prev && {
            ...prev,
            recentSignups: prev.recentSignups.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        });

    return { data, loading, error, refresh, updateSignup };
};
