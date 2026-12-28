"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, EyeOff, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import PremiumVideoPlayer from "@/components/video/PremiumVideoPlayer";
import { VideoThumbnail } from "@/components/video/VideoThumbnail";
import { formatCompact, formatDate, getInitials } from "@/lib/format";
import { ModerationPriority, ModerationVideo } from "@/modules/content/services/content.service";
import { getVideoAccessUrl } from "@/modules/content/services/videoAccess.service";

interface Props {
    video: ModerationVideo;
    onClose: () => void;
    onApprove: () => Promise<boolean>;
    onReject: (reason: string) => Promise<boolean>;
    onDismissReport: (reportId: string) => Promise<boolean>;
}

export const PRIORITY: Record<ModerationPriority, { label: string; classes: string }> = {
    critical: { label: "Critical", classes: "bg-red-500/15 text-red-400" },
    elevated: { label: "Elevated", classes: "bg-amber-500/15 text-amber-400" },
    "low-priority": { label: "Low priority", classes: "bg-[#1E2433] text-[#9CA3AF]" },
};

const MONETIZATION: Record<string, string> = { pay_per_view: "Pay Per View", subscription: "Subscription", free: "Free" };

const TEXTAREA = "block h-[96px] w-full resize-none rounded-[8px] border border-[#1E2433] bg-[#0D1117] px-3 py-3 text-[14px] leading-[20px] text-white placeholder-[#6B7280] outline-none focus:border-blue-500";
const LABEL = "text-[12px] leading-[16px] font-semibold tracking-[0.02em] text-[#D1D5DB] uppercase";
const TAG = "rounded-[4px] px-1.5 text-[10px] leading-[20px] font-semibold whitespace-nowrap uppercase";

type Action = "approve" | "reject" | "shadowban" | "takedown";

export default function ReviewPanel({ video, onClose, onApprove, onReject, onDismissReport }: Props) {
    const [rejectionReason, setRejectionReason] = useState("");
    const [adminNote, setAdminNote] = useState("");
    const [busy, setBusy] = useState<Action | null>(null);
    const [dismissingId, setDismissingId] = useState<string | null>(null);
    const [reports, setReports] = useState(video.reports);

    const run = async (action: Action) => {
        if (busy) return;
        // Every action but approve hides the video from viewers.
        if (action !== "approve" && !window.confirm(`Hide "${video.title}" from viewers and close its reports?`)) return;
        setBusy(action);
        const ok = action === "approve" ? await onApprove() : await onReject(rejectionReason);
        if (ok) onClose();
        else setBusy(null);
    };

    // Shortcuts: S = shadowban, T = take down, Escape = back to the queue.
    const runRef = useRef(run);
    runRef.current = run;
    const closeRef = useRef(onClose);
    closeRef.current = onClose;
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const typing = (e.target as HTMLElement).closest?.("input, textarea, select");
            // Full screen shows only the video, so its reviewer can't see what they'd be actioning.
            if (document.fullscreenElement || typing || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
            if (e.key === "Escape") closeRef.current();
            if (e.key.toLowerCase() === "s") runRef.current("shadowban");
            if (e.key.toLowerCase() === "t") runRef.current("takedown");
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    const dismiss = async (reportId: string) => {
        setDismissingId(reportId);
        const ok = await onDismissReport(reportId);
        setDismissingId(null);
        if (!ok) return;
        const remaining = reports.filter((r) => r.id !== reportId);
        setReports(remaining);
        if (remaining.length === 0) onClose();
    };

    return (
        <>
            <button type="button" onClick={onClose} className="mb-4 inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#9CA3AF] hover:text-white">
                <ArrowLeft size={15} />
                Back to queue
            </button>

            <div className="grid overflow-hidden rounded-[12px] border border-[#1E2433] bg-[#131B2E] xl:grid-cols-[570fr_548fr]">
                {/* Video */}
                <section className="min-w-0 border-b border-[#1E2433] bg-[#0D1117]/40 xl:border-r xl:border-b-0">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2433] px-4 py-6 sm:px-6">
                        <h2 className="text-[24px] leading-[30px] font-bold text-white">Review Video</h2>
                        <div className="flex gap-3">
                            <Button variant="secondary" className="!border-red-500/40 !text-red-400 hover:!bg-red-500/10" icon={<X size={16} />} busy={busy === "reject"} disabled={!!busy} onClick={() => run("reject")}>Reject</Button>
                            <Button variant="success" icon={<Check size={16} />} busy={busy === "approve"} disabled={!!busy} onClick={() => run("approve")}>Approve</Button>
                        </div>
                    </div>

                    <div className="p-4 sm:p-12 sm:pb-8">
                        {video.path ? (
                            <PremiumVideoPlayer
                                loadUrl={(signal) => getVideoAccessUrl(video.videoId, video.path, signal)}
                                thumbnail={video.thumbnail}
                                title={video.title}
                                duration={video.duration}
                            />
                        ) : (
                            <div className="relative aspect-video w-full overflow-hidden rounded-[12px] border border-[#1E2433]">
                                <VideoThumbnail src={video.thumbnail} />
                                <p className="absolute inset-0 flex items-center justify-center bg-black/70 p-4 text-center text-[13px] font-medium text-white">The video file couldn&apos;t be found.</p>
                            </div>
                        )}

                        <p className="mt-4 text-[16px] font-semibold break-words text-white">{video.title}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-[14px] text-[#9CA3AF]">
                            <span className="rounded-[8px] border border-[#1E2433] bg-[#131B2E] px-3 py-1.5 font-mono text-[12px]">vid_{video.videoId.slice(-6)}</span>
                            <span className="size-[4px] rounded-full bg-[#4B5563]" />
                            <span>@{video.creatorHandle || video.creatorName}</span>
                            <span className="size-[4px] rounded-full bg-[#4B5563]" />
                            <span>{formatCompact(video.views)} views</span>
                        </div>

                        <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                            {[
                                ["Uploaded", formatDate(video.uploadedAt)],
                                ["Category", video.category],
                                ["Monetization", MONETIZATION[video.monetization] ?? "Active"],
                            ].map(([label, value]) => (
                                <div key={label} className="rounded-[8px] border border-[#1E2433] bg-[#131B2E] px-3 py-4">
                                    <dt className="text-[10px] leading-[15px] font-semibold text-[#9CA3AF] uppercase">{label}</dt>
                                    <dd className="text-[14px] leading-[20px] font-semibold text-white">{value}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </section>

                {/* Reports */}
                <section className="flex min-w-0 flex-col">
                    <div className="flex h-[77px] items-center justify-between gap-3 border-b border-[#1E2433] px-4 sm:px-6">
                        <h3 className="text-[18px] font-bold text-white">Viewer Reports ({reports.length})</h3>
                        <span className={`rounded-[4px] px-2 text-[12px] leading-[24px] font-bold ${PRIORITY[video.priority].classes}`}>
                            {video.priority === "critical" ? "High Priority" : PRIORITY[video.priority].label}
                        </span>
                    </div>

                    <ul className="max-h-[480px] flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
                        {reports.map((report) => (
                            <li key={report.id} className="rounded-[8px] border border-[#1E2433] bg-[#0D1117]/60 p-4">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="flex min-w-0 items-center gap-2 text-[14px] font-semibold text-white">
                                        <span className="flex size-[24px] shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-[10px] font-bold text-blue-400">{getInitials(report.reporterName)}</span>
                                        <span className="truncate">{report.reporterHandle || report.reporterName}</span>
                                    </span>
                                    <button
                                        type="button"
                                        disabled={!!dismissingId || !!busy}
                                        onClick={() => dismiss(report.id)}
                                        className="shrink-0 cursor-pointer text-[10px] font-bold tracking-[0.03em] text-[#9CA3AF] uppercase hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {dismissingId === report.id ? "Dismissing…" : "Dismiss Report"}
                                    </button>
                                </div>
                                <p className="mt-2 text-[12px] leading-[16px] font-semibold text-red-400">Reason: {report.reason}</p>
                                {report.description && <p className="mt-1 text-[14px] leading-[23px] text-[#9CA3AF]">&quot;{report.description}&quot;</p>}
                            </li>
                        ))}
                    </ul>

                    <div className="space-y-4 border-t border-[#1E2433] bg-[#0D1117]/40 p-4 sm:p-6">
                        <div>
                            <div className="mb-2 flex items-center justify-between gap-2">
                                <label htmlFor="rejection-reason" className={LABEL}>Rejection Reason (Public)</label>
                                <span className={`${TAG} bg-blue-600/15 text-blue-400`}>Visible to Creator</span>
                            </div>
                            <textarea id="rejection-reason" value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} placeholder="Enter the reason for rejection..." className={TEXTAREA} />
                        </div>

                        {/* Placeholder: notes are not stored in this release */}
                        <div className="rounded-[8px] border border-amber-500/20 bg-amber-500/5 p-4">
                            <div className="mb-2 flex items-center justify-between gap-2">
                                <label htmlFor="admin-note" className={LABEL}>Internal Admin Note (Private)</label>
                                <span className={`${TAG} bg-amber-500/15 text-amber-400`}>Team Only</span>
                            </div>
                            <textarea id="admin-note" value={adminNote} onChange={(e) => setAdminNote(e.target.value)} placeholder="Add notes for other moderators..." className={TEXTAREA} />
                            <p className="mt-2 text-[10px] leading-[15px] text-[#9CA3AF]">This note is only visible to other administrators.</p>
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <Button variant="secondary" className="!h-[48px]" icon={<EyeOff size={16} />} busy={busy === "shadowban"} disabled={!!busy} onClick={() => run("shadowban")}>
                                Shadowban <kbd className="ml-auto font-mono text-[10px] opacity-60">[S]</kbd>
                            </Button>
                            <Button variant="danger" className="!h-[48px]" icon={<Trash2 size={16} />} busy={busy === "takedown"} disabled={!!busy} onClick={() => run("takedown")}>
                                Take Down <kbd className="ml-auto font-mono text-[10px] opacity-60">[T]</kbd>
                            </Button>
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
}
