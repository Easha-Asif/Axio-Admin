"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, X } from "lucide-react";
import { ErrorBanner } from "@/components/ui/LoadState";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatDate, formatTime } from "@/lib/format";
import { Sale } from "@/modules/revenue/normalize";
import { revenueService, SaleEvent } from "@/modules/revenue/services/revenue.service";
import { BADGE, buyerLabel, creatorLabel, fee, itemTitle, money, statusOf, TYPES } from "./saleLabels";

const STRATEGIES: Record<string, string> = { free: "Free", pay_per_view: "Pay-per-view", subscription: "Subscription" };

const when = (d: Date | null) => d && `${formatDate(d)}, ${formatTime(d)}`;

/** A titled list of label and value lines. Lines without a value are left out. */
function Section({ title, rows }: { title: string; rows: [string, React.ReactNode][] }) {
    const shown = rows.filter(([, value]) => value !== null && value !== "");
    if (!shown.length) return null;
    return (
        <section className="border-t border-[#1E2433] py-5">
            <h3 className="mb-2 text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">{title}</h3>
            <dl>
                {shown.map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-6 py-1.5 text-[13px] leading-[20px]">
                        <dt className="shrink-0 text-[#9CA3AF]">{label}</dt>
                        <dd className="min-w-0 text-right font-medium break-words text-white">{value}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

function History({ sale }: { sale: Sale }) {
    const [events, setEvents] = useState<SaleEvent[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setError(null);
        try {
            setEvents(await revenueService.getEvents(sale.id));
        } catch (e: any) {
            setError(e.message || "Failed to load the history");
        }
    }, [sale.id]);

    useEffect(() => { load(); }, [load]);

    return (
        <section className="border-t border-[#1E2433] py-5">
            <h3 className="mb-3 text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">Payment history</h3>
            <ErrorBanner message={error} onRetry={load} className="" />
            {events ? (
                events.length === 0 ? <p className="text-[13px] text-[#9CA3AF]">No Stripe events were recorded for this payment.</p> : (
                    <ol className="space-y-4">
                        {events.map((e) => (
                            <li key={e.id} className="flex items-start justify-between gap-4 text-[13px] leading-[20px]">
                                <div className="min-w-0">
                                    <p className="font-medium break-words text-white">{e.type || "Event"}</p>
                                    <p className="text-[12px] text-[#9CA3AF]">{when(e.date) ?? "No date"}</p>
                                </div>
                                {e.status && <span className={`${BADGE} shrink-0 ${statusOf(e.status).classes}`}>{statusOf(e.status).label}</span>}
                            </li>
                        ))}
                    </ol>
                )
            ) : !error && (
                [0, 1, 2].map((i) => (
                    <div key={i} className="mb-4">
                        <Skeleton strong className={`h-[12px] ${["w-[190px]", "w-[150px]", "w-[170px]"][i]}`} />
                        <Skeleton strong className="mt-[9px] h-[9px] w-[120px]" />
                    </div>
                ))
            )}
        </section>
    );
}

/** Everything known about one sale, in a panel on the right. A native modal dialog, so focus stays inside it. */
export default function TransactionDrawer({ sale, onClose }: { sale: Sale; onClose: () => void }) {
    const ref = useRef<HTMLDialogElement>(null);
    useEffect(() => { ref.current?.showModal(); }, []);

    const status = statusOf(sale.status);
    return (
        <dialog
            ref={ref}
            aria-labelledby="sale-title"
            onClose={onClose}
            // The content fills the dialog, so a click on the element itself is on the backdrop.
            onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}
            className="my-0 mr-0 ml-auto h-dvh max-h-none w-full max-w-[480px] border-l border-[#1E2433] bg-[#131B2E] p-0 text-white transition-transform duration-200 ease-out backdrop:bg-black/60 motion-reduce:transition-none starting:open:translate-x-full"
        >
            <div className="flex h-full flex-col">
                <header className="flex items-start justify-between gap-4 border-b border-[#1E2433] p-4 sm:p-6">
                    <div className="min-w-0">
                        <h2 id="sale-title" className="text-[18px] leading-[24px] font-bold break-words">{itemTitle(sale)}</h2>
                        <div className="mt-3 flex flex-wrap gap-2">
                            <span className={`${BADGE} ${TYPES[sale.type].classes}`}>{TYPES[sale.type].label}</span>
                            <span className={`${BADGE} ${status.classes}`}>{status.label}</span>
                        </div>
                    </div>
                    <button type="button" aria-label="Close" onClick={() => ref.current?.close()} className="shrink-0 cursor-pointer rounded-[8px] p-2 text-[#9CA3AF] hover:bg-[#1E2433] hover:text-white">
                        <X size={18} />
                    </button>
                </header>

                <div className="flex-1 overflow-y-auto px-4 pb-6 sm:px-6 [&>section:first-child]:border-t-0">
                    <Section title="Money" rows={[
                        ["Amount", money(sale.amount)],
                        ["Platform fee", fee(sale, sale.platformFee) + (sale.platformFee !== null && sale.feeRate !== null ? ` (${Number((sale.feeRate * 100).toFixed(2))}%)` : "")],
                        ["Creator earnings", fee(sale, sale.creatorEarnings)],
                        ["Fee source", sale.platformFee === null ? null : sale.feeSaved ? "Saved on this sale" : "Current fee setting"],
                        ["List price", sale.price === null ? null : money(sale.price) + (sale.interval ? ` / ${sale.interval}` : "")],
                        ["Currency", sale.currency],
                    ]} />
                    <Section title={sale.videoId ? "Video" : "Subscription"} rows={[
                        ["Title", sale.videoTitle],
                        ["Video ID", sale.videoId],
                        ["Monetization", STRATEGIES[sale.monetizationStrategy] ?? sale.monetizationStrategy],
                        ["Subscription ID", sale.subscriptionId],
                        ["Current period ends", when(sale.currentPeriodEnd)],
                        ["Access expires", when(sale.expiresAt)],
                    ]} />
                    <Section title="Creator" rows={[["Name", creatorLabel(sale)], ["User ID", sale.creatorId]]} />
                    <Section title="Buyer" rows={[["Name", buyerLabel(sale)], ["Email", sale.buyerEmail], ["User ID", sale.buyerId]]} />
                    <Section title="Payment" rows={[
                        ["Stripe payment ID", sale.paymentId || "Not recorded"],
                        ["Card", sale.cardLast4 && <span className="capitalize">{sale.cardBrand || "Card"} •••• {sale.cardLast4}</span>],
                        ["Receipt", sale.receiptUrl && (
                            <a href={sale.receiptUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-blue-400 hover:text-blue-300">
                                View receipt <ExternalLink size={13} />
                            </a>
                        )],
                        ["Record ID", `${sale.source}/${sale.id}`],
                    ]} />
                    <Section title="Dates" rows={[
                        ["Started", when(sale.createdAt)],
                        ["Paid", when(sale.paidAt)],
                        ["Failed", when(sale.failedAt)],
                        ["Refunded", when(sale.refundedAt)],
                        ["Last updated", when(sale.updatedAt)],
                    ]} />
                    {/* Only payments have a Stripe history. */}
                    {sale.source === "payments" && <History sale={sale} />}
                </div>
            </div>
        </dialog>
    );
}
