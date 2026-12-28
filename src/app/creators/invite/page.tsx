"use client";

import { comingSoon } from "@/lib/comingSoon";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "react-hot-toast";
import { ChevronDown, Mail, Send } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import DataTable, { CARD, CELL, EmptyRow, ROW } from "@/components/admin/DataTable";
import PageHeader from "@/components/admin/PageHeader";
import { useCreatorActions } from "@/components/creator/creatorrow";
import { Button } from "@/components/ui/Button";
import { ErrorBanner, refreshingClass, Updating } from "@/components/ui/LoadState";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatDate, toDate } from "@/lib/format";
import { validateEmail } from "@/lib/validator";
import { creatorsService, MONETIZATION_TIERS, RecentInvitation } from "@/modules/creators/services/creators.service";

const DEFAULT_MESSAGE = "Hi there! We'd love to have you on the platform.";
const MAX_MESSAGE = 500;

const COLUMNS = [
    { label: "Recipient", width: "w-[35%]" },
    { label: "Sent Date", width: "w-[25%]" },
    { label: "Status", width: "w-[20%]", align: "center" as const },
    { label: "Action", width: "w-[20%]", align: "right" as const },
];

const STATUS = {
    pending: { label: "Pending", classes: "bg-amber-400/10 text-amber-400" },
    accepted: { label: "Accepted", classes: "bg-emerald-400/10 text-emerald-400" },
    expired: { label: "Expired", classes: "bg-[#1E2433] text-[#9CA3AF]" },
    rejected: { label: "Rejected", classes: "bg-red-400/10 text-red-400" },
};

function invitationStatus(i: RecentInvitation): keyof typeof STATUS {
    if (i.invitation_status === "approved") return "accepted";
    if (i.invitation_status === "rejected") return "rejected";
    return i.expired ? "expired" : "pending";
}

function sentDate(ts: any) {
    const time = toDate(ts)?.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    return time ? `${formatDate(ts)} · ${time}` : "—";
}

function InvitationRow({ invitation, onResent }: { invitation: RecentInvitation; onResent: () => void }) {
    const { busy, resend } = useCreatorActions(invitation, onResent);
    const status = invitationStatus(invitation);
    const tier = MONETIZATION_TIERS.find((t) => t.value === invitation.monetization_tier)?.label.replace(/ \(.*/, "");
    const action = "inline-flex h-[24px] cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-blue-400 hover:text-blue-300 disabled:cursor-not-allowed disabled:opacity-50";

    return (
        <tr className={ROW}>
            <td className={`h-[73px] ${CELL}`}>
                <p title={invitation.email} className="truncate text-[14px] leading-[24px] font-medium text-white">{invitation.email}</p>
                <p className="text-[12px] leading-[16px] text-[#9CA3AF]">{tier ?? (invitation.name || "Creator")}</p>
            </td>
            <td className={`text-[14px] whitespace-nowrap text-[#9CA3AF] ${CELL}`}>{sentDate(invitation.sent_at)}</td>
            <td className={`text-center ${CELL}`}>
                <span className={`inline-flex h-[24px] items-center gap-1.5 rounded-full px-3 text-[12px] font-medium ${STATUS[status].classes}`}>
                    <span className="size-[6px] rounded-full bg-current" />
                    {STATUS[status].label}
                </span>
            </td>
            <td className={`text-right ${CELL}`}>
                {status === "accepted" ? (
                    // Placeholder: creator stats are not part of this release.
                    <button type="button" onClick={comingSoon} className={action}>View Stats</button>
                ) : (
                    <button type="button" disabled={busy} onClick={resend} className={action}>{busy ? "Resending…" : "Resend"}</button>
                )}
            </td>
        </tr>
    );
}

function InvitationRowSkeleton({ i }: { i: number }) {
    return (
        <tr className={ROW}>
            <td className={`h-[73px] ${CELL}`}>
                <Skeleton className={`h-[12px] ${["w-[164px]", "w-[202px]", "w-[148px]", "w-[186px]", "w-[172px]"][i]}`} />
                <Skeleton className={`mt-[9px] h-[9px] ${["w-[96px]", "w-[104px]", "w-[112px]", "w-[88px]", "w-[100px]"][i]}`} />
            </td>
            <td className={CELL}><Skeleton className="h-[12px] w-[126px]" /></td>
            <td className={CELL}><Skeleton className="mx-auto h-[24px] w-[84px] rounded-full" /></td>
            <td className={CELL}><Skeleton className="ml-auto h-[10px] w-[48px]" /></td>
        </tr>
    );
}

const LABEL = "mb-2 block text-[14px] leading-[20px] font-medium text-[#D1D5DB]";
const FIELD = "w-full rounded-[8px] border bg-[#0D1117] text-[16px] text-white placeholder-[#6B7280] outline-none transition-colors focus:border-blue-500";
const border = (error?: string) => (error ? "border-red-500" : "border-[#1E2433]");

export default function InviteCreatorScreen() {
    const [email, setEmail] = useState("");
    const [tier, setTier] = useState(MONETIZATION_TIERS[0].value);
    const [message, setMessage] = useState(DEFAULT_MESSAGE);
    const [emailError, setEmailError] = useState<string>();
    const [sending, setSending] = useState(false);

    const [invitations, setInvitations] = useState<RecentInvitation[] | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const refreshing = loading && !!invitations;

    const loadInvitations = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            setInvitations(await creatorsService.getRecentInvitations(5));
        } catch (e: any) {
            setError(e.message || "Failed to load invitations");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { loadInvitations(); }, [loadInvitations]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const invalid = validateEmail(email);
        setEmailError(invalid ?? undefined);
        if (invalid) return;

        setSending(true);
        try {
            await creatorsService.inviteCreator(email, message.trim() || DEFAULT_MESSAGE, tier);
            setEmail("");
            setTier(MONETIZATION_TIERS[0].value);
            setMessage(DEFAULT_MESSAGE);
            loadInvitations();
        } catch (e: any) {
            toast.error(e?.message || "Failed to send invitation");
        } finally {
            setSending(false);
        }
    };

    return (
        <AdminLayout title="Creators">
            <PageHeader
                title="Invite Creator"
                subtitle="Onboard new creators to the monetization pipeline. Invited users will receive access to their personalized analytics dashboard."
            />

            <div className={`mb-8 grid grid-cols-1 lg:grid-cols-[402fr_718fr] ${CARD}`}>
                <div className="flex flex-col items-center justify-center border-b border-[#1E2433] bg-blue-600/10 p-8 text-center lg:border-r lg:border-b-0">
                    <span className="mb-4 flex size-[96px] items-center justify-center rounded-full bg-blue-600/20 text-blue-400">
                        <Send size={40} strokeWidth={1.75} />
                    </span>
                    <h3 className="text-[20px] leading-[28px] font-bold text-white">Send Invitation</h3>
                    <p className="mt-1 text-[14px] leading-[20px] text-[#9CA3AF]">Growth awaits your new talent partners.</p>
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-6 p-4 sm:p-8">
                    <div>
                        <label htmlFor="invite-email" className={LABEL}>Creator Email Address</label>
                        <div className="relative">
                            <Mail size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-[#6B7280]" />
                            <input
                                id="invite-email"
                                type="email"
                                value={email}
                                onChange={(e) => { setEmail(e.target.value); setEmailError(undefined); }}
                                placeholder="e.g. creative.director@example.com"
                                aria-invalid={!!emailError}
                                className={`h-[56px] pr-4 pl-12 ${FIELD} ${border(emailError)}`}
                            />
                        </div>
                        {emailError && <p className="mt-2 text-[12px] text-red-400">{emailError}</p>}
                    </div>

                    <div>
                        <label htmlFor="invite-tier" className={LABEL}>Monetization Tier</label>
                        <div className="relative">
                            <select
                                id="invite-tier"
                                value={tier}
                                onChange={(e) => setTier(e.target.value)}
                                className={`h-[56px] cursor-pointer appearance-none pr-12 pl-4 ${FIELD} ${border()}`}
                            >
                                {MONETIZATION_TIERS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                            </select>
                            <ChevronDown size={20} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#9CA3AF]" />
                        </div>
                        <p className="mt-2 text-[12px] leading-[16px] text-[#9CA3AF]">
                            This setting defines the creator&apos;s revenue split from platform ads and sponsorship deals.
                        </p>
                    </div>

                    <div>
                        <label htmlFor="invite-message" className={LABEL}>Personal Message (Optional)</label>
                        <textarea
                            id="invite-message"
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            maxLength={MAX_MESSAGE}
                            placeholder="Hi there! We'd love to have you on the platform..."
                            className={`block h-[106px] resize-none px-4 py-4 leading-[24px] ${FIELD} ${border()}`}
                        />
                        <p className="mt-1 text-right text-[12px] text-[#9CA3AF]">{message.length}/{MAX_MESSAGE}</p>
                    </div>

                    <Button type="submit" busy={sending} disabled={!email} icon={<Send size={16} />} className="!h-[48px] w-full !text-[16px]">
                        {sending ? "Sending Invitation..." : "Send Invitation"}
                    </Button>
                </form>
            </div>

            <div className="mb-4 flex items-center justify-between gap-4 px-2">
                <h3 className="flex items-center gap-3 text-[20px] leading-[28px] font-bold text-white">
                    Recent Invitations
                    <Updating show={refreshing} />
                </h3>
                <Link href="/creators" className="shrink-0 text-[14px] font-semibold text-blue-400 hover:text-blue-300">View All</Link>
            </div>
            <ErrorBanner message={error} onRetry={loadInvitations} />
            {(invitations || !error) && (
                <div className={`${CARD} ${refreshingClass(refreshing)}`}>
                    <DataTable columns={COLUMNS} minWidth={820}>
                        {!invitations ? (
                            [0, 1, 2, 3, 4].map((i) => <InvitationRowSkeleton key={i} i={i} />)
                        ) : invitations.length === 0 ? (
                            <EmptyRow colSpan={4}>No invitations found</EmptyRow>
                        ) : (
                            invitations.map((i) => <InvitationRow key={i.id} invitation={i} onResent={loadInvitations} />)
                        )}
                    </DataTable>
                </div>
            )}
        </AdminLayout>
    );
}
