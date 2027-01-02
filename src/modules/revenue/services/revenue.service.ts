import { collection, getDocs, query, where } from "firebase/firestore";
import { DateRange, inRange } from "@/lib/dateRange";
import { db } from "@/lib/firebase";
import { toDate } from "@/lib/format";
import { settingsService } from "@/modules/settings/services/settings.service";
import { NormalizeContext, normalizePayment, normalizeSubscription, Sale, SaleLookup } from "../normalize";

// ── Types ──────────────────────────────────────────────────────────────────

export interface RevenueStats {
    gross: number;
    platformFee: number;
    creatorEarnings: number;
    /** Paid sales counted. */
    sales: number;
    activeCreators: number;
    byType: Record<Sale["type"], number>;
    /** Paid sales whose amount isn't recorded anywhere, so they add nothing above. */
    missingAmount: number;
    /** Paid sales without a saved fee while no platform fee is set. */
    missingFee: number;
}

export interface CreatorRevenue {
    creatorId: string;
    creatorName: string;
    sales: number;
    gross: number;
    platformFee: number;
    creatorEarnings: number;
}

export interface SaleEvent {
    id: string;
    type: string;
    status: string;
    date: Date | null;
}

// ── Totals ─────────────────────────────────────────────────────────────────

/** Money actually received: initiated, failed, canceled and refunded sales never count. */
export const isPaid = (sale: Sale) => sale.status === "paid";

/** The only revenue sum in the app, so the Dashboard and Revenue page always agree. */
export function computeRevenueStats(sales: Sale[], range: DateRange): RevenueStats {
    const stats: RevenueStats = {
        gross: 0, platformFee: 0, creatorEarnings: 0, sales: 0, activeCreators: 0,
        byType: { pay_per_view: 0, subscription: 0, subscription_renewal: 0 },
        missingAmount: 0, missingFee: 0,
    };
    const creators = new Set<string>();
    for (const s of sales) {
        if (!isPaid(s) || !inRange(s.date, range)) continue;
        stats.sales++;
        if (s.creatorId) creators.add(s.creatorId);
        if (s.amount === null) { stats.missingAmount++; continue; }
        if (s.platformFee === null) stats.missingFee++;
        stats.gross += s.amount;
        stats.platformFee += s.platformFee ?? 0;
        stats.creatorEarnings += s.creatorEarnings ?? 0;
        stats.byType[s.type] += s.amount;
    }
    stats.activeCreators = creators.size;
    return stats;
}

/** Paid sales grouped by the creator who earned them, highest gross first. */
export function revenueByCreator(sales: Sale[], range: DateRange): CreatorRevenue[] {
    const rows = new Map<string, CreatorRevenue>();
    for (const s of sales) {
        if (!isPaid(s) || !inRange(s.date, range)) continue;
        const row = rows.get(s.creatorId) ?? { creatorId: s.creatorId, creatorName: "", sales: 0, gross: 0, platformFee: 0, creatorEarnings: 0 };
        row.creatorName ||= s.creatorName;
        row.sales++;
        row.gross += s.amount ?? 0;
        row.platformFee += s.platformFee ?? 0;
        row.creatorEarnings += s.creatorEarnings ?? 0;
        rows.set(s.creatorId, row);
    }
    return [...rows.values()].sort((a, b) => b.gross - a.gross);
}

/**
 * A subscription's first charge can be saved twice: on the subscription and as a payment.
 * Keeps the payment, so the same money is counted once.
 */
function withoutDuplicates(payments: Sale[], subscriptions: Sale[]): Sale[] {
    const key = (s: Sale, id: string) => `${s.status}:${id}`;
    const charged = new Set(payments.filter((p) => p.paymentId).map((p) => key(p, p.paymentId)));
    const first = new Set(payments.filter((p) => p.type === "subscription" && p.subscriptionId).map((p) => key(p, p.subscriptionId)));
    return [
        ...payments,
        ...subscriptions.filter((s) => !charged.has(key(s, s.paymentId)) && !first.has(key(s, s.subscriptionId))),
    ];
}

// ── Service (read-only: the server owns both collections) ──────────────────

export const revenueService = {
    /**
     * Payments and subscriptions in one shape, newest first. `status: "paid"` reads only
     * those, which is all that totals need.
     */
    async getSales({ lookup, status, names }: {
        lookup: SaleLookup;
        status: "paid" | "all";
        names: boolean;
    }): Promise<Sale[]> {
        const read = (name: string) => {
            const ref = collection(db, name);
            return getDocs(status === "paid" ? query(ref, where("status", "==", "paid")) : ref);
        };
        const [feeRate, payments, subscriptions] = await Promise.all([
            settingsService.getPlatformFeeRate(), read("payments"), read("subscriptions"),
        ]);
        const ctx: NormalizeContext = { lookup, feeRate, names };
        const sales = withoutDuplicates(
            await Promise.all(payments.docs.map((d) => normalizePayment(d.id, d.data(), ctx))),
            await Promise.all(subscriptions.docs.map((d) => normalizeSubscription(d.id, d.data(), ctx)))
        );
        return sales.sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
    },

    /** Stripe history of one payment, newest first. */
    async getEvents(paymentDocId: string): Promise<SaleEvent[]> {
        const snap = await getDocs(collection(db, "payments", paymentDocId, "events"));
        return snap.docs
            .map((d) => ({ id: d.id, type: String(d.data().type ?? ""), status: String(d.data().status ?? ""), date: toDate(d.data().created_at) }))
            .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
    },
};
