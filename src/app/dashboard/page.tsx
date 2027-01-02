"use client";

import { useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import DataTable, { CARD, EmptyRow } from "@/components/admin/DataTable";
import PageHeader from "@/components/admin/PageHeader";
import StatCard from "@/components/admin/StatCard";
import { SignupRow, SignupRowSkeleton } from "@/components/creator/creatorrow";
import { Button } from "@/components/ui/Button";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { ErrorBanner, refreshingClass } from "@/components/ui/LoadState";
import { SkeletonButton } from "@/components/ui/Skeleton";
import { comingSoon } from "@/lib/comingSoon";
import { downloadCsv } from "@/lib/csv";
import { formatCompact, formatDate, formatMoney } from "@/lib/format";
import { DashboardData, DashboardRange, rangeStart, useDashboard } from "@/modules/dashboard/useDashboard";
import CreatorGrowthChart from "./components/CreatorGrowthChart";

const RANGES: { key: DashboardRange; label: string }[] = [
    { key: "live", label: "Live" },
    { key: "24h", label: "24h" },
    { key: "7d", label: "7d" },
    { key: "30d", label: "30d" },
];

// Placeholder values: health monitoring is not part of this release.
const SYSTEM_HEALTH = [
    { label: "Encoding API", status: "99.9%", bar: "bg-emerald-500 w-full", text: "text-emerald-400" },
    { label: "Storage Nodes", status: "Normal", bar: "bg-emerald-500 w-[82%]", text: "text-emerald-400" },
    { label: "Payment Gateway", status: "Slight Latency", bar: "bg-amber-500 w-[45%]", text: "text-amber-400" },
];

const COLUMNS = [
    { label: "Creator", width: "w-[31%]" },
    { label: "Join Date", width: "w-[18%]" },
    { label: "Category", width: "w-[22%]" },
    { label: "Status", width: "w-[13%]", align: "center" as const },
    { label: "Action", width: "w-[16%]", align: "right" as const },
];

function exportReport({ range, stats, revenue, revenueTrend, recentSignups }: DashboardData) {
    downloadCsv("dashboard-report", [
        ["Metric", "Value", "Change (%)"],
        ["Total Creators", stats.totalCreators, stats.trends.creators?.toFixed(1)],
        ["Total Viewers", stats.totalViewers, stats.trends.viewers?.toFixed(1)],
        ["Gross Revenue (USD)", Number(revenue.gross.toFixed(2)), revenueTrend?.toFixed(1)],
        ["Platform Fee (USD)", Number(revenue.platformFee.toFixed(2))],
        ["Creator Earnings (USD)", Number(revenue.creatorEarnings.toFixed(2))],
        ["Pending Approvals", stats.pendingApprovals],
        ["Change period", range === "live" ? "7d" : range],
        [],
        ["Recent sign-up", "Email", "Join Date", "Category", "Status"],
        ...recentSignups.map((c) => [
            c.name || c.handle, c.email, formatDate(c.created_at), c.categories?.[0]?.label, c.invitation_status,
        ]),
    ]);
}

export default function DashboardPage() {
    const [range, setRange] = useState<DashboardRange>("live");
    const { data, loading, error, refresh, updateSignup } = useDashboard(range);
    const initial = !data && !error;
    const refreshing = loading && !!data;
    const stats = data?.stats;

    return (
        <AdminLayout title="Admin Dashboard" dateRange={<DateRangePicker value={{ from: rangeStart(range), to: new Date() }} />}>
            <PageHeader title="Dashboard Overview" subtitle="Real-time platform performance and creator health.">
                <div role="group" aria-label="Time range" className="flex h-[44px] items-center gap-2 rounded-[8px] border border-[#1E2433] bg-[#131B2E] px-2">
                    {RANGES.map(({ key, label }) => (
                        <button
                            key={key}
                            type="button"
                            aria-pressed={range === key}
                            onClick={() => setRange(key)}
                            className={`h-[28px] cursor-pointer rounded-[6px] px-3 text-[12px] font-semibold transition-colors ${range === key ? "bg-blue-600 text-white" : "text-[#9CA3AF] hover:text-white"}`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                {initial ? (
                    <SkeletonButton className="h-[44px] w-[158px]" label="w-[92px]" />
                ) : (
                    <Button className="w-[158px]" icon={<Download size={16} />} disabled={!data} onClick={() => data && exportReport(data)}>Export Report</Button>
                )}
            </PageHeader>

            <ErrorBanner message={error} onRetry={refresh} />

            {(initial || stats) && (
                <div className={`mb-8 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4 xl:gap-6 ${refreshingClass(refreshing)}`}>
                    <StatCard label="Total Creators" loading={initial} value={stats?.totalCreators.toLocaleString("en-US") ?? ""} trend={stats?.trends.creators} />
                    <StatCard label="Total Viewers" loading={initial} skeletonWidth="w-[80px]" value={stats ? formatCompact(stats.totalViewers) : ""} trend={stats?.trends.viewers} />
                    <StatCard
                        label="Total Revenue"
                        loading={initial}
                        skeletonWidth="w-[104px]"
                        value={data ? formatMoney(data.revenue.gross) : ""}
                        trend={data?.revenueTrend}
                        footer={data ? `Platform fee ${formatMoney(data.revenue.platformFee)} · Creators ${formatMoney(data.revenue.creatorEarnings)}` : ""}
                    />
                    <StatCard
                        label="Pending Approvals"
                        loading={initial}
                        skeletonWidth="w-[72px]"
                        value={stats?.pendingApprovals.toLocaleString("en-US") ?? ""}
                        note={!!stats?.pendingApprovals && (
                            <Link href="/creators" className="text-[12px] font-semibold text-amber-400 hover:text-amber-300">Action Required</Link>
                        )}
                    />
                </div>
            )}

            <div className="mb-8 grid grid-cols-1 gap-6 xl:grid-cols-[739fr_357fr]">
                {(initial || data) && (
                    <CreatorGrowthChart signups={data?.signups ?? null} range={data?.range ?? range} refreshing={refreshing} />
                )}
                <div className="flex min-w-0 flex-col rounded-[12px] border border-[#1E2433] bg-[#131B2E] p-4 sm:p-6">
                    <h3 className="mb-6 text-[16px] leading-[24px] font-bold text-white">System Health</h3>
                    <div className="space-y-6">
                        {SYSTEM_HEALTH.map(({ label, status, bar, text }) => (
                            <div key={label}>
                                <div className="mb-2 flex justify-between text-[12px] leading-[16px] font-semibold tracking-[0.02em] uppercase">
                                    <span className="text-[#9CA3AF]">{label}</span>
                                    <span className={text}>{status}</span>
                                </div>
                                <div className="h-[6px] overflow-hidden rounded-full bg-[#1E2433]">
                                    <div className={`h-full rounded-full ${bar}`} />
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="mt-auto pt-6">
                        <button type="button" onClick={comingSoon} className="w-full cursor-pointer border-t border-[#1E2433] pt-6 text-center text-[12px] font-semibold text-blue-400 hover:text-blue-300">
                            View Detailed Metrics
                        </button>
                    </div>
                </div>
            </div>

            {(initial || data) && (
                <div className={CARD}>
                    <div className="flex min-h-[77px] items-center justify-between gap-4 border-b border-[#1E2433] px-4 sm:px-6">
                        <h3 className="text-[16px] font-bold text-white">Recent Creator Sign-ups</h3>
                        <Link href="/creators" className="shrink-0 text-[12px] font-semibold text-blue-400 hover:text-blue-300">View All Creators</Link>
                    </div>
                    <div className={refreshingClass(refreshing)}>
                        <DataTable columns={COLUMNS} minWidth={900}>
                            {!data ? (
                                [0, 1, 2, 3, 4].map((i) => <SignupRowSkeleton key={i} i={i} />)
                            ) : data.recentSignups.length === 0 ? (
                                <EmptyRow colSpan={5}>No recent sign-ups</EmptyRow>
                            ) : (
                                data.recentSignups.map((creator) => (
                                    <SignupRow key={creator.id} creator={creator} onStatusUpdated={(id, invitation_status) => updateSignup(id, { invitation_status })} />
                                ))
                            )}
                        </DataTable>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
