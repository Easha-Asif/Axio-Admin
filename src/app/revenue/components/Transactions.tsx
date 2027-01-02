"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Copy, Download } from "lucide-react";
import DataTable, { CARD, CELL, EmptyRow, ROW } from "@/components/admin/DataTable";
import Pagination from "@/components/admin/Pagination";
import { Button } from "@/components/ui/Button";
import { ErrorBanner, refreshingClass, Updating } from "@/components/ui/LoadState";
import { Skeleton } from "@/components/ui/Skeleton";
import { downloadCsv } from "@/lib/csv";
import { DateRange, inRange } from "@/lib/dateRange";
import { formatDate, formatTime } from "@/lib/format";
import { useRevenue } from "@/modules/revenue/hooks/useRevenue";
import { Sale, SaleType } from "@/modules/revenue/normalize";
import { BADGE, buyerLabel, creatorLabel, fee, itemTitle, money, STATUSES, statusOf, TYPES } from "./saleLabels";
import TransactionDrawer from "./TransactionDrawer";

const PAGE_SIZE = 10;

const COLUMNS = [
    { label: "Date", width: "w-[130px]" },
    { label: "Type", width: "w-[135px]" },
    { label: "Video", width: "w-[210px]" },
    { label: "Creator", width: "w-[160px]" },
    { label: "Buyer", width: "w-[200px]" },
    { label: "Amount", width: "w-[130px]", align: "right" as const },
    { label: "Platform fee", width: "w-[135px]", align: "right" as const },
    { label: "Creator earnings", width: "w-[165px]", align: "right" as const },
    { label: "Status", width: "w-[190px]", align: "center" as const },
    { label: "Stripe payment ID", width: "w-[200px]" },
    { label: "Details", width: "w-[110px]", align: "right" as const },
];

const SUB = "truncate text-[11px] leading-[16px] text-[#9CA3AF]";
const MONEY = `text-right text-[14px] whitespace-nowrap tabular-nums ${CELL}`;

async function copyId(id: string) {
    try {
        await navigator.clipboard.writeText(id);
        toast.success("Payment ID copied");
    } catch {
        toast.error("Couldn't copy the payment ID");
    }
}

function TransactionRow({ sale, onOpen }: { sale: Sale; onOpen: () => void }) {
    const status = statusOf(sale.status);
    return (
        <tr className={`${ROW} transition-colors hover:bg-white/[0.02]`}>
            <td className={`h-[64px] whitespace-nowrap ${CELL}`}>
                <p className="text-[14px] leading-[20px] font-medium text-[#D1D5DB]">{formatDate(sale.date)}</p>
                <p className={SUB}>{formatTime(sale.date)}</p>
            </td>
            <td className={CELL}><span className={`${BADGE} ${TYPES[sale.type].classes}`}>{TYPES[sale.type].label}</span></td>
            <td className={CELL}><p title={itemTitle(sale)} className="line-clamp-2 text-[13px] leading-[18px] font-medium text-white">{itemTitle(sale)}</p></td>
            <td className={CELL}><p title={creatorLabel(sale)} className="truncate text-[13px] font-medium text-white">{creatorLabel(sale)}</p></td>
            <td className={CELL}>
                <div>
                    <p title={buyerLabel(sale)} className="truncate text-[13px] leading-[18px] text-[#D1D5DB]">{buyerLabel(sale)}</p>
                    {sale.buyerName && sale.buyerEmail && <p title={sale.buyerEmail} className={SUB}>{sale.buyerEmail}</p>}
                </div>
            </td>
            <td className={`font-semibold text-white ${MONEY}`}>{money(sale.amount)}</td>
            <td className={`text-[#9CA3AF] ${MONEY}`}>{fee(sale, sale.platformFee)}</td>
            <td className={`text-[#D1D5DB] ${MONEY}`}>{fee(sale, sale.creatorEarnings)}</td>
            <td className={`text-center ${CELL}`}><span className={`${BADGE} ${status.classes}`}>{status.label}</span></td>
            <td className={CELL}>
                {sale.paymentId ? (
                    <button type="button" title={`Copy ${sale.paymentId}`} onClick={() => copyId(sale.paymentId)} className="flex max-w-full cursor-pointer items-center gap-2 text-[12px] text-[#9CA3AF] hover:text-white">
                        <span className="truncate font-mono">{sale.paymentId}</span>
                        <Copy size={13} className="shrink-0" />
                    </button>
                ) : <span className="text-[12px] text-[#6B7280]">Not recorded</span>}
            </td>
            <td className={`text-right ${CELL}`}><Button size="sm" variant="secondary" aria-label={`View details: ${itemTitle(sale)}, ${buyerLabel(sale)}`} onClick={onOpen}>View</Button></td>
        </tr>
    );
}

function TransactionRowSkeleton({ i }: { i: number }) {
    const w = (...widths: string[]) => widths[i % widths.length];
    return (
        <tr className={ROW}>
            <td className={`h-[64px] ${CELL}`}><Skeleton className="h-[12px] w-[78px]" /><Skeleton className="mt-[9px] h-[9px] w-[50px]" /></td>
            <td className={CELL}><Skeleton className={`h-[22px] rounded-[4px] ${w("w-[84px]", "w-[80px]", "w-[62px]")}`} /></td>
            <td className={CELL}><Skeleton className={`h-[12px] ${w("w-[150px]", "w-[118px]", "w-[160px]", "w-[132px]", "w-[144px]", "w-[104px]")}`} /></td>
            <td className={CELL}><Skeleton className={`h-[12px] ${w("w-[86px]", "w-[104px]", "w-[70px]", "w-[98px]")}`} /></td>
            <td className={CELL}><div><Skeleton className={`h-[12px] ${w("w-[92px]", "w-[78px]", "w-[108px]")}`} /><Skeleton className={`mt-[9px] h-[9px] ${w("w-[132px]", "w-[118px]", "w-[140px]")}`} /></div></td>
            <td className={CELL}><Skeleton className={`ml-auto h-[12px] ${w("w-[58px]", "w-[50px]", "w-[66px]")}`} /></td>
            <td className={CELL}><Skeleton className="ml-auto h-[12px] w-[46px]" /></td>
            <td className={CELL}><Skeleton className="ml-auto h-[12px] w-[54px]" /></td>
            <td className={CELL}><Skeleton className="mx-auto h-[22px] w-[44px] rounded-[4px]" /></td>
            <td className={CELL}><Skeleton className="h-[10px] w-[140px]" /></td>
            <td className={CELL}><Skeleton className="ml-auto h-[30px] w-[54px] rounded-[8px]" /></td>
        </tr>
    );
}

function Select({ label, value, onChange, options }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: [value: string, label: string][];
}) {
    return (
        <select
            aria-label={label}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-[44px] max-w-[200px] min-w-0 cursor-pointer truncate rounded-[8px] border border-[#1E2433] bg-[#0D1117] px-3 text-[13px] text-white outline-none focus:border-blue-500 max-sm:max-w-none max-sm:flex-1 max-sm:basis-[calc(50%-4px)]"
        >
            {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
        </select>
    );
}

export type StatusFilter = "paid" | "all" | (string & {});

export default function Transactions({ revenue, range, status, onStatus }: {
    revenue: ReturnType<typeof useRevenue>;
    range: DateRange;
    status: StatusFilter;
    onStatus: (status: StatusFilter) => void;
}) {
    const [type, setType] = useState<SaleType | "">("");
    const [creator, setCreator] = useState("");
    const [pageState, setPage] = useState({ page: 1, range });
    const [open, setOpen] = useState<Sale | null>(null);

    const { paid, all } = revenue;
    const set = status === "paid" ? paid : all;
    // Until the other statuses have loaded, the paid rows stay on screen.
    const ready = !!set.sales;
    const sales = set.sales ?? paid.sales;
    const shownStatus = ready ? status : "paid";
    const refreshing = set.loading && !!sales;

    const visible = sales?.filter((s) =>
        (shownStatus === "all" || s.status === shownStatus) && (!type || s.type === type) && (!creator || s.creatorId === creator) && inRange(s.date, range)
    );
    const total = visible?.length ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const page = pageState.range === range ? Math.min(pageState.page, totalPages) : 1;
    const goTo = (n: number) => setPage({ page: n, range });

    const creators = new Map<string, string>();
    for (const s of [...(paid.sales ?? []), ...(all.sales ?? [])]) {
        if (s.creatorId && !(creators.get(s.creatorId) && !s.creatorName)) creators.set(s.creatorId, creatorLabel(s));
    }

    const exportCsv = () => downloadCsv("transactions", [
        ["Date", "Type", "Video", "Creator", "Creator ID", "Buyer", "Buyer Email", "Amount", "Platform Fee", "Creator Earnings", "Currency", "Status", "Stripe Payment ID"],
        ...visible!.map((s) => [
            s.date?.toISOString(), TYPES[s.type].label, itemTitle(s), creatorLabel(s), s.creatorId, buyerLabel(s), s.buyerEmail,
            s.amount, s.platformFee, s.creatorEarnings, s.currency, statusOf(s.status).label, s.paymentId,
        ]),
    ]);

    return (
        <>
            {/* The page already shows an error when the paid sales fail. */}
            {status !== "paid" && <ErrorBanner message={all.error} onRetry={all.load} />}
            {(sales || !paid.error) && (
                <div className={CARD}>
                    <div className="flex min-h-[93px] flex-wrap items-center justify-between gap-3 border-b border-[#1E2433] px-4 py-4 sm:px-6">
                        <h3 className="flex items-center gap-3 text-[16px] font-bold text-white">
                            Transactions
                            <Updating show={refreshing} />
                        </h3>
                        <div className="flex flex-wrap gap-2 max-sm:w-full">
                            <Select label="Status" value={status} onChange={(v) => { onStatus(v); goTo(1); }} options={[...Object.entries(STATUSES).map(([v, s]): [string, string] => [v, s.label]), ["all", "All statuses"]]} />
                            <Select label="Type" value={type} onChange={(v) => { setType(v as SaleType | ""); goTo(1); }} options={[["", "All types"], ...Object.entries(TYPES).map(([v, t]): [string, string] => [v, t.label])]} />
                            <Select label="Creator" value={creator} onChange={(v) => { setCreator(v); goTo(1); }} options={[["", "All creators"], ...[...creators].sort((a, b) => a[1].localeCompare(b[1]))]} />
                            <Button icon={<Download size={15} />} className="max-sm:flex-1" disabled={!total || !ready} onClick={exportCsv}>Export</Button>
                        </div>
                    </div>
                    <div className={refreshingClass(refreshing)}>
                        <DataTable columns={COLUMNS} minWidth={1765}>
                            {!visible ? (
                                [0, 1, 2, 3, 4, 5].map((i) => <TransactionRowSkeleton key={i} i={i} />)
                            ) : total === 0 ? (
                                <EmptyRow colSpan={COLUMNS.length}>No transactions match these filters.</EmptyRow>
                            ) : (
                                visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((s) => (
                                    <TransactionRow key={`${s.source}/${s.id}`} sale={s} onOpen={() => setOpen(s)} />
                                ))
                            )}
                        </DataTable>
                    </div>
                    {total > 0 && <Pagination currentPage={page} totalPages={totalPages} total={total} pageSize={PAGE_SIZE} onPage={goTo} loading={refreshing} noun="transactions" />}
                </div>
            )}
            {open && <TransactionDrawer sale={open} onClose={() => setOpen(null)} />}
        </>
    );
}
