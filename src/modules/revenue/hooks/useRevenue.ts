import { useCallback, useEffect, useState } from "react";
import { DocumentSnapshot } from "firebase/firestore";
import { DateRange } from "@/lib/dateRange";
import { useCursorPagination } from "@/lib/useCursorPagination";
import { RevenueRecord, revenueService } from "../services/revenue.service";

const PAGE_SIZE = 10;

export const useRevenue = (range: DateRange) => {
    const [records, setRecords] = useState<RevenueRecord[] | null>(null);
    const [recordsError, setRecordsError] = useState<string | null>(null);

    const loadRecords = useCallback(async () => {
        setRecordsError(null);
        try {
            setRecords(await revenueService.getRevenueRecords());
        } catch (e: any) {
            setRecordsError(e.message || "Failed to load revenue stats");
        }
    }, []);

    useEffect(() => { loadRecords(); }, [loadRecords]);

    const fetcher = useCallback(
        async (cursor: DocumentSnapshot | null) => {
            const { transactions, lastDoc, total } = await revenueService.getTransactions(PAGE_SIZE, cursor, range);
            return { items: transactions, lastDoc, total };
        },
        [range]
    );

    return {
        records,
        recordsError,
        loadRecords,
        transactions: useCursorPagination(fetcher, PAGE_SIZE),
        PAGE_SIZE,
    };
};
