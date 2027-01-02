import { doc, getDoc } from "firebase/firestore";
import { idOf } from "@/lib/docId";
import { db } from "@/lib/firebase";
import { toDate } from "@/lib/format";

/**
 * The one place that knows the shape of `payments` and `subscriptions`. New records carry
 * every detail; old ones have only ids, so the rest comes from `videos` and `user`.
 */

export type SaleType = "pay_per_view" | "subscription" | "subscription_renewal";
export type SaleStatus = "initiated" | "paid" | "failed" | "canceled" | "refunded";

export interface Sale {
    id: string;
    source: "payments" | "subscriptions";
    type: SaleType;
    /** A SaleStatus, or an unknown value exactly as stored. */
    status: SaleStatus | (string & {});
    /** When the money arrived, or when the sale started if it never did. */
    date: Date | null;
    videoId: string;
    /** Empty for subscriptions, which aren't tied to a video. */
    videoTitle: string;
    monetizationStrategy: string;
    /** List price in dollars when it was bought. */
    price: number | null;
    buyerId: string;
    buyerName: string;
    buyerEmail: string;
    creatorId: string;
    creatorName: string;
    /** Dollars charged. Null when neither the record nor its video says. */
    amount: number | null;
    currency: string;
    /** Null when the amount is unknown, or there is no saved fee and no fee setting. */
    platformFee: number | null;
    creatorEarnings: number | null;
    /** Share of the amount, such as 0.2. */
    feeRate: number | null;
    /** False when the fee was worked out from today's setting. */
    feeSaved: boolean;
    paymentId: string;
    subscriptionId: string;
    receiptUrl: string;
    cardBrand: string;
    cardLast4: string;
    interval: string;
    createdAt: Date | null;
    paidAt: Date | null;
    failedAt: Date | null;
    refundedAt: Date | null;
    updatedAt: Date | null;
    currentPeriodEnd: Date | null;
    expiresAt: Date | null;
}

const num = (value: unknown): number | null => {
    if (value === null || value === undefined || value === "") return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
};
const cents = (n: number) => Math.round(n * 100) / 100;
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const nameOf = (user: any) => text(user?.name) || text(user?.full_name);

/** Reads each `videos` and `user` document once, however many sales mention it. */
export class SaleLookup {
    private cache = new Map<string, Promise<any>>();

    private read(path: "videos" | "user", id: string): Promise<any> {
        if (!id) return Promise.resolve(undefined);
        const key = `${path}/${id}`;
        let hit = this.cache.get(key);
        if (!hit) {
            hit = getDoc(doc(db, path, id)).then((s) => s.data());
            // A failed read is tried again next time.
            hit.catch(() => this.cache.delete(key));
            this.cache.set(key, hit);
        }
        return hit;
    }

    /** Throws when unreadable: old sales take their price from here, so totals would be wrong. */
    video = (id: string) => this.read("videos", id);

    /** Names are only shown, so an unreadable profile doesn't fail the page. */
    user = (id: string) => this.read("user", id).catch(() => undefined);
}

export interface NormalizeContext {
    lookup: SaleLookup;
    /** The platform fee setting as a share; null when it isn't set. */
    feeRate: number | null;
    /** Look up missing names. Totals don't need them. */
    names: boolean;
}

const STATUS_ALIASES: Record<string, SaleStatus> = { cancel: "canceled", cancelled: "canceled" };

async function normalize(source: Sale["source"], id: string, d: any, ctx: NormalizeContext): Promise<Sale> {
    const subscriptionId = text(d.subscription_id);
    const type: SaleType = source === "subscriptions"
        ? "subscription"
        : ["pay_per_view", "subscription", "subscription_renewal"].includes(d.type)
            ? d.type
            : subscriptionId ? "subscription_renewal" : "pay_per_view";

    const savedAmount = num(d.amount) ?? (num(d.amount_cents) === null ? null : num(d.amount_cents)! / 100);
    const videoId = idOf(d.video_id);
    const needsVideo = !idOf(d.creator_id) || !text(d.video_title) || !text(d.monetization_strategy)
        || (savedAmount === null && num(d.price) === null);
    const video = needsVideo ? await ctx.lookup.video(videoId) : undefined;

    const creatorId = idOf(d.creator_id) || idOf(video?.creator);
    const buyerId = idOf(d.user_id);
    const needsBuyer = ctx.names && (!text(d.user_name) || !text(d.user_email));
    const [creator, buyer] = await Promise.all([
        ctx.names && !text(d.creator_name) ? ctx.lookup.user(creatorId) : undefined,
        needsBuyer ? ctx.lookup.user(buyerId) : undefined,
    ]);

    const price = num(d.price) ?? num(video?.price);
    const amount = savedAmount ?? price;
    const rate = num(d.platform_fee_rate) ?? ctx.feeRate;
    let platformFee = num(d.platform_fee);
    let creatorEarnings = num(d.creator_earnings);
    const feeSaved = platformFee !== null || creatorEarnings !== null || num(d.platform_fee_rate) !== null;
    if (amount !== null) {
        platformFee ??= creatorEarnings !== null ? cents(amount - creatorEarnings) : rate === null ? null : cents(amount * rate);
        if (platformFee !== null) creatorEarnings ??= cents(amount - platformFee);
    }

    const createdAt = toDate(d.created_at);
    const paidAt = toDate(d.paid_at);
    const status = text(d.status).toLowerCase() || "initiated";
    return {
        id,
        source,
        type,
        status: STATUS_ALIASES[status] ?? status,
        date: paidAt ?? createdAt,
        videoId,
        videoTitle: text(d.video_title) || text(video?.title) || (videoId ? "Deleted video" : ""),
        monetizationStrategy: text(d.monetization_strategy) || text(video?.monetization_strategy),
        price,
        buyerId,
        buyerName: text(d.user_name) || nameOf(buyer),
        buyerEmail: text(d.user_email) || text(buyer?.email),
        creatorId,
        creatorName: text(d.creator_name) || nameOf(creator),
        amount,
        currency: (text(d.currency) || "usd").toUpperCase(),
        platformFee,
        creatorEarnings,
        feeRate: num(d.platform_fee_rate) ?? (amount && platformFee !== null ? platformFee / amount : rate),
        feeSaved,
        paymentId: text(d.payment_id),
        subscriptionId,
        receiptUrl: /^https:\/\//.test(text(d.receipt_url)) ? text(d.receipt_url) : "",
        cardBrand: text(d.card_brand),
        cardLast4: text(d.card_last4),
        interval: text(d.interval),
        createdAt,
        paidAt,
        failedAt: toDate(d.failed_at),
        refundedAt: toDate(d.refunded_at),
        updatedAt: toDate(d.updated_at),
        currentPeriodEnd: toDate(d.current_period_end),
        expiresAt: toDate(d.expired_at),
    };
}

export const normalizePayment = (id: string, data: any, ctx: NormalizeContext) => normalize("payments", id, data, ctx);
export const normalizeSubscription = (id: string, data: any, ctx: NormalizeContext) => normalize("subscriptions", id, data, ctx);
