"use client";

import { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import AdminLayout from "@/components/admin/AdminLayout";
import DataTable, { CARD, CELL, EmptyRow, ROW } from "@/components/admin/DataTable";
import PageHeader from "@/components/admin/PageHeader";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { ErrorBanner } from "@/components/ui/LoadState";
import { Skeleton } from "@/components/ui/Skeleton";
import { ALL_TIME, DateRange } from "@/lib/dateRange";
import { formatCompact, formatMoney } from "@/lib/format";
import { useRevenue } from "@/modules/revenue/hooks/useRevenue";
import { Sale } from "@/modules/revenue/normalize";
import { computeRevenueStats, CreatorRevenue, revenueByCreator, RevenueStats } from "@/modules/revenue/services/revenue.service";
import { creatorLabel } from "./components/saleLabels";
import Transactions, { StatusFilter } from "./components/Transactions";

const PANEL = "min-w-0 rounded-[12px] border border-[#1E2433] bg-[#131B2E] p-4 sm:p-6";

/** Stats for each of the last six calendar months, oldest first. */
function lastSixMonths(sales: Sale[]) {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
        const from = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
        const to = new Date(now.getFullYear(), now.getMonth() - 4 + i, 0, 23, 59, 59, 999);
        return {
            label: from.toLocaleDateString("en-US", { month: "short", year: "numeric" }),
            stats: computeRevenueStats(sales, { from, to }),
        };
    });
}

// ── Stat card ──────────────────────────────────────────────────────────────

function RevenueStatCard({ label, value, months, format, skeletonWidth }: {
    label: string;
    value?: string;
    /** Six monthly values for the bars; undefined while loading. */
    months?: { label: string; value: number }[];
    format: (n: number) => string;
    skeletonWidth: string;
}) {
    const max = Math.max(...(months ?? []).map((m) => m.value), 1);
    // Last full month against the one before it: this month is still filling up.
    const [before, last] = [months?.[3].value ?? 0, months?.[4].value ?? 0];
    const trend = before > 0 ? ((last - before) / before) * 100 : null;

    return (
        <div className={PANEL}>
            <div className="flex h-[20px] items-center justify-between gap-2">
                <p className="truncate text-[14px] font-medium text-[#9CA3AF]">{label}</p>
                {trend !== null && (
                    <span
                        title={`${months![4].label} compared with ${months![3].label}`}
                        className={`shrink-0 rounded-[4px] px-2 text-[12px] leading-[20px] font-bold ${trend >= 0 ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}
                    >
                        {trend >= 0 ? "+" : ""}{trend.toFixed(1)}%
                    </span>
                )}
            </div>
            <div className="mt-4 flex h-[36px] items-center">
                {value === undefined
                    ? <Skeleton strong className={`h-[30px] rounded-[8px] ${skeletonWidth}`} />
                    : <p className="truncate text-[28px] leading-[36px] font-bold tracking-tight text-white sm:text-[30px]">{value}</p>}
            </div>
            <div className="mt-4 flex h-[32px] items-end gap-[4px]">
                {months
                    ? months.map((m, i) => (
                        <div
                            key={m.label}
                            title={`${m.label}: ${format(m.value)}`}
                            className={`flex-1 rounded-t-[2px] ${i === 5 ? "bg-blue-600" : "bg-blue-600/30"}`}
                            style={{ height: `${Math.max(6, (m.value / max) * 100)}%` }}
                        />
                    ))
                    : [50, 75, 66, 100, 81, 60].map((h, i) => (
                        <Skeleton key={i} strong className="flex-1 rounded-none" style={{ height: `${h}%` }} />
                    ))}
            </div>
        </div>
    );
}

// ── Revenue distribution ───────────────────────────────────────────────────

const RADIUS = 68;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function Distribution({ stats }: { stats?: RevenueStats }) {
    const total = stats?.gross ?? 0;
    const segments = [
        { label: "New subscriptions", value: stats?.byType.subscription ?? 0, color: "#3B82F6" },
        { label: "Renewals", value: stats?.byType.subscription_renewal ?? 0, color: "#8B5CF6" },
        { label: "Pay-per-view", value: stats?.byType.pay_per_view ?? 0, color: "#F59E0B" },
    ].map((s) => ({ ...s, share: total > 0 ? s.value / total : 0 }));

    return (
        <div className={PANEL}>
            <h3 className="text-[16px] leading-[24px] font-bold text-white">Revenue Distribution</h3>
            <div className="flex min-h-[230px] flex-wrap items-center justify-around gap-8 pt-4">
                {stats ? (
                    <div className="relative size-[160px] shrink-0">
                        <svg viewBox="0 0 160 160" aria-hidden className="size-full -rotate-90">
                            <circle cx="80" cy="80" r={RADIUS} fill="none" stroke="#1E2433" strokeWidth="20" />
                            {segments.map((s, i) => s.share > 0 && (
                                <circle
                                    key={s.label}
                                    cx="80" cy="80" r={RADIUS} fill="none" stroke={s.color} strokeWidth="20"
                                    strokeDasharray={`${s.share * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                                    strokeDashoffset={-segments.slice(0, i).reduce((sum, p) => sum + p.share, 0) * CIRCUMFERENCE}
                                />
                            ))}
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-[12px] leading-[16px] text-[#9CA3AF]">Total</span>
                            <span className="text-[20px] leading-[28px] font-bold text-white">${formatCompact(Math.round(total))}</span>
                        </div>
                    </div>
                ) : (
                    <Skeleton strong className="size-[160px] shrink-0 rounded-full" style={{ mask: "radial-gradient(circle, transparent 57px, #000 58px)" }} />
                )}
                <ul className="space-y-3">
                    {segments.map((s) => (
                        <li key={s.label} className="flex h-[20px] items-center gap-3 text-[14px]">
                            <span className="size-[12px] rounded-full" style={{ background: s.color }} />
                            <span className="text-[#9CA3AF]">{s.label}</span>
                            {stats
                                ? <span className="font-bold text-white">{Math.round(s.share * 100)}%</span>
                                : <Skeleton strong className="h-[12px] w-[30px]" />}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

// ── Commission breakdown ───────────────────────────────────────────────────

/** Cost estimates, not recorded data: Stripe's standard card pricing and an assumed affiliate share. */
const ESTIMATES = { stripePercent: 2.9, stripeCentsPerSale: 30, affiliatePercent: 1.5 };

function CommissionBreakdown({ sales }: { sales: Sale[] | null }) {
    const [year, setYear] = useState<number | null>(null);
    const years = [...new Set([new Date().getFullYear(), ...(sales ?? []).flatMap((r) => (r.date ? [r.date.getFullYear()] : []))])].sort((a, b) => b - a);
    const stats = sales && computeRevenueStats(
        sales,
        year ? { from: new Date(year, 0, 1), to: new Date(year, 11, 31, 23, 59, 59, 999) } : ALL_TIME
    );

    const gross = stats?.gross ?? 0;
    const fees = stats?.platformFee ?? 0;
    const processing = (gross * ESTIMATES.stripePercent + (stats?.sales ?? 0) * ESTIMATES.stripeCentsPerSale) / 100;
    const affiliates = gross * (ESTIMATES.affiliatePercent / 100);
    const profit = fees - processing - affiliates;

    return (
        <div className={PANEL}>
            <div className="mb-6 flex h-[36px] items-center justify-between gap-3">
                <h3 className="text-[16px] font-bold text-white">Commission Breakdown</h3>
                <select
                    aria-label="Year"
                    value={year ?? ""}
                    onChange={(e) => setYear(Number(e.target.value) || null)}
                    className="h-[36px] cursor-pointer rounded-[8px] border border-[#1E2433] bg-[#0D1117] px-2 text-[14px] text-white outline-none focus:border-blue-500"
                >
                    <option value="">All years</option>
                    {years.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
            </div>
            <div className="space-y-6">
                {[
                    { label: "Gross Platform Fees", amount: fees, color: "#3B82F6" },
                    { label: "Payment Processing (Stripe, est.)", amount: processing, color: "#EF4444" },
                    { label: "Affiliate Payouts (est.)", amount: affiliates, color: "#F59E0B" },
                ].map((item, i) => (
                    <div key={item.label}>
                        <div className="mb-2 flex h-[20px] items-center justify-between gap-3 text-[14px]">
                            <span className="text-[#9CA3AF]">{item.label}</span>
                            {stats
                                ? <span className="font-semibold text-white">{formatMoney(item.amount)}</span>
                                : <Skeleton strong className={`h-[12px] ${["w-[72px]", "w-[62px]", "w-[56px]"][i]}`} />}
                        </div>
                        {stats ? (
                            <div className="h-[8px] overflow-hidden rounded-full bg-[#1E2433]">
                                <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${fees > 0 ? Math.min(100, (item.amount / fees) * 100) : 0}%`, background: item.color }} />
                            </div>
                        ) : (
                            <Skeleton strong className="h-[8px] w-full rounded-full" />
                        )}
                    </div>
                ))}
            </div>
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#1E2433] pt-4">
                <span className="text-[14px] font-semibold text-white">Net Platform Profit (est.)</span>
                <span className="flex h-[28px] items-center text-[20px] font-bold">
                    {stats
                        ? <span className={profit >= 0 ? "text-emerald-400" : "text-red-400"}>{formatMoney(profit)}</span>
                        : <Skeleton strong className="h-[20px] w-[112px]" />}
                </span>
            </div>
        </div>
    );
}

// ── Revenue by creator ─────────────────────────────────────────────────────

const CREATOR_COLUMNS = [
    { label: "Creator", width: "w-[34%]" },
    { label: "Sales", width: "w-[12%]", align: "right" as const },
    { label: "Gross", width: "w-[18%]", align: "right" as const },
    { label: "Platform fee", width: "w-[18%]", align: "right" as const },
    { label: "Creator earnings", width: "w-[18%]", align: "right" as const },
];
const TOP_CREATORS = 5;

function CreatorTable({ rows }: { rows?: CreatorRevenue[] }) {
    const [showAll, setShowAll] = useState(false);
    const number = `text-right text-[14px] whitespace-nowrap tabular-nums ${CELL}`;
    return (
        <div className={`mb-8 ${CARD}`}>
            <div className="flex min-h-[69px] items-center justify-between gap-3 border-b border-[#1E2433] px-4 sm:px-6">
                <h3 className="text-[16px] font-bold text-white">Revenue by Creator</h3>
                {rows && rows.length > TOP_CREATORS && (
                    <button type="button" onClick={() => setShowAll(!showAll)} className="cursor-pointer text-[12px] font-semibold text-blue-400 hover:text-blue-300">
                        {showAll ? `Show top ${TOP_CREATORS}` : `Show all ${rows.length}`}
                    </button>
                )}
            </div>
            <DataTable columns={CREATOR_COLUMNS} minWidth={820}>
                {!rows ? (
                    [0, 1, 2].map((i) => (
                        <tr key={i} className={ROW}>
                            <td className={`h-[56px] ${CELL}`}><Skeleton className={`h-[12px] ${["w-[140px]", "w-[112px]", "w-[126px]"][i]}`} /></td>
                            {["w-[20px]", "w-[70px]", "w-[56px]", "w-[64px]"].map((w) => <td key={w} className={CELL}><Skeleton className={`ml-auto h-[12px] ${w}`} /></td>)}
                        </tr>
                    ))
                ) : rows.length === 0 ? (
                    <EmptyRow colSpan={5}>No paid sales in this period.</EmptyRow>
                ) : (
                    (showAll ? rows : rows.slice(0, TOP_CREATORS)).map((c) => (
                        <tr key={c.creatorId} className={ROW}>
                            <td className={`h-[56px] ${CELL}`}><p title={creatorLabel(c)} className="truncate text-[14px] font-medium text-white">{creatorLabel(c)}</p></td>
                            <td className={`text-[#D1D5DB] ${number}`}>{c.sales}</td>
                            <td className={`font-semibold text-white ${number}`}>{formatMoney(c.gross)}</td>
                            <td className={`text-[#9CA3AF] ${number}`}>{formatMoney(c.platformFee)}</td>
                            <td className={`text-[#D1D5DB] ${number}`}>{formatMoney(c.creatorEarnings)}</td>
                        </tr>
                    ))
                )}
            </DataTable>
        </div>
    );
}

/** Says so when the totals can't include everything, instead of quietly showing less. */
function DataNotice({ stats }: { stats?: RevenueStats }) {
    if (!stats?.missingAmount && !stats?.missingFee) return null;
    const count = (n: number) => `${n} paid ${n === 1 ? "sale" : "sales"}`;
    return (
        <div role="status" className="mb-6 flex items-start gap-2 rounded-[8px] border border-amber-500/30 bg-amber-500/10 p-3 text-[13px] leading-[18px] text-amber-300">
            <AlertTriangle size={15} className="mt-[1px] shrink-0" />
            <div className="space-y-1">
                {stats.missingAmount > 0 && <p>{count(stats.missingAmount)} without a recorded amount. These totals don&apos;t include that money.</p>}
                {stats.missingFee > 0 && (
                    <p>
                        {count(stats.missingFee)} without a saved fee, and no platform fee is set, so fees and earnings are too low.{" "}
                        <Link href="/settings" className="font-semibold underline">Set the fee</Link>
                    </p>
                )}
            </div>
        </div>
    );
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function RevenuePage() {
    const [range, setRange] = useState<DateRange>(ALL_TIME);
    const [status, setStatus] = useState<StatusFilter>("paid");
    const revenue = useRevenue(status !== "paid");
    const { sales, error, load } = revenue.paid;

    const stats = useMemo(() => (sales ? computeRevenueStats(sales, range) : undefined), [sales, range]);
    const creators = useMemo(() => (sales ? revenueByCreator(sales, range) : undefined), [sales, range]);
    const months = useMemo(() => (sales ? lastSixMonths(sales) : undefined), [sales]);
    const monthly = (pick: (s: RevenueStats) => number) => months?.map((m) => ({ label: m.label, value: pick(m.stats) }));

    return (
        <AdminLayout title="Revenue" dateRange={<DateRangePicker value={range} onChange={setRange} />}>
            <PageHeader title="Platform Revenue Reports" />

            <ErrorBanner message={error} onRetry={load} />
            <DataNotice stats={stats} />
            {(sales || !error) && (
                <>
                    <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-6">
                        <RevenueStatCard label="Total Gross Revenue" skeletonWidth="w-[104px]" format={formatMoney} value={stats && formatMoney(stats.gross)} months={monthly((s) => s.gross)} />
                        <RevenueStatCard label="Platform Fee" skeletonWidth="w-[96px]" format={formatMoney} value={stats && formatMoney(stats.platformFee)} months={monthly((s) => s.platformFee)} />
                        <RevenueStatCard label="Creator Earnings" skeletonWidth="w-[100px]" format={formatMoney} value={stats && formatMoney(stats.creatorEarnings)} months={monthly((s) => s.creatorEarnings)} />
                        <RevenueStatCard label="Active Monetizing Creators" skeletonWidth="w-[72px]" format={String} value={stats?.activeCreators.toLocaleString("en-US")} months={monthly((s) => s.activeCreators)} />
                    </div>
                    <div className="mb-8 grid grid-cols-1 gap-6 xl:grid-cols-2">
                        <Distribution stats={stats} />
                        <CommissionBreakdown sales={sales} />
                    </div>
                    <CreatorTable rows={creators} />
                </>
            )}

            <Transactions revenue={revenue} range={range} status={status} onStatus={setStatus} />
        </AdminLayout>
    );
}
