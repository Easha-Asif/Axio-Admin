import { formatMoney } from "@/lib/format";
import { Sale, SaleStatus, SaleType } from "@/modules/revenue/normalize";

export const TYPES: Record<SaleType, { label: string; classes: string }> = {
    pay_per_view: { label: "Pay-per-view", classes: "bg-amber-500/10 text-amber-400" },
    subscription: { label: "Subscription", classes: "bg-blue-500/10 text-blue-400" },
    subscription_renewal: { label: "Renewal", classes: "bg-violet-500/10 text-violet-400" },
};

export const STATUSES: Record<SaleStatus, { label: string; classes: string }> = {
    paid: { label: "Paid", classes: "bg-emerald-500/10 text-emerald-400" },
    // The payment sheet was opened, but no money arrived.
    initiated: { label: "Abandoned / not paid", classes: "bg-[#1E2433] text-[#9CA3AF]" },
    failed: { label: "Failed", classes: "bg-red-500/10 text-red-400" },
    canceled: { label: "Canceled", classes: "bg-red-500/10 text-red-400" },
    refunded: { label: "Refunded", classes: "bg-amber-500/10 text-amber-400" },
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ");

export const statusOf = (status: string) =>
    STATUSES[status as SaleStatus] ?? { label: capitalize(status), classes: "bg-[#1E2433] text-[#9CA3AF]" };

export const BADGE = "inline-flex h-[22px] items-center rounded-[4px] px-2 text-[11px] font-semibold whitespace-nowrap";

export const money = (n: number | null) => (n === null ? "Not recorded" : formatMoney(n));
/** Null for a known amount means the fee setting is missing. */
export const fee = (sale: Sale, n: number | null) => (n !== null ? formatMoney(n) : sale.amount === null ? "Not recorded" : "Fee not set");

export const itemTitle = (s: Sale) => s.videoTitle || (s.type === "pay_per_view" ? "Unknown video" : "Creator subscription");
export const creatorLabel = (s: { creatorId: string; creatorName: string }) => s.creatorName || s.creatorId || "Unknown creator";
export const buyerLabel = (s: Sale) => s.buyerName || s.buyerEmail || s.buyerId || "Unknown buyer";
