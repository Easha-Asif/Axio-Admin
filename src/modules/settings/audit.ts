import { toDate } from "@/lib/format";
import { AuditLogEntry } from "./services/settings.service";

const FIELD_LABELS: Record<string, string> = {
    min_payout_val: "Payout Threshold",
    platform_fee_percentage: "Platform Fee",
    default_payout_frequency: "Payout Frequency",
    enable_instant_payouts: "Instant Payouts",
    platform_name: "Platform Name",
    support_email: "Support Email",
    seo_keywords: "SEO Keywords",
    terms_of_service: "Terms of Service",
    privacy_policy: "Privacy Policy",
    creator_agreement: "Creator Agreement",
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const auditTitle = (e: AuditLogEntry) =>
    `${FIELD_LABELS[e.field] ?? capitalize(e.field.replace(/_/g, " "))} ${e.action === "saved as draft" ? "Saved as Draft" : capitalize(e.action)}`;

export function auditValue(entry: AuditLogEntry, value: string): string {
    if (!value) return "(empty)";
    if (entry.field === "min_payout_val") return `$${Number(value).toFixed(2)}`;
    if (entry.field === "platform_fee_percentage") return `${value}%`;
    if (value === "true") return "On";
    if (value === "false") return "Off";
    return value;
}

export function timeAgo(ts: any): string {
    const date = toDate(ts);
    if (!date) return "Just now";
    const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
    if (minutes < 1) return "Just now";
    const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;
    if (minutes < 60) return plural(minutes, "minute");
    if (minutes < 1440) return plural(Math.floor(minutes / 60), "hour");
    if (minutes < 2880) return "Yesterday";
    return plural(Math.floor(minutes / 1440), "day");
}
