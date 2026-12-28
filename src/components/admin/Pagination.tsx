import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    total: number;
    pageSize: number;
    onPage: (page: number) => void;
    /** Highest page that can be opened directly. Defaults to all of them. */
    reachablePages?: number;
    loading?: boolean;
    /** What is being counted, such as "creators". */
    noun: string;
}

function visiblePages(current: number, total: number): (number | "...")[] {
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: (number | "...")[] = [1];
    if (current > 3) pages.push("...");
    for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) pages.push(i);
    if (current < total - 2) pages.push("...");
    pages.push(total);
    return pages;
}

const BUTTON = "flex size-[32px] cursor-pointer items-center justify-center rounded-[8px] border text-[12px] font-medium transition-colors disabled:cursor-not-allowed";
const IDLE = "border-[#1E2433] text-[#9CA3AF] hover:border-[#2E3A4E] hover:text-white disabled:opacity-40";

export default function Pagination({
    currentPage, totalPages, total, pageSize, onPage, reachablePages = totalPages, loading, noun,
}: PaginationProps) {
    const from = (currentPage - 1) * pageSize + 1;
    const to = Math.min(currentPage * pageSize, total);

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2433] px-4 py-4 sm:px-6">
            <p className="text-[12px] text-[#9CA3AF]">
                Showing {from} - {to} of {total.toLocaleString("en-US")} {noun}
            </p>
            <nav aria-label="Pagination" className="flex items-center gap-1">
                <button type="button" aria-label="Previous page" disabled={currentPage <= 1 || loading} onClick={() => onPage(currentPage - 1)} className={`${BUTTON} ${IDLE}`}>
                    <ChevronLeft size={14} />
                </button>
                {visiblePages(currentPage, totalPages).map((p, i) =>
                    p === "..." ? (
                        <span key={`gap-${i}`} className="w-[24px] text-center text-[12px] text-[#6B7280]">…</span>
                    ) : (
                        <button
                            key={p}
                            type="button"
                            aria-current={p === currentPage ? "page" : undefined}
                            disabled={loading || p > reachablePages}
                            onClick={() => p !== currentPage && onPage(p)}
                            className={`${BUTTON} ${p === currentPage ? "border-blue-600 bg-blue-600 text-white" : IDLE}`}
                        >
                            {p}
                        </button>
                    )
                )}
                <button type="button" aria-label="Next page" disabled={currentPage >= totalPages || loading} onClick={() => onPage(currentPage + 1)} className={`${BUTTON} ${IDLE}`}>
                    <ChevronRight size={14} />
                </button>
            </nav>
        </div>
    );
}
