"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
    contentModerationService,
    ModerationPage,
    ModerationPriority,
    ModerationStats,
    TabFilter,
} from "./services/content.service";

const PAGE_SIZE = 10;

export interface ModerationView {
    tab: TabFilter;
    priority: ModerationPriority | null;
    page: number;
}

export function useContentModeration() {
    const [stats, setStats] = useState<ModerationStats | null>(null);
    const [statsLoading, setStatsLoading] = useState(true);
    const [statsError, setStatsError] = useState<string | null>(null);
    const [data, setData] = useState<ModerationPage | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [view, setView] = useState<ModerationView>({ tab: "all", priority: null, page: 1 });
    const [searchQuery, setSearchQuery] = useState("");
    const request = useRef(0);

    const loadStats = useCallback(async () => {
        setStatsLoading(true);
        setStatsError(null);
        try {
            setStats(await contentModerationService.getModerationStats());
        } catch (e: any) {
            setStatsError(e.message || "Failed to load moderation stats");
        } finally {
            setStatsLoading(false);
        }
    }, []);

    const loadVideos = useCallback(async () => {
        const id = ++request.current;
        setLoading(true);
        setError(null);
        try {
            const result = await contentModerationService.getModerationVideos(view.tab, view.priority, view.page, PAGE_SIZE);
            if (id !== request.current) return;
            setData(result);
            // The last video on the last page was just handled: step back a page.
            const lastPage = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
            if (view.page > lastPage) setView((v) => ({ ...v, page: lastPage }));
        } catch (e: any) {
            if (id === request.current) setError(e.message || "Failed to load reports");
        } finally {
            if (id === request.current) setLoading(false);
        }
    }, [view]);

    useEffect(() => { loadStats(); }, [loadStats]);
    useEffect(() => { loadVideos(); }, [loadVideos]);

    const reload = useCallback(() => {
        loadStats();
        loadVideos();
    }, [loadStats, loadVideos]);

    /** Runs a moderation action, then refreshes the queue. Returns whether it worked. */
    const run = async (action: Promise<void>): Promise<boolean> => {
        try {
            await action;
        } catch (e) {
            console.error("Moderation action failed:", e);
            return false;
        }
        reload();
        return true;
    };

    const q = searchQuery.trim().toLowerCase();
    const videos = data && data.videos.filter((v) =>
        [v.title, v.creatorName, v.creatorHandle].some((text) => text.toLowerCase().includes(q))
    );

    return {
        stats,
        statsLoading,
        statsError,
        videos,
        total: data?.total ?? 0,
        tabCounts: data?.tabCounts,
        loading,
        error,
        view,
        /** Changes the tab or priority filter and goes back to page 1. */
        setFilter: (patch: Partial<Omit<ModerationView, "page">>) => setView((v) => ({ ...v, ...patch, page: 1 })),
        setPage: (page: number) => setView((v) => ({ ...v, page })),
        pageSize: PAGE_SIZE,
        searchQuery,
        setSearchQuery,
        reload,
        approveVideo: (videoId: string) => run(contentModerationService.approveVideo(videoId)),
        rejectVideo: (videoId: string, reason: string) => run(contentModerationService.rejectVideo(videoId, reason)),
        dismissReport: (reportId: string) => run(contentModerationService.dismissReport(reportId)),
    };
}
