"use client";

import { useState } from "react";
import { Play, RefreshCw, Search, SlidersHorizontal } from "lucide-react";
import toast from "react-hot-toast";
import AdminLayout from "@/components/admin/AdminLayout";
import Avatar from "@/components/admin/Avatar";
import DataTable, { CARD, CELL, EmptyRow, ROW } from "@/components/admin/DataTable";
import PageHeader from "@/components/admin/PageHeader";
import Pagination from "@/components/admin/Pagination";
import { Button } from "@/components/ui/Button";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import { ErrorBanner, refreshingClass, Updating } from "@/components/ui/LoadState";
import { Skeleton } from "@/components/ui/Skeleton";
import { VideoThumbnail } from "@/components/video/VideoThumbnail";
import { ModerationPriority, ModerationVideo, TabFilter } from "@/modules/content/services/content.service";
import { useContentModeration } from "@/modules/content/useContentModeration";
import ReviewPanel, { PRIORITY } from "./components/ReviewPanel";

const TABS: { key: TabFilter; label: string }[] = [
    { key: "all", label: "All Pending" },
    { key: "reported", label: "Reported Videos" },
    { key: "high-priority", label: "High Priority" },
];

const COLUMNS = [
    { label: "Video", width: "w-[29%]" },
    { label: "Creator", width: "w-[16%]" },
    { label: "Report Count", width: "w-[12%]" },
    { label: "Latest Viewer Reason", width: "w-[17%]" },
    { label: "Status", width: "w-[13%]" },
    { label: "Actions", width: "w-[13%]", align: "right" as const },
];

const REPORT_COLOR: Record<ModerationPriority, string> = {
    critical: "text-red-400",
    elevated: "text-amber-400",
    "low-priority": "text-[#9CA3AF]",
};

function StatCard({ label, value, delta, loading }: { label: string; value?: string | number; delta?: string; loading: boolean }) {
    return (
        <div className="rounded-[12px] border border-[#1E2433] bg-[#131B2E] p-6">
            <p className="text-[12px] leading-[16px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">{label}</p>
            <div className="mt-2 flex h-[30px] items-end gap-2">
                {loading ? (
                    <Skeleton strong className="h-[30px] w-[88px] rounded-[8px]" />
                ) : (
                    <>
                        <span className="text-[30px] leading-[30px] font-bold text-white">{value ?? "—"}</span>
                        {delta && <span className={`text-[14px] leading-[20px] font-medium ${delta.startsWith("-") ? "text-red-400" : "text-emerald-400"}`}>{delta}</span>}
                    </>
                )}
            </div>
        </div>
    );
}

function VideoRow({ video, onReview }: { video: ModerationVideo; onReview: () => void }) {
    return (
        <tr className={`${ROW} transition-colors hover:bg-white/[0.02]`}>
            <td className={`h-[105px] ${CELL}`}>
                <div className="flex items-center gap-3">
                    <div className="relative flex h-[72px] w-[128px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[#1E2433] bg-[#0D1117]">
                        <VideoThumbnail src={video.thumbnail} compact />
                        <span className="relative flex size-[28px] items-center justify-center rounded-full bg-black/60 text-white">
                            <Play size={12} fill="currentColor" />
                        </span>
                    </div>
                    <div className="min-w-0">
                        <p title={video.title} className="line-clamp-2 text-[14px] leading-[20px] font-semibold text-white">{video.title}</p>
                        <p className="text-[12px] leading-[16px] text-[#9CA3AF]">ID: VID-{video.videoId.slice(-4)}</p>
                    </div>
                </div>
            </td>
            <td className={CELL}>
                <div className="flex items-center gap-2 text-[14px] leading-[20px] text-[#D1D5DB]">
                    <Avatar name={video.creatorName} src={video.creatorAvatar} className="size-[28px] text-[10px]" />
                    <span className="min-w-0 break-words">{video.creatorName}</span>
                </div>
            </td>
            <td className={`text-[14px] font-bold whitespace-nowrap ${CELL} ${REPORT_COLOR[video.priority]}`}>
                {video.reportCount} {video.reportCount === 1 ? "Report" : "Reports"}
            </td>
            <td className={CELL}>
                <p className="line-clamp-2 max-w-[180px] text-[12px] leading-[16px] text-[#9CA3AF] italic">&quot;{video.latestReason}&quot;</p>
            </td>
            <td className={CELL}>
                <span className={`inline-flex h-[22px] items-center rounded-[4px] px-2 text-[10px] font-bold tracking-[0.05em] whitespace-nowrap uppercase ${PRIORITY[video.priority].classes}`}>
                    {PRIORITY[video.priority].label}
                </span>
            </td>
            <td className={`text-right ${CELL}`}><Button size="sm" className="!h-[32px] !px-6" onClick={onReview}>Review</Button></td>
        </tr>
    );
}

function VideoRowSkeleton({ i }: { i: number }) {
    return (
        <tr className={ROW}>
            <td className={`h-[105px] ${CELL}`}>
                <div className="flex items-center gap-3">
                    <Skeleton className="h-[72px] w-[128px] shrink-0 rounded-[8px]" />
                    <div>
                        <Skeleton className={`h-[12px] ${["w-[150px]", "w-[178px]", "w-[132px]", "w-[164px]", "w-[142px]"][i]}`} />
                        <Skeleton className={`mt-[9px] h-[9px] ${["w-[66px]", "w-[74px]", "w-[62px]", "w-[70px]", "w-[64px]"][i]}`} />
                    </div>
                </div>
            </td>
            <td className={CELL}>
                <div className="flex items-center gap-2">
                    <Skeleton className="size-[28px] shrink-0 rounded-full" />
                    <Skeleton className={`h-[12px] ${["w-[84px]", "w-[72px]", "w-[92px]", "w-[78px]", "w-[66px]"][i]}`} />
                </div>
            </td>
            <td className={CELL}><Skeleton className="h-[12px] w-[70px]" /></td>
            <td className={CELL}>
                <Skeleton className="h-[9px] w-[153px]" />
                <Skeleton className={`mt-[7px] h-[9px] ${["w-[112px]", "w-[96px]", "w-[128px]", "w-[84px]", "w-[104px]"][i]}`} />
            </td>
            <td className={CELL}><Skeleton className="h-[22px] w-[72px] rounded-[4px]" /></td>
            <td className={CELL}><Skeleton className="ml-auto h-[32px] w-[90px] rounded-[8px]" /></td>
        </tr>
    );
}

function formatWait(minutes: number) {
    if (minutes < 120) return `${minutes}m`;
    return minutes < 2880 ? `${Math.round(minutes / 60)}h` : `${Math.round(minutes / 1440)}d`;
}

const signed = (n: number, unit = "") => `${n > 0 ? "+" : ""}${n}${unit}`;

export default function ContentPage() {
    const {
        stats, statsLoading, statsError, videos, total, tabCounts, loading, error, view, setFilter, setPage, pageSize,
        searchQuery, setSearchQuery, reload, approveVideo, rejectVideo, dismissReport,
    } = useContentModeration();
    const [reviewing, setReviewing] = useState<ModerationVideo | null>(null);

    const initial = !videos && !error;
    const refreshing = loading && !!videos;
    const statsInitial = statsLoading && !stats;

    const report = async (action: Promise<boolean>, failure: string, success?: string) => {
        const ok = await action;
        if (!ok) toast.error(failure);
        else if (success) toast.success(success);
        return ok;
    };

    if (reviewing) {
        return (
            <AdminLayout title="Content">
                <ReviewPanel
                    video={reviewing}
                    onClose={() => setReviewing(null)}
                    onApprove={() => report(approveVideo(reviewing.videoId), "Failed to approve video", "Video approved. Its reports are cleared.")}
                    onReject={(reason) => report(rejectVideo(reviewing.videoId, reason), "Failed to take down video", "Video taken down")}
                    onDismissReport={(id) => report(dismissReport(id), "Failed to dismiss report")}
                />
            </AdminLayout>
        );
    }

    return (
        <AdminLayout title="Content">
            <PageHeader title="Reported Content Moderation Queue" subtitle="Review and action community-reported videos across the platform.">
                <Button variant="secondary" busy={refreshing} icon={<RefreshCw size={15} />} onClick={reload}>Refresh</Button>
            </PageHeader>

            <ErrorBanner message={statsError} onRetry={reload} />
            <div className={`mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3 ${refreshingClass(statsLoading && !!stats)}`}>
                <StatCard label="Pending Reviews" loading={statsInitial} value={stats?.pendingReviews} delta={stats && signed(stats.pendingDelta, "%")} />
                <StatCard label="Reported Videos" loading={statsInitial} value={stats?.reportedVideos} delta={stats && signed(stats.reportedDelta)} />
                <StatCard label="Avg. Wait Time" loading={statsInitial} value={stats ? formatWait(stats.avgWaitMinutes) : undefined} delta={stats && signed(stats.avgWaitDelta, "%")} />
            </div>

            {/* Tabs */}
            <div className="mb-4 flex items-center gap-8 overflow-x-auto overflow-y-hidden border-b border-[#1E2433]">
                {TABS.map(({ key, label }) => (
                    <button
                        key={key}
                        type="button"
                        aria-pressed={view.tab === key}
                        onClick={() => setFilter({ tab: key })}
                        className={`flex h-[52px] shrink-0 cursor-pointer items-center gap-1.5 border-b-2 text-[14px] font-semibold transition-colors ${view.tab === key ? "border-blue-500 text-blue-400" : "border-transparent text-[#9CA3AF] hover:text-white"}`}
                    >
                        {label}
                        <span className="min-w-[26px] text-left">{tabCounts ? `(${tabCounts[key]})` : initial && <Skeleton className="h-[10px] w-[26px]" />}</span>
                    </button>
                ))}
                <Updating show={refreshing} />
            </div>

            {/* Search + Filter */}
            <div className="mb-8 flex gap-3">
                <label className="flex h-[48px] min-w-0 flex-1 items-center gap-3 rounded-[8px] border border-[#1E2433] bg-[#131B2E] px-4 text-[#6B7280] focus-within:border-blue-500">
                    <Search size={18} className="shrink-0" />
                    <input
                        type="search"
                        aria-label="Search reported content on this page"
                        placeholder="Search reported content..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full min-w-0 bg-transparent text-[14px] text-white placeholder-[#6B7280] outline-none"
                    />
                </label>
                <Dropdown
                    trigger={(props) => (
                        <Button {...props} variant="secondary" icon={<SlidersHorizontal size={16} />} className={`!h-[48px] ${view.priority ? "!border-blue-500 !text-blue-400" : ""}`}>
                            {view.priority ? PRIORITY[view.priority].label : "Filter"}
                        </Button>
                    )}
                >
                    {(close) => ([null, "critical", "elevated", "low-priority"] as const).map((priority) => (
                        <DropdownItem key={priority ?? "all"} active={view.priority === priority} onClick={() => { setFilter({ priority }); close(); }}>
                            {priority ? PRIORITY[priority].label : "All priorities"}
                        </DropdownItem>
                    ))}
                </Dropdown>
            </div>

            <ErrorBanner message={error} onRetry={reload} />

            {(initial || videos) && (
                <div className={CARD}>
                    <div className={refreshingClass(refreshing)}>
                        <DataTable columns={COLUMNS} minWidth={1100}>
                            {!videos ? (
                                [0, 1, 2, 3, 4].map((i) => <VideoRowSkeleton key={i} i={i} />)
                            ) : videos.length === 0 ? (
                                <EmptyRow colSpan={6}>
                                    {searchQuery.trim() || view.priority ? "No reported videos match your search or filter." : "All videos have been reviewed or no reports are pending."}
                                </EmptyRow>
                            ) : (
                                videos.map((video) => <VideoRow key={video.videoId} video={video} onReview={() => setReviewing(video)} />)
                            )}
                        </DataTable>
                    </div>
                    {!!videos?.length && !searchQuery.trim() && (
                        <Pagination
                            currentPage={view.page}
                            totalPages={Math.max(1, Math.ceil(total / pageSize))}
                            total={total}
                            pageSize={pageSize}
                            onPage={setPage}
                            loading={loading}
                            noun="reported videos"
                        />
                    )}
                </div>
            )}
        </AdminLayout>
    );
}
