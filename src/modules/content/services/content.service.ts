import { db } from "@/lib/firebase";
import { toDate } from "@/lib/format";
import {
    collection,
    query,
    where,
    getDocs,
    getDoc,
    updateDoc,
    doc,
    serverTimestamp,
    orderBy,
} from "firebase/firestore";

// ── Types ──────────────────────────────────────────────────────────────────

export type ReportStatus = "in-review" | "approved" | "rejected";
export type ModerationPriority = "critical" | "elevated" | "low-priority";

export interface Report {
    id: string;
    reporter_id: string;
    video_id: string;
    created_at: any;
    report_status: ReportStatus;
    reason: string;
    description: string;
    // hydrated
    reporterName: string;
    reporterHandle: string;
}

export interface ModerationVideo {
    id: string;
    videoId: string;
    title: string;
    thumbnail: string | null;
    /** Storage path of the video file, empty when none was uploaded. */
    path: string;
    duration: number;
    creatorId: string;
    creatorName: string;
    creatorHandle: string;
    creatorAvatar: string | null;
    category: string;
    monetization: string;
    uploadedAt: any;
    views: number;
    reportCount: number;
    priority: ModerationPriority;
    latestReason: string;
    reports: Report[];
}

export interface ModerationStats {
    pendingReviews: number;
    reportedVideos: number;
    avgWaitMinutes: number;
    pendingDelta: number;
    reportedDelta: number;
    avgWaitDelta: number;
}

export type TabFilter = "all" | "reported" | "high-priority";

export interface ModerationPage {
    videos: ModerationVideo[];
    total: number;
    /** Reported videos in each tab, across all pages. */
    tabCounts: Record<TabFilter, number>;
}

// ── Priority Logic ─────────────────────────────────────────────────────────

export function getPriority(reportCount: number): ModerationPriority | null {
    if (reportCount === 0) return null;
    if (reportCount <= 5) return "low-priority";
    if (reportCount <= 10) return "elevated";
    return "critical";
}

/** Reports, videos and users point at each other by document reference or by plain id. */
const idOf = (value: any): string => (typeof value === "string" ? value : value?.id) || "";

/** This video's open reports, however they point at it. The schema calls the collection "video", the apps "videos". */
const openReports = (videoId: string) =>
    getDocs(
        query(
            collection(db, "reports"),
            where("video_id", "in", [videoId, doc(db, "videos", videoId), doc(db, "video", videoId)]),
            where("report_status", "==", "in-review")
        )
    );

// ── Service ────────────────────────────────────────────────────────────────

export const contentModerationService = {

    async getModerationStats(): Promise<ModerationStats> {
        const snap = await getDocs(
            query(collection(db, "reports"), where("report_status", "==", "in-review"))
        );

        const uniqueVideos = new Set<string>();
        let totalWaitMs = 0;
        let waitCount = 0;
        snap.forEach((d) => {
            const data = d.data();
            uniqueVideos.add(idOf(data.video_id));
            const created = toDate(data.created_at);
            if (created) {
                totalWaitMs += Date.now() - created.getTime();
                waitCount++;
            }
        });

        return {
            pendingReviews: snap.size,
            reportedVideos: uniqueVideos.size,
            avgWaitMinutes: waitCount > 0 ? Math.round(totalWaitMs / waitCount / 60000) : 0,
            // Placeholders: no history is stored to compare against yet.
            pendingDelta: 12,
            reportedDelta: 4,
            avgWaitDelta: -5,
        };
    },

    async getModerationVideos(
        tab: TabFilter = "all",
        priorityFilter: ModerationPriority | null = null,
        page = 1,
        pageSize = 10
    ): Promise<ModerationPage> {
        const reportsRef = collection(db, "reports");

        // Get all in-review reports (we need to group by video)
        const reportsSnap = await getDocs(
            query(reportsRef, where("report_status", "==", "in-review"), orderBy("created_at", "desc"))
        );

        // Group by video_id
        const videoMap = new Map<string, { reports: any[]; latestReason: string; latestAt: any }>();

        reportsSnap.forEach((d) => {
            const data: any = { id: d.id, ...d.data() };
            const vid = idOf(data.video_id);
            if (!vid) return;
            if (!videoMap.has(vid)) {
                videoMap.set(vid, { reports: [], latestReason: data.reason || "", latestAt: data.created_at });
            }
            videoMap.get(vid)!.reports.push(data);
        });

        // Filter by tab
        const all = Array.from(videoMap.entries());
        const tabCounts: Record<TabFilter, number> = {
            all: all.length,
            reported: all.length,
            "high-priority": all.filter(([, v]) => getPriority(v.reports.length) === "critical").length,
        };
        const entries = all.filter(([, v]) => {
            const priority = getPriority(v.reports.length);
            return (tab !== "high-priority" || priority === "critical") && (!priorityFilter || priority === priorityFilter);
        });

        // Sort: critical first, then elevated, then low-priority
        const priorityOrder: Record<string, number> = { critical: 0, elevated: 1, "low-priority": 2 };
        entries.sort(([, a], [, b]) => {
            const pA = priorityOrder[getPriority(a.reports.length) ?? "low-priority"];
            const pB = priorityOrder[getPriority(b.reports.length) ?? "low-priority"];
            return pA - pB;
        });

        const total = entries.length;

        // Paginate
        const visible = entries.slice((page - 1) * pageSize, page * pageSize);

        // Hydrate video + creator data
        const videos: ModerationVideo[] = await Promise.all(
            visible.map(async ([videoId, { reports, latestReason }]) => {
                let title = "Untitled Video";
                let thumbnail: string | null = null;
                let path = "";
                let duration = 0;
                let creatorId = "";
                let creatorName = "Unknown Creator";
                let creatorHandle = "";
                let creatorAvatar: string | null = null;
                let category = "—";
                let monetization = "free";
                let uploadedAt: any = null;
                let views = 0;

                const hydrateVideo = async () => {
                    const videoSnap = await getDoc(doc(db, "videos", videoId));
                    if (videoSnap.exists()) {
                        const v = videoSnap.data();
                        title = v.title || "Untitled Video";
                        thumbnail = v.thumbnail || null;
                        path = v.url || "";
                        duration = Number(v.duration) || 0;
                        creatorId = idOf(v.creator);
                        const categoryId = idOf(v.category);
                        monetization = v.monetization_strategy || "free";
                        uploadedAt = v.created_at;
                        views = v.views || 0;

                        await Promise.all([
                            categoryId && getDoc(doc(db, "categories", categoryId)).then((catSnap) => {
                                if (catSnap.exists()) category = catSnap.data().name || catSnap.data().label || category;
                            }).catch(() => { }),
                            creatorId && getDoc(doc(db, "user", creatorId)).then((userSnap) => {
                                if (!userSnap.exists()) return;
                                const u = userSnap.data();
                                creatorName = u.name || u.email || "Unknown";
                                creatorHandle = u.handle || "";
                                creatorAvatar = u.profile_url || null;
                            }).catch(() => { }),
                        ]);
                    }
                };
                const videoHydrated = hydrateVideo().catch(() => { });

                // Hydrate reporters
                const hydratedReports: Report[] = await Promise.all(
                    reports.map(async (r: any) => {
                        let reporterName = "Anonymous";
                        let reporterHandle = "";
                        try {
                            if (idOf(r.reporter_id)) {
                                const userSnap = await getDoc(doc(db, "user", idOf(r.reporter_id)));
                                if (userSnap.exists()) {
                                    const u = userSnap.data();
                                    reporterName = u.name || u.handle || "Anonymous";
                                    reporterHandle = u.handle || "";
                                }
                            }
                        } catch (_) { }
                        return {
                            id: r.id,
                            reporter_id: idOf(r.reporter_id),
                            video_id: videoId,
                            created_at: r.created_at,
                            report_status: r.report_status || "in-review",
                            reason: r.reason || "",
                            description: r.description || "",
                            reporterName,
                            reporterHandle,
                        };
                    })
                );

                await videoHydrated;

                const reportCount = hydratedReports.length;
                const priority = getPriority(reportCount) ?? "low-priority";

                return {
                    id: videoId,
                    videoId,
                    title,
                    thumbnail,
                    path,
                    duration,
                    creatorId,
                    creatorName,
                    creatorHandle,
                    creatorAvatar,
                    category,
                    monetization,
                    uploadedAt,
                    views,
                    reportCount,
                    priority,
                    latestReason,
                    reports: hydratedReports,
                };
            })
        );

        return { videos, total, tabCounts };
    },

    async approveVideo(videoId: string): Promise<void> {
        // Mark all in-review reports for this video as approved
        const snap = await openReports(videoId);
        await Promise.all(
            snap.docs.map((d) => updateDoc(d.ref, { report_status: "approved", updated_at: serverTimestamp() }))
        );
    },

    async rejectVideo(videoId: string, reason: string): Promise<void> {
        // Hide the video first: if that fails, its reports stay in the queue.
        try {
            await updateDoc(doc(db, "videos", videoId), { visibility: "private", updated_at: serverTimestamp() });
        } catch (e: any) {
            // An already deleted video has nothing to hide, but its reports still need closing.
            if (e?.code !== "not-found") throw e;
        }
        const snap = await openReports(videoId);
        await Promise.all(
            snap.docs.map((d) =>
                updateDoc(d.ref, { report_status: "rejected", rejection_reason: reason, updated_at: serverTimestamp() })
            )
        );
    },

    async dismissReport(reportId: string): Promise<void> {
        await updateDoc(doc(db, "reports", reportId), {
            report_status: "rejected",
            updated_at: serverTimestamp(),
        });
    },
};
