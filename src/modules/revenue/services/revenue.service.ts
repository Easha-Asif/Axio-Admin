import { db } from "@/lib/firebase";
import { getInitials, toDate } from "@/lib/format";
import { DateRange, inRange } from "@/lib/dateRange";
import {
    collection,
    query,
    where,
    getDocs,
    orderBy,
    limit,
    startAfter,
    getCountFromServer,
    DocumentSnapshot,
    doc,
    getDoc,
    QueryConstraint,
} from "firebase/firestore";

// ── Types ──────────────────────────────────────────────────────────────────

export type PaymentStatus = "initiated" | "completed" | "cancel" | "paid";
export type MonetizationStrategy = "free" | "pay_per_view" | "subscription";

export interface RevenueTransaction {
    id: string;
    user_id: string;
    video_id: string;
    payment_id: string;
    status: PaymentStatus;
    amount: number;
    created_at: any;
    updated_at: any;
    // hydrated
    creatorName: string;
    creatorInitials: string;
    monetization_strategy: MonetizationStrategy;
}

/** One paid payment or subscription. */
export interface RevenueRecord {
    amount: number;
    creatorId: string | null;
    date: Date | null;
    source: "subscription" | "ppv";
}

export interface RevenueStats {
    totalGrossRevenue: number;
    netPlatformCommission: number;
    activeMonetizingCreators: number;
    transactionCount: number;
    subscriptionRevenue: number;
    ppvRevenue: number;
    freeRevenue: number;
}

export interface PaginatedTransactions {
    transactions: RevenueTransaction[];
    lastDoc: DocumentSnapshot | null;
    total: number;
}

// Platform takes 15% commission
export const PLATFORM_COMMISSION_RATE = 0.15;

export function computeRevenueStats(records: RevenueRecord[], range: DateRange): RevenueStats {
    const creators = new Set<string>();
    let subscriptionRevenue = 0;
    let ppvRevenue = 0;
    let transactionCount = 0;
    for (const r of records) {
        if (!inRange(r.date, range)) continue;
        transactionCount++;
        if (r.creatorId) creators.add(r.creatorId);
        if (r.source === "subscription") subscriptionRevenue += r.amount;
        else ppvRevenue += r.amount;
    }
    const totalGrossRevenue = subscriptionRevenue + ppvRevenue;
    return {
        totalGrossRevenue,
        netPlatformCommission: totalGrossRevenue * PLATFORM_COMMISSION_RATE,
        activeMonetizingCreators: creators.size,
        transactionCount,
        subscriptionRevenue,
        ppvRevenue,
        freeRevenue: 0,
    };
}

// ── Service ────────────────────────────────────────────────────────────────

const rangeFilters = ({ from, to }: DateRange): QueryConstraint[] => [
    ...(from ? [where("created_at", ">=", from)] : []),
    ...(to ? [where("created_at", "<=", to)] : []),
];

/** Adds the payer's name and the video's pricing to raw payments, reading each document once. */
async function hydrate(docs: DocumentSnapshot[]): Promise<RevenueTransaction[]> {
    const cache = new Map<string, Promise<any>>();
    const read = (col: string, id?: string) => {
        if (!id) return undefined;
        const key = `${col}/${id}`;
        if (!cache.has(key)) cache.set(key, getDoc(doc(db, col, id)).then((s) => s.data(), () => undefined));
        return cache.get(key);
    };
    return Promise.all(
        docs.map(async (d) => {
            const data = d.data()!;
            const [user, video] = await Promise.all([read("user", data.user_id), read("video", data.video_id)]);
            const creatorName = user?.name || user?.email || "Unknown";
            return {
                id: d.id,
                user_id: data.user_id || "",
                video_id: data.video_id || "",
                payment_id: data.payment_id || d.id,
                status: data.status || "initiated",
                amount: data.amount || 0,
                created_at: data.created_at,
                updated_at: data.updated_at,
                creatorName,
                creatorInitials: getInitials(creatorName),
                monetization_strategy: video?.monitization_strategy || "free",
            };
        })
    );
}

export const revenueService = {
    async getRevenueRecords(): Promise<RevenueRecord[]> {
        const paid = (name: string) => getDocs(query(collection(db, name), where("status", "==", "paid")));
        const [payments, subscriptions] = await Promise.all([paid("payments"), paid("subscriptions")]);
        const toRecord = (source: RevenueRecord["source"]) => (d: DocumentSnapshot): RevenueRecord => {
            const data = d.data()!;
            return { amount: data.amount || 0, creatorId: data.creator_id || null, date: toDate(data.created_at), source };
        };
        return [...payments.docs.map(toRecord("ppv")), ...subscriptions.docs.map(toRecord("subscription"))];
    },

    async getTransactions(
        pageSize: number,
        lastDocument: DocumentSnapshot | null,
        range: DateRange
    ): Promise<PaginatedTransactions> {
        const ref = collection(db, "payments");
        const filters = rangeFilters(range);
        const [countSnap, snap] = await Promise.all([
            getCountFromServer(query(ref, ...filters)),
            getDocs(query(
                ref,
                ...filters,
                orderBy("created_at", "desc"),
                ...(lastDocument ? [startAfter(lastDocument)] : []),
                limit(pageSize)
            )),
        ]);
        return {
            transactions: await hydrate(snap.docs),
            lastDoc: snap.docs[snap.docs.length - 1] ?? null,
            total: countSnap.data().count,
        };
    },

    /** Every transaction in the range. Used by the CSV export. */
    async getAllTransactions(range: DateRange): Promise<RevenueTransaction[]> {
        const snap = await getDocs(
            query(collection(db, "payments"), ...rangeFilters(range), orderBy("created_at", "desc"))
        );
        return hydrate(snap.docs);
    },
};
