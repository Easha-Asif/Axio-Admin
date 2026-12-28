"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Copy, Download, ListFilter } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import DataTable, { CARD, CELL, EmptyRow, ROW } from "@/components/admin/DataTable";
import PageHeader from "@/components/admin/PageHeader";
import Pagination from "@/components/admin/Pagination";
import { Button } from "@/components/ui/Button";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import { ErrorBanner, refreshingClass, Updating } from "@/components/ui/LoadState";
import { Skeleton } from "@/components/ui/Skeleton";
import { downloadCsv } from "@/lib/csv";
import { ALL_TIME, DateRange } from "@/lib/dateRange";
import { formatCompact, formatDate, formatMoney } from "@/lib/format";
import { useRevenue } from "@/modules/revenue/hooks/useRevenue";
import {
    computeRevenueStats,
    MonetizationStrategy,
    PaymentStatus,
    PLATFORM_COMMISSION_RATE,
    RevenueRecord,
    revenueService,
    RevenueStats,
    RevenueTransaction,
} from "@/modules/revenue/services/revenue.service";

const TYPES: Record<MonetizationStrategy, { label: string; classes: string }> = {
    free: { label: "FREE", classes: "bg-emerald-500/10 text-emerald-400" },
    pay_per_view: { label: "PPV", classes: "bg-amber-500/10 text-amber-400" },
    subscription: { label: "SUBSCRIPTION", classes: "bg-blue-500/10 text-blue-400" },
};

const STATUSES: Record<PaymentStatus, { label: string; classes: string }> = {
    initiated: { label: "INITIATED", classes: "bg-[#1E2433] text-[#9CA3AF]" },
    completed: { label: "COMPLETED", classes: "bg-emerald-500/10 text-emerald-400" },
    paid: { label: "PAID", classes: "bg-emerald-500/10 text-emerald-400" },
    cancel: { label: "CANCELLED", classes: "bg-red-500/10 text-red-400" },
};

const COLUMNS = [
    { label: "Transaction ID", width: "w-[15%]" },
    { label: "Creator", width: "w-[19%]" },
    { label: "Type", width: "w-[15%]" },
    { label: "Gross Amount", width: "w-[14%]", align: "right" as const },
    { label: "Platform fee", width: "w-[14%]", align: "right" as const },
    { label: "Status", width: "w-[13%]", align: "center" as const },
    { label: "Action", width: "w-[10%]", align: "center" as const },
];

const PANEL = "min-w-0 rounded-[12px] border border-[#1E2433] bg-[#131B2E] p-4 sm:p-6";
const BADGE = "inline-flex h-[22px] items-center rounded-[4px] px-2 text-[10px] font-bold tracking-[0.05em]";

const transactionId = (t: RevenueTransaction) => `#${t.payment_id.slice(0, 10).toUpperCase()}`;

/** Stats for each of the last six calendar months, oldest first. */
function lastSixMonths(records: RevenueRecord[]) {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
        const from = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
        const to = new Date(now.getFullYear(), now.getMonth() - 4 + i, 0, 23, 59, 59, 999);
        return {
            label: from.toLocaleDateString("en-US", { month: "short", year: "numeric" }),
            stats: computeRevenueStats(records, { from, to }),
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
    const total = stats?.totalGrossRevenue ?? 0;
    const segments = [
        { label: "Subscriptions", value: stats?.subscriptionRevenue ?? 0, color: "#3B82F6" },
        { label: "Pay Per View", value: stats?.ppvRevenue ?? 0, color: "#8B5CF6" },
        { label: "Free", value: stats?.freeRevenue ?? 0, color: "#F59E0B" },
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

function CommissionBreakdown({ records }: { records: RevenueRecord[] | null }) {
    const [year, setYear] = useState<number | null>(null);
    const years = [...new Set([new Date().getFullYear(), ...(records ?? []).flatMap((r) => (r.date ? [r.date.getFullYear()] : []))])].sort((a, b) => b - a);
    const stats = records && computeRevenueStats(
        records,
        year ? { from: new Date(year, 0, 1), to: new Date(year, 11, 31, 23, 59, 59, 999) } : ALL_TIME
    );

    const gross = stats?.totalGrossRevenue ?? 0;
    const fees = stats?.netPlatformCommission ?? 0;
    // Estimates: Stripe's standard rate (2.9% + $0.30) and a 1.5% affiliate share.
    const processing = gross * 0.029 + (stats?.transactionCount ?? 0) * 0.3;
    const affiliates = gross * 0.015;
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
                    { label: "Payment Processing (Stripe)", amount: processing, color: "#EF4444" },
                    { label: "Affiliate Payouts", amount: affiliates, color: "#F59E0B" },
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
                <span className="text-[14px] font-semibold text-white">Net Platform Profit</span>
                <span className="flex h-[28px] items-center text-[20px] font-bold">
                    {stats
                        ? <span className={profit >= 0 ? "text-emerald-400" : "text-red-400"}>{formatMoney(profit)}</span>
                        : <Skeleton strong className="h-[20px] w-[112px]" />}
                </span>
            </div>
        </div>
    );
}

// ── Transactions ───────────────────────────────────────────────────────────

function TransactionRow({ txn }: { txn: RevenueTransaction }) {
    const type = TYPES[txn.monetization_strategy] ?? TYPES.free;
    const status = STATUSES[txn.status] ?? STATUSES.initiated;

    const copyId = async () => {
        try {
            await navigator.clipboard.writeText(txn.payment_id);
            toast.success("Payment ID copied");
        } catch {
            toast.error("Couldn't copy the payment ID");
        }
    };

    return (
        <tr className={`${ROW} transition-colors hover:bg-white/[0.02]`}>
            <td className={`h-[64px] whitespace-nowrap ${CELL}`}>
                <p className="text-[14px] leading-[20px] font-medium text-[#D1D5DB]">{transactionId(txn)}</p>
                <p className="text-[11px] leading-[14px] text-[#9CA3AF]">{formatDate(txn.created_at)}</p>
            </td>
            <td className={CELL}>
                <div className="flex items-center gap-3">
                    <span className="flex size-[32px] shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-[11px] font-bold text-blue-400">{txn.creatorInitials}</span>
                    <span className="min-w-0 truncate text-[14px] font-medium text-white">{txn.creatorName}</span>
                </div>
            </td>
            <td className={CELL}><span className={`${BADGE} ${type.classes}`}>{type.label}</span></td>
            <td className={`text-right text-[14px] font-semibold whitespace-nowrap text-white tabular-nums ${CELL}`}>{formatMoney(txn.amount)}</td>
            <td className={`text-right text-[14px] whitespace-nowrap text-[#9CA3AF] tabular-nums ${CELL}`}>{formatMoney(txn.amount * PLATFORM_COMMISSION_RATE)}</td>
            <td className={`text-center ${CELL}`}><span className={`${BADGE} ${status.classes}`}>{status.label}</span></td>
            <td className={`text-center ${CELL}`}>
                <button type="button" aria-label="Copy payment ID" title="Copy payment ID" onClick={copyId} className="cursor-pointer rounded-[6px] p-1.5 text-[#9CA3AF] hover:bg-[#1E2433] hover:text-white">
                    <Copy size={15} />
                </button>
            </td>
        </tr>
    );
}

function TransactionRowSkeleton({ i }: { i: number }) {
    return (
        <tr className={ROW}>
            <td className={`h-[64px] ${CELL}`}>
                <Skeleton className="h-[12px] w-[96px]" />
                <Skeleton className={`mt-[9px] h-[9px] ${["w-[66px]", "w-[72px]", "w-[60px]"][i % 3]}`} />
            </td>
            <td className={CELL}>
                <div className="flex items-center gap-3">
                    <Skeleton className="size-[32px] shrink-0 rounded-full" />
                    <Skeleton className={`h-[12px] ${["w-[86px]", "w-[104px]", "w-[70px]", "w-[118px]", "w-[92px]", "w-[78px]"][i]}`} />
                </div>
            </td>
            <td className={CELL}><Skeleton className={`h-[22px] rounded-[4px] ${["w-[46px]", "w-[104px]", "w-[42px]"][i % 3]}`} /></td>
            <td className={CELL}><Skeleton className={`ml-auto h-[12px] ${["w-[58px]", "w-[50px]", "w-[72px]"][i % 3]}`} /></td>
            <td className={CELL}><Skeleton className="ml-auto h-[12px] w-[46px]" /></td>
            <td className={CELL}><Skeleton className="mx-auto h-[22px] w-[67px] rounded-[4px]" /></td>
            <td className={CELL}><Skeleton className="mx-auto size-[26px] rounded-[6px]" /></td>
        </tr>
    );
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function RevenuePage() {
    const [range, setRange] = useState<DateRange>(ALL_TIME);
    const { records, recordsError, loadRecords, transactions: page, PAGE_SIZE } = useRevenue(range);
    const [status, setStatus] = useState<PaymentStatus | null>(null);
    const [exporting, setExporting] = useState(false);

    const stats = useMemo(() => (records ? computeRevenueStats(records, range) : undefined), [records, range]);
    const months = useMemo(() => (records ? lastSixMonths(records) : undefined), [records]);
    const monthly = (pick: (s: RevenueStats) => number) => months?.map((m) => ({ label: m.label, value: pick(m.stats) }));

    const initial = !page.items && !page.error;
    const refreshing = page.loading && !!page.items;
    const visible = page.items?.filter((t) => !status || t.status === status);

    const exportCsv = async () => {
        setExporting(true);
        try {
            const all = await revenueService.getAllTransactions(range);
            downloadCsv("transactions", [
                ["Payment ID", "Date", "Creator", "Type", "Gross Amount", "Platform Fee", "Status"],
                ...all.filter((t) => !status || t.status === status).map((t) => [
                    t.payment_id, formatDate(t.created_at), t.creatorName, (TYPES[t.monetization_strategy] ?? TYPES.free).label,
                    t.amount, Number((t.amount * PLATFORM_COMMISSION_RATE).toFixed(2)), (STATUSES[t.status] ?? STATUSES.initiated).label,
                ]),
            ]);
        } catch (e) {
            console.error("Transactions export failed:", e);
            toast.error("Failed to export transactions");
        } finally {
            setExporting(false);
        }
    };

    return (
        <AdminLayout title="Revenue" dateRange={<DateRangePicker value={range} onChange={setRange} />}>
            <PageHeader title="Platform Revenue Reports" />

            <ErrorBanner message={recordsError} onRetry={loadRecords} />
            {(records || !recordsError) && (
                <>
                    <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 xl:gap-6 sm:max-xl:[&>:last-child]:col-span-2">
                        <RevenueStatCard label="Total Gross Revenue" skeletonWidth="w-[104px]" format={formatMoney} value={stats && formatMoney(stats.totalGrossRevenue)} months={monthly((s) => s.totalGrossRevenue)} />
                        <RevenueStatCard label="Net Platform Commission" skeletonWidth="w-[96px]" format={formatMoney} value={stats && formatMoney(stats.netPlatformCommission)} months={monthly((s) => s.netPlatformCommission)} />
                        <RevenueStatCard label="Active Monetizing Creators" skeletonWidth="w-[72px]" format={String} value={stats?.activeMonetizingCreators.toLocaleString("en-US")} months={monthly((s) => s.activeMonetizingCreators)} />
                    </div>
                    <div className="mb-8 grid grid-cols-1 gap-6 xl:grid-cols-2">
                        <Distribution stats={stats} />
                        <CommissionBreakdown records={records} />
                    </div>
                </>
            )}

            <ErrorBanner message={page.error} onRetry={page.retry} />
            {(initial || page.items) && (
                <div className={CARD}>
                    <div className="flex min-h-[93px] flex-wrap items-center justify-between gap-3 border-b border-[#1E2433] px-4 py-4 sm:px-6">
                        <h3 className="flex items-center gap-3 text-[16px] font-bold text-white">
                            Recent Transactions
                            <Updating show={refreshing} />
                        </h3>
                        <div className="flex gap-2">
                            <Dropdown
                                trigger={(props) => (
                                    <Button {...props} variant="secondary" icon={<ListFilter size={14} />} className={`!text-[12px] ${status ? "!border-blue-500 !text-blue-400" : ""}`}>
                                        {status ? STATUSES[status].label : "FILTER"}
                                    </Button>
                                )}
                            >
                                {(close) => (
                                    <>
                                        <p className="border-b border-[#1E2433] px-3.5 py-2 text-[11px] text-[#9CA3AF]">Filters the rows on this page</p>
                                        {[null, ...Object.keys(STATUSES) as PaymentStatus[]].map((s) => (
                                            <DropdownItem key={s ?? "all"} active={status === s} onClick={() => { setStatus(s); close(); }}>
                                                {s ? STATUSES[s].label : "ALL STATUSES"}
                                            </DropdownItem>
                                        ))}
                                    </>
                                )}
                            </Dropdown>
                            <Button icon={<Download size={15} />} busy={exporting} onClick={exportCsv}>Export</Button>
                        </div>
                    </div>
                    <div className={refreshingClass(refreshing)}>
                        <DataTable columns={COLUMNS} minWidth={1080}>
                            {!visible ? (
                                [0, 1, 2, 3, 4, 5].map((i) => <TransactionRowSkeleton key={i} i={i} />)
                            ) : visible.length === 0 ? (
                                <EmptyRow colSpan={7}>{status && page.total > 0 ? "No transactions on this page have that status." : "No transactions found"}</EmptyRow>
                            ) : (
                                visible.map((txn) => <TransactionRow key={txn.id} txn={txn} />)
                            )}
                        </DataTable>
                    </div>
                    {page.total > 0 && (
                        <Pagination
                            currentPage={page.currentPage}
                            totalPages={page.totalPages}
                            reachablePages={page.reachablePages}
                            total={page.total}
                            pageSize={PAGE_SIZE}
                            onPage={page.goToPage}
                            loading={page.loading}
                            noun="transactions"
                        />
                    )}
                </div>
            )}
        </AdminLayout>
    );
}
