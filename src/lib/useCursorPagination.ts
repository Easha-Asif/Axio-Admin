import { useCallback, useEffect, useRef, useState } from "react";
import { DocumentSnapshot } from "firebase/firestore";

export interface CursorPage<T> {
    items: T[];
    lastDoc: DocumentSnapshot | null;
    total: number;
}

/**
 * Firestore cursor pagination. Reloads from page 1 whenever `fetcher` changes, so
 * callers must memoize it. Rows stay in place while another page loads.
 */
export function useCursorPagination<T>(
    fetcher: (cursor: DocumentSnapshot | null) => Promise<CursorPage<T>>,
    pageSize: number
) {
    const [items, setItems] = useState<T[] | null>(null);
    const [total, setTotal] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    // cursors[n] is the document that page n + 1 starts after.
    const [cursors, setCursors] = useState<(DocumentSnapshot | null)[]>([null]);
    const request = useRef(0);
    // What the latest load asked for, so a retry repeats it instead of going back to page 1.
    const attempt = useRef<{ page: number; known: (DocumentSnapshot | null)[] }>({ page: 1, known: [null] });

    const load = useCallback(async (page: number, known: (DocumentSnapshot | null)[]) => {
        const id = ++request.current;
        attempt.current = { page, known };
        setLoading(true);
        setError(null);
        try {
            const result = await fetcher(known[page - 1]);
            if (id !== request.current) return;
            const next = known.slice(0, page);
            if (result.lastDoc) next.push(result.lastDoc);
            // Keep cursors for pages already visited further on.
            setCursors(known.length > next.length ? known : next);
            setItems(result.items);
            setTotal(result.total);
            setCurrentPage(page);
        } catch (e: any) {
            if (id === request.current) setError(e.message || "Failed to load data");
        } finally {
            if (id === request.current) setLoading(false);
        }
    }, [fetcher]);

    useEffect(() => {
        load(1, [null]);
    }, [load]);

    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    return {
        items,
        setItems,
        total,
        currentPage,
        totalPages,
        /** Highest page number that can be opened directly. */
        reachablePages: Math.min(cursors.length, totalPages),
        goToPage: (page: number) => {
            if (page >= 1 && page <= cursors.length) load(page, cursors);
        },
        retry: () => load(attempt.current.page, attempt.current.known),
        loading,
        error,
    };
}
