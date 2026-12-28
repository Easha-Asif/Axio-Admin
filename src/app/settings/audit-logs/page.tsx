"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { ChevronDown, Download, SlidersHorizontal } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import Avatar from "@/components/admin/Avatar";
import DataTable, { CARD, CELL, EmptyRow, ROW } from "@/components/admin/DataTable";
import PageHeader from "@/components/admin/PageHeader";
import Pagination from "@/components/admin/Pagination";
import { Button } from "@/components/ui/Button";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import { ErrorBanner } from "@/components/ui/LoadState";
import { Skeleton, SkeletonButton } from "@/components/ui/Skeleton";
import { downloadCsv } from "@/lib/csv";
import { ALL_TIME, DateRange, inRange } from "@/lib/dateRange";
import { formatDate, formatTime, toDate } from "@/lib/format";
import { auditTitle, auditValue } from "@/modules/settings/audit";
import { AuditLogEntry, settingsService } from "@/modules/settings/services/settings.service";

const PAGE_SIZE = 10;
/** Filtering and paging happen in the browser, over the most recent entries. */
const MAX_ENTRIES = 500;

const ACTIONS = [
    { value: null, label: "All" },
    { value: "updated", label: "Updated" },
    { value: "published", label: "Published" },
    { value: "saved as draft", label: "Saved as draft" },
];

const ACTION_CLASSES: Record<string, string> = {
    updated: "bg-blue-500/10 text-blue-400",
    published: "bg-emerald-500/10 text-emerald-400",
    "saved as draft": "bg-amber-500/10 text-amber-400",
};

const COLUMNS = [
    { label: "Timestamp", width: "w-[14%]" },
    { label: "Admin User", width: "w-[19%]" },
    { label: "Action", width: "w-[23%]" },
    { label: "Resource ID", width: "w-[20%]" },
    { label: "IP Address", width: "w-[13%]" },
    { label: "Details", width: "w-[11%]", align: "right" as const },
];

function AuditRow({ entry }: { entry: AuditLogEntry }) {
    const [open, setOpen] = useState(false);
    return (
        <Fragment>
            <tr className={`${ROW} transition-colors hover:bg-white/[0.02]`}>
                <td className={`h-[76px] whitespace-nowrap ${CELL}`}>
                    <p className="text-[12px] leading-[16px] font-medium text-white">{formatDate(entry.changed_at)}</p>
                    <p className="font-mono text-[10px] leading-[15px] text-[#9CA3AF]">{formatTime(entry.changed_at)}</p>
                </td>
                <td className={CELL}>
                    <div className="flex items-center gap-2 text-[12px] font-medium text-white">
                        <Avatar name={entry.changed_by || "?"} className="size-[24px] text-[9px]" />
                        <span className="min-w-0 truncate">{entry.changed_by || "Not recorded"}</span>
                    </div>
                </td>
                <td className={CELL}>
                    <span className={`inline-block rounded-[4px] px-2 text-[10px] leading-[19px] font-bold whitespace-nowrap ${ACTION_CLASSES[entry.action] ?? "bg-[#1E2433] text-[#9CA3AF]"}`}>
                        {auditTitle(entry)}
                    </span>
                </td>
                <td className={CELL}>
                    <code className="rounded-[4px] border border-[#1E2433] bg-[#0D1117] px-2.5 py-1.5 font-mono text-[10px] whitespace-nowrap text-[#D1D5DB]">{entry.field}</code>
                </td>
                {/* Placeholder: IP addresses are not recorded yet */}
                <td className={`text-[12px] text-[#9CA3AF] ${CELL}`}>—</td>
                <td className={`text-right ${CELL}`}>
                    <button type="button" aria-label="Show details" aria-expanded={open} onClick={() => setOpen(!open)} className="cursor-pointer rounded-[6px] p-1.5 text-[#9CA3AF] hover:bg-[#1E2433] hover:text-white">
                        <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
                    </button>
                </td>
            </tr>
            {open && (
                <tr className={`bg-[#0D1117]/60 ${ROW}`}>
                    <td colSpan={6} className={`py-4 text-[12px] break-words text-[#9CA3AF] ${CELL}`}>
                        <span className="text-white">{auditValue(entry, entry.old_value)}</span> → <span className="text-emerald-400">{auditValue(entry, entry.new_value)}</span>
                    </td>
                </tr>
            )}
        </Fragment>
    );
}

function AuditRowSkeleton({ i }: { i: number }) {
    return (
        <tr className={ROW}>
            <td className={`h-[76px] ${CELL}`}>
                <Skeleton className="h-[12px] w-[74px]" />
                <Skeleton className="mt-[9px] h-[9px] w-[58px]" />
            </td>
            <td className={CELL}>
                <div className="flex items-center gap-2">
                    <Skeleton className="size-[24px] shrink-0 rounded-full" />
                    <Skeleton className={`h-[12px] ${["w-[82px]", "w-[95px]", "w-[65px]", "w-[88px]", "w-[74px]", "w-[100px]"][i]}`} />
                </div>
            </td>
            <td className={CELL}><Skeleton className={`h-[19px] rounded-[4px] ${["w-[99px]", "w-[120px]", "w-[107px]"][i % 3]}`} /></td>
            <td className={CELL}><Skeleton className={`h-[27px] rounded-[4px] ${["w-[113px]", "w-[98px]", "w-[126px]"][i % 3]}`} /></td>
            <td className={CELL}><Skeleton className="h-[12px] w-[70px]" /></td>
            <td className={CELL}><Skeleton className="ml-auto size-[26px] rounded-[6px]" /></td>
        </tr>
    );
}

export default function AuditLogsPage() {
    const [entries, setEntries] = useState<AuditLogEntry[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [range, setRange] = useState<DateRange>(ALL_TIME);
    const [action, setAction] = useState<string | null>(null);
    const [advanced, setAdvanced] = useState(false);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    const load = useCallback(async () => {
        setError(null);
        try {
            setEntries(await settingsService.getRecentAuditLog(MAX_ENTRIES));
        } catch (e: any) {
            setError(e.message || "Failed to load audit logs");
        }
    }, []);

    useEffect(() => { load(); }, [load]);
    useEffect(() => { setPage(1); }, [range, action, search]);

    const q = search.trim().toLowerCase();
    const filtered = entries?.filter((e) =>
        (!action || e.action === action) &&
        inRange(toDate(e.changed_at), range) &&
        [auditTitle(e), e.field, e.changed_by, e.old_value, e.new_value].some((text) => (text ?? "").toLowerCase().includes(q))
    );

    const exportCsv = () => downloadCsv("audit-logs", [
        ["Date", "Time", "Admin User", "Action", "Resource ID", "Old Value", "New Value"],
        ...(filtered ?? []).map((e) => [
            formatDate(e.changed_at), formatTime(e.changed_at), e.changed_by, auditTitle(e), e.field, e.old_value, e.new_value,
        ]),
    ]);

    return (
        <AdminLayout title="Settings" dateRange={<DateRangePicker value={range} onChange={setRange} />}>
            <PageHeader title="System Audit Logs" subtitle="Accountability trail for all administrative platform adjustments.">
                <Dropdown
                    trigger={(props) => (
                        <Button {...props} variant="secondary" className="!text-[12px]">
                            Action: {ACTIONS.find((a) => a.value === action)!.label}
                            <ChevronDown size={14} />
                        </Button>
                    )}
                >
                    {(close) => ACTIONS.map(({ value, label }) => (
                        <DropdownItem key={label} active={action === value} onClick={() => { setAction(value); close(); }}>{label}</DropdownItem>
                    ))}
                </Dropdown>
                <Button variant="secondary" aria-expanded={advanced} icon={<SlidersHorizontal size={14} />} className="!text-[12px]" onClick={() => { setAdvanced(!advanced); setSearch(""); }}>
                    Advanced
                </Button>
                {entries || error
                    ? <Button className="w-[143px]" icon={<Download size={16} />} disabled={!filtered?.length} onClick={exportCsv}>Export Data</Button>
                    : <SkeletonButton className="h-[44px] w-[143px]" label="w-[78px]" />}
            </PageHeader>

            {advanced && (
                <input
                    type="search"
                    autoFocus
                    aria-label="Search audit logs"
                    placeholder="Search by admin, resource or value..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="mb-6 h-[48px] w-full rounded-[8px] border border-[#1E2433] bg-[#131B2E] px-4 text-[14px] text-white placeholder-[#6B7280] outline-none focus:border-blue-500"
                />
            )}

            <ErrorBanner message={error} onRetry={load} />

            {(filtered || !error) && (
                <div className={CARD}>
                    <DataTable columns={COLUMNS} minWidth={1060}>
                        {!filtered ? (
                            [0, 1, 2, 3, 4, 5].map((i) => <AuditRowSkeleton key={i} i={i} />)
                        ) : filtered.length === 0 ? (
                            <EmptyRow colSpan={6}>{entries?.length ? "No log entries match your filters." : "No changes recorded yet."}</EmptyRow>
                        ) : (
                            filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((entry) => <AuditRow key={entry.id} entry={entry} />)
                        )}
                    </DataTable>
                    {!!filtered?.length && (
                        <Pagination
                            currentPage={page}
                            totalPages={Math.ceil(filtered.length / PAGE_SIZE)}
                            total={filtered.length}
                            pageSize={PAGE_SIZE}
                            onPage={setPage}
                            noun="results"
                        />
                    )}
                </div>
            )}
            {entries?.length === MAX_ENTRIES && (
                <p className="mt-3 text-[12px] text-[#9CA3AF]">Showing the {MAX_ENTRIES} most recent changes.</p>
            )}
        </AdminLayout>
    );
}
