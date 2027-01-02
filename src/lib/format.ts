/** Firestore Timestamp, {seconds}, Date, or date string → Date (null when missing or invalid). */
export function toDate(ts: any): Date | null {
    if (!ts) return null;
    const d = ts.toDate ? ts.toDate() : ts.seconds ? new Date(ts.seconds * 1000) : new Date(ts);
    return isNaN(d.getTime()) ? null : d;
}

export function formatDate(ts: any): string {
    return toDate(ts)?.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) ?? "—";
}

export function formatTime(ts: any): string {
    return toDate(ts)?.toLocaleTimeString("en-GB") ?? "";
}

export function formatCompact(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
    return n.toLocaleString("en-US");
}

export function formatMoney(n: number): string {
    return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function getInitials(name?: string | null): string {
    return (name ?? "").trim().split(/\s+/).map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "??";
}
