"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Download, UserPlus } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import DataTable, { CARD, EmptyRow } from "@/components/admin/DataTable";
import PageHeader from "@/components/admin/PageHeader";
import Pagination from "@/components/admin/Pagination";
import { STATUS_MAP } from "@/components/admin/StatusBadge";
import CreatorRow, { CreatorRowSkeleton } from "@/components/creator/creatorrow";
import { Button } from "@/components/ui/Button";
import { ErrorBanner, refreshingClass, Updating } from "@/components/ui/LoadState";
import { Skeleton } from "@/components/ui/Skeleton";
import { downloadCsv } from "@/lib/csv";
import { formatDate } from "@/lib/format";
import { useCreators } from "@/modules/creators/hooks/useCreators";
import { creatorsService } from "@/modules/creators/services/creators.service";

const PAGE_SIZE = 15;

const COLUMNS = [
    { label: "Creator", width: "w-[36%]" },
    { label: "Status", width: "w-[19%]" },
    { label: "Join Date", width: "w-[19%]" },
    { label: "Actions", width: "w-[26%]", align: "right" as const },
];

export default function CreatorsPage() {
    const { creators, setStatus, loading, error, retry, total, currentPage, totalPages, reachablePages, goToPage } = useCreators(PAGE_SIZE);
    const [exporting, setExporting] = useState(false);
    const initial = !creators && !error;
    const refreshing = loading && !!creators;

    const exportCsv = async () => {
        setExporting(true);
        try {
            const all = await creatorsService.getAllCreators();
            downloadCsv("creators", [
                ["Name", "Email", "Handle", "Status", "Join Date"],
                ...all.map((c) => [
                    c.name, c.email, c.handle, (STATUS_MAP[c.invitation_status] ?? STATUS_MAP.notInvited).label, formatDate(c.created_at),
                ]),
            ]);
        } catch (e) {
            console.error("Creators export failed:", e);
            toast.error("Failed to export creators");
        } finally {
            setExporting(false);
        }
    };

    return (
        <AdminLayout title="Creators">
            <PageHeader
                title={<span className="flex flex-wrap items-center gap-x-4">Creators Lists<Updating show={refreshing} /></span>}
                subtitle={
                    <>
                        Manage and monitor{" "}
                        {creators
                            ? total.toLocaleString("en-US")
                            : initial && <Skeleton className="!inline-block h-[11px] w-[36px] align-middle" />}{" "}
                        platform creators and their monetization status.
                    </>
                }
            >
                <Link href="/creators/invite" className="inline-flex h-[44px] items-center gap-2.5 rounded-[8px] bg-blue-600 px-4 text-[14px] font-semibold text-white transition-colors hover:bg-blue-500">
                    <UserPlus size={16} />
                    Invite Creator
                </Link>
                <Button variant="secondary" icon={<Download size={16} />} busy={exporting} onClick={exportCsv}>Export CSV</Button>
            </PageHeader>

            <ErrorBanner message={error} onRetry={retry} />

            {(initial || creators) && (
                <div className={CARD}>
                    <div className={refreshingClass(refreshing)}>
                        <DataTable columns={COLUMNS} minWidth={860}>
                            {!creators ? (
                                [0, 1, 2, 3, 4, 5].map((i) => <CreatorRowSkeleton key={i} i={i} />)
                            ) : creators.length === 0 ? (
                                <EmptyRow colSpan={4}>No creators found</EmptyRow>
                            ) : (
                                creators.map((creator) => (
                                    <CreatorRow key={creator.id} creator={creator} onStatusUpdated={setStatus} />
                                ))
                            )}
                        </DataTable>
                    </div>
                    {!!creators?.length && (
                        <Pagination
                            currentPage={currentPage}
                            totalPages={totalPages}
                            reachablePages={reachablePages}
                            total={total}
                            pageSize={PAGE_SIZE}
                            onPage={goToPage}
                            loading={loading}
                            noun="creators"
                        />
                    )}
                </div>
            )}
        </AdminLayout>
    );
}
