"use client";

import { useState } from "react";
import { Ban, Check, Eye, Mail } from "lucide-react";
import Avatar from "@/components/admin/Avatar";
import CategoryBadge from "@/components/admin/CategoryBadge";
import { CELL, ROW } from "@/components/admin/DataTable";
import StatusBadge, { STATUS_MAP } from "@/components/admin/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Skeleton, SkeletonButton } from "@/components/ui/Skeleton";
import { formatDate } from "@/lib/format";
import { Creator, creatorsService, InvitationStatus } from "@/modules/creators/services/creators.service";
import Link from "next/link";
import ActionMenu from "./actionbar";

export type StatusUpdated = (creatorId: string, status: InvitationStatus) => void;

/** Status changes and resends for one creator. The service shows the success and error toasts. */
export function useCreatorActions(creator: Creator, onStatusUpdated?: StatusUpdated) {
    const [busy, setBusy] = useState(false);

    const run = async (action: () => Promise<InvitationStatus | undefined>) => {
        setBusy(true);
        try {
            const status = await action();
            if (status) onStatusUpdated?.(creator.id, status);
        } catch (e) {
            console.error("Creator action failed:", e);
        } finally {
            setBusy(false);
        }
    };

    return {
        busy,
        setStatus: (status: InvitationStatus) => run(async () => {
            await creatorsService.updateCreatorStatus(creator.id, status);
            return status;
        }),
        resend: () => run(async () => (await creatorsService.resendInvite(creator.email))?.status),
    };
}

function CreatorIdentity({ creator, avatarClass, children }: { creator: Creator; avatarClass?: string; children?: React.ReactNode }) {
    const name = creator.name || creator.handle || "Unnamed Creator";
    return (
        <div className="flex items-center gap-3">
            <Avatar name={creator.name || creator.email} src={creator.profile_url} className={avatarClass} />
            <div className="min-w-0">
                <div className="flex items-center gap-2 text-[14px] leading-[20px] font-semibold text-white">
                    <span className="truncate">{name}</span>
                    {children}
                </div>
                <p title={creator.email} className="truncate text-[12px] leading-[16px] text-[#9CA3AF]">{creator.email}</p>
            </div>
        </div>
    );
}

/** Row on the Creators page: Creator, Status, Join Date, Actions. */
export default function CreatorRow({ creator, onStatusUpdated }: { creator: Creator; onStatusUpdated: StatusUpdated }) {
    const { busy, setStatus, resend } = useCreatorActions(creator, onStatusUpdated);
    const status = creator.invitation_status;

    return (
        <tr className={`${ROW} transition-colors hover:bg-white/[0.02]`}>
            <td className={`h-[81px] ${CELL}`}>
                <CreatorIdentity creator={creator} avatarClass="size-[40px] text-[13px]">
                    <Eye size={14} className="shrink-0 text-[#6B7280]" />
                </CreatorIdentity>
            </td>
            <td className={CELL}><StatusBadge status={status} /></td>
            <td className={`text-[14px] whitespace-nowrap text-[#9CA3AF] ${CELL}`}>{formatDate(creator.created_at)}</td>
            <td className={CELL}>
                <div className="flex items-center justify-end gap-2">
                    {status === "approved" && (
                        <Button size="sm" variant="secondary" busy={busy} icon={<Ban size={13} />} onClick={() => setStatus("inactive")}>Disable</Button>
                    )}
                    {(status === "blocked" || status === "inactive") && (
                        <Button size="sm" variant="secondary" busy={busy} icon={<Check size={13} />} onClick={() => setStatus("approved")}>Enable</Button>
                    )}
                    {(status === "pending" || status === "rejected") && (
                        <Button size="sm" variant="secondary" busy={busy} icon={<Mail size={13} />} onClick={resend}>Resend Invite</Button>
                    )}
                    {status === "pending" && (
                        <ActionMenu
                            actions={[
                                { label: "Block", onClick: () => setStatus("blocked") },
                                { label: "Deactivate", onClick: () => setStatus("inactive"), danger: true },
                            ]}
                        />
                    )}
                </div>
            </td>
        </tr>
    );
}

/** Row on the dashboard: Creator, Join Date, Category, Status, Action. */
export function SignupRow({ creator, onStatusUpdated }: { creator: Creator; onStatusUpdated: StatusUpdated }) {
    const { setStatus, resend } = useCreatorActions(creator, onStatusUpdated);
    const status = creator.invitation_status;
    const { label, dotColor } = STATUS_MAP[status] ?? STATUS_MAP.notInvited;

    return (
        <tr className={`${ROW} transition-colors hover:bg-white/[0.02]`}>
            <td className={`h-[69px] ${CELL}`}><CreatorIdentity creator={creator} /></td>
            <td className={`text-[14px] whitespace-nowrap text-[#9CA3AF] ${CELL}`}>{formatDate(creator.created_at)}</td>
            <td className={CELL}>
                {creator.categories?.length ? <CategoryBadge label={creator.categories[0]} /> : <span className="text-[#6B7280]">—</span>}
            </td>
            <td className={`text-center ${CELL}`}>
                <span role="img" aria-label={label} title={label} className={`inline-block size-[8px] rounded-full ${dotColor}`} />
            </td>
            <td className={CELL}>
                <div className="flex justify-end">
                    {status === "pending" ? (
                        <Link href="/creators" className="inline-flex h-[28px] items-center rounded-[6px] bg-blue-600 px-3 text-[12px] font-semibold text-white transition-colors hover:bg-blue-500">
                            Review
                        </Link>
                    ) : status === "approved" ? (
                        <ActionMenu actions={[{ label: "Deactivate", onClick: () => setStatus("inactive"), danger: true }]} />
                    ) : status === "rejected" ? (
                        <ActionMenu actions={[{ label: "Resend Invite", onClick: resend }]} />
                    ) : (status === "blocked" || status === "inactive") && (
                        <ActionMenu actions={[{ label: "Activate", onClick: () => setStatus("approved") }]} />
                    )}
                </div>
            </td>
        </tr>
    );
}

// ── Loading rows ───────────────────────────────────────────────────────────

const NAMES = ["w-[120px]", "w-[92px]", "w-[136px]", "w-[104px]", "w-[126px]", "w-[84px]"];
const EMAILS = ["w-[150px]", "w-[128px]", "w-[142px]", "w-[160px]", "w-[118px]", "w-[136px]"];

function IdentitySkeleton({ i, avatar }: { i: number; avatar: string }) {
    return (
        <div className="flex items-center gap-3">
            <Skeleton className={`shrink-0 rounded-full ${avatar}`} />
            <div>
                <Skeleton className={`h-[12px] ${NAMES[i % 6]}`} />
                <Skeleton className={`mt-[9px] h-[9px] ${EMAILS[i % 6]}`} />
            </div>
        </div>
    );
}

export function CreatorRowSkeleton({ i }: { i: number }) {
    return (
        <tr className={ROW}>
            <td className={`h-[81px] ${CELL}`}><IdentitySkeleton i={i} avatar="size-[40px]" /></td>
            <td className={CELL}><Skeleton className="h-[24px] w-[84px] rounded-full" /></td>
            <td className={CELL}><Skeleton className="h-[12px] w-[82px]" /></td>
            <td className={CELL}>
                <div className="flex justify-end">
                    <SkeletonButton variant="secondary" className={`h-[30px] ${i % 2 ? "w-[125px]" : "w-[90px]"}`} label={i % 2 ? "w-[72px]" : "w-[40px]"} />
                </div>
            </td>
        </tr>
    );
}

export function SignupRowSkeleton({ i }: { i: number }) {
    return (
        <tr className={ROW}>
            <td className={`h-[69px] ${CELL}`}><IdentitySkeleton i={i} avatar="size-[32px]" /></td>
            <td className={CELL}><Skeleton className="h-[12px] w-[82px]" /></td>
            <td className={CELL}><Skeleton className={`h-[22px] rounded-[4px] ${["w-[63px]", "w-[108px]", "w-[84px]"][i % 3]}`} /></td>
            <td className={CELL}><Skeleton className="mx-auto size-[8px] rounded-full" /></td>
            <td className={CELL}><Skeleton className="ml-auto h-[28px] w-[66px]" /></td>
        </tr>
    );
}
