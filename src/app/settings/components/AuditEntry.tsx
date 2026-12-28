import { Skeleton } from "@/components/ui/Skeleton";
import { auditTitle, auditValue, timeAgo } from "@/modules/settings/audit";
import { AuditLogEntry } from "@/modules/settings/services/settings.service";

function TimelineItem({ children }: { children: React.ReactNode }) {
    return (
        <li className="relative pb-6 pl-6 last:pb-0">
            <span className="absolute top-[14px] bottom-0 left-[3.5px] w-px bg-[#1E2433]" />
            <span className="absolute top-[6px] left-0 size-[8px] rounded-full bg-blue-500" />
            {children}
        </li>
    );
}

export function AuditEntry({ entry }: { entry: AuditLogEntry }) {
    return (
        <TimelineItem>
            <p className="text-[12px] leading-[16px] font-bold text-white">{auditTitle(entry)}</p>
            <p className="text-[10px] leading-[15px] break-words text-[#9CA3AF]">
                {timeAgo(entry.changed_at)}{entry.changed_by ? ` • ${entry.changed_by}` : ""}
            </p>
            {entry.old_value !== entry.new_value && (
                <p className="mt-1 rounded-[4px] bg-[#0D1117] px-1.5 py-1.5 text-[10px] leading-[15px] break-words text-[#9CA3AF]">
                    {auditValue(entry, entry.old_value)} → <span className="text-emerald-400">{auditValue(entry, entry.new_value)}</span>
                </p>
            )}
        </TimelineItem>
    );
}

export function AuditEntrySkeleton({ i }: { i: number }) {
    return (
        <TimelineItem>
            <Skeleton strong className={`mt-[1px] h-[12px] ${["w-[164px]", "w-[142px]", "w-[176px]"][i % 3]}`} />
            <Skeleton strong className={`mt-[7px] h-[9px] ${["w-[126px]", "w-[104px]", "w-[118px]"][i % 3]}`} />
            <Skeleton strong className="mt-[6px] h-[27px] w-full rounded-[4px]" />
        </TimelineItem>
    );
}
