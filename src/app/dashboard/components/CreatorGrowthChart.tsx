"use client";

import { refreshingClass, Updating } from "@/components/ui/LoadState";
import { Skeleton } from "@/components/ui/Skeleton";
import { toDate } from "@/lib/format";
import { DashboardRange, rangeStart } from "@/modules/dashboard/useDashboard";
import { SignupRecord } from "@/modules/creators/services/creators.service";

const PERIOD: Record<DashboardRange, string> = {
    live: "7 days",
    "24h": "24 hours",
    "7d": "7 days",
    "30d": "30 days",
};

interface Bucket {
    label: string;
    title: string;
    verified: number;
    pending: number;
}

function bucketSignups(signups: SignupRecord[], range: DashboardRange): Bucket[] {
    const hourly = range === "24h";
    const count = hourly ? 24 : range === "30d" ? 30 : 7;
    const start = rangeStart(range);
    const key = (d: Date) => `${d.toDateString()}${hourly ? d.getHours() : ""}`;
    const buckets = new Map<string, Bucket>();

    for (let i = 0; i < count; i++) {
        const d = new Date(start);
        if (hourly) d.setHours(d.getHours() + i);
        else d.setDate(d.getDate() + i);
        const day = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        const hour = d.toLocaleTimeString("en-US", { hour: "numeric" });
        buckets.set(key(d), {
            label: hourly ? (i % 4 === 0 ? hour : "") : range === "30d" ? (i % 5 === 0 ? day : "") : d.toLocaleDateString("en-US", { weekday: "short" }),
            title: hourly ? `${day}, ${hour}` : day,
            verified: 0,
            pending: 0,
        });
    }
    for (const s of signups) {
        const date = toDate(s.created_at);
        const bucket = date && buckets.get(key(date));
        if (!bucket) continue;
        if (s.invitation_status === "approved") bucket.verified++;
        if (s.invitation_status === "pending") bucket.pending++;
    }
    return [...buckets.values()];
}

function Bars({ buckets }: { buckets: Bucket[] }) {
    const max = Math.max(...buckets.map((b) => b.verified + b.pending), 1);
    const empty = buckets.every((b) => b.verified + b.pending === 0);

    return (
        <div className="relative flex h-[264px]">
            {empty && (
                <p className="absolute inset-0 flex items-center justify-center text-[13px] text-[#9CA3AF]">
                    No sign-ups in this period
                </p>
            )}
            {buckets.map((b) => (
                <div
                    key={b.title}
                    tabIndex={0}
                    role="img"
                    aria-label={`${b.title}: ${b.verified} verified, ${b.pending} pending`}
                    className="group relative flex min-w-0 flex-1 flex-col items-center outline-none"
                >
                    <div className="flex w-full flex-1 flex-col justify-end gap-[2px] px-[12%]">
                        {b.pending > 0 && (
                            <div className="w-full rounded-t-[4px] bg-[#475569] group-hover:brightness-125" style={{ height: `${(b.pending / max) * 88}%` }} />
                        )}
                        {b.verified > 0 && (
                            <div className={`w-full bg-blue-600 group-hover:brightness-125 ${b.pending ? "" : "rounded-t-[4px]"}`} style={{ height: `${(b.verified / max) * 88}%` }} />
                        )}
                    </div>
                    <span className="mt-[9px] h-[15px] text-[10px] leading-[15px] whitespace-nowrap text-[#9CA3AF]">{b.label}</span>
                    <span className="pointer-events-none absolute top-0 left-1/2 z-10 hidden -translate-x-1/2 rounded-[6px] border border-[#2E3A4E] bg-[#0D1117] px-2.5 py-1.5 text-[11px] whitespace-nowrap text-[#D1D5DB] group-hover:block group-focus-visible:block">
                        <span className="font-semibold text-white">{b.title}</span>
                        <br />
                        {b.verified} verified · {b.pending} pending
                    </span>
                </div>
            ))}
        </div>
    );
}

function ChartSkeleton() {
    return (
        <div className="relative h-[264px]">
            <div className="absolute inset-x-0 top-0 flex h-[240px] flex-col justify-between">
                {[0, 1, 2, 3].map((i) => <div key={i} className="border-t border-dashed border-[#1E2433]" />)}
            </div>
            <Skeleton
                strong
                className="absolute inset-x-0 top-[40px] h-[200px]"
                style={{
                    borderRadius: 0,
                    clipPath: "polygon(0 70%, 10% 52%, 22% 60%, 36% 28%, 50% 42%, 64% 14%, 78% 34%, 90% 8%, 100% 22%, 100% 100%, 0 100%)",
                }}
            />
            <div className="absolute inset-x-0 bottom-0 flex justify-between">
                {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-[9px] w-[28px]" />)}
            </div>
        </div>
    );
}

export default function CreatorGrowthChart({ signups, range, refreshing }: {
    /** Null until the first load. */
    signups: SignupRecord[] | null;
    range: DashboardRange;
    refreshing: boolean;
}) {
    return (
        <div className="min-w-0 rounded-[12px] border border-[#1E2433] bg-[#131B2E] p-4 sm:p-6">
            <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h3 className="flex items-center gap-3 text-[16px] leading-[24px] font-bold text-white">
                        Platform Growth
                        <Updating show={refreshing} />
                    </h3>
                    <p className="text-[12px] leading-[16px] text-[#9CA3AF]">New creator sign-ups over the last {PERIOD[range]}</p>
                </div>
                <div className="flex items-center gap-4 pt-3 text-[10px] leading-[15px] font-semibold text-[#9CA3AF]">
                    <span className="flex items-center gap-1.5"><span className="size-[8px] rounded-full bg-blue-600" />Verified</span>
                    <span className="flex items-center gap-1.5"><span className="size-[8px] rounded-full bg-[#475569]" />Pending</span>
                </div>
            </div>
            {signups ? (
                <div className={refreshingClass(refreshing)}><Bars buckets={bucketSignups(signups, range)} /></div>
            ) : (
                <ChartSkeleton />
            )}
        </div>
    );
}
