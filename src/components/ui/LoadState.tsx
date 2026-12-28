import { AlertCircle } from "lucide-react";
import { Spinner } from "./Button";

/** Shown beside a section heading while data that is already on screen refreshes. */
export function Updating({ show }: { show: boolean }) {
    if (!show) return null;
    return (
        <span role="status" className="inline-flex items-center gap-1.5 text-[12px] font-normal text-[#9CA3AF]">
            <Spinner className="size-[11px]" />
            Updating…
        </span>
    );
}

export function ErrorBanner({ message, onRetry, className = "mb-6" }: {
    message: string | null;
    onRetry: () => void;
    className?: string;
}) {
    if (!message) return null;
    return (
        <div role="alert" className={`flex items-center gap-2 rounded-[8px] border border-red-500/30 bg-red-500/10 p-3 text-[13px] text-red-400 ${className}`}>
            <AlertCircle size={15} className="shrink-0" />
            <span className="min-w-0 break-words">{message}</span>
            <button type="button" onClick={onRetry} className="ml-auto shrink-0 cursor-pointer text-[12px] font-semibold underline hover:text-red-300">
                Retry
            </button>
        </div>
    );
}

/** Content that stays on screen, dimmed, while it refreshes. */
export const refreshingClass = (refreshing: boolean) =>
    `transition-opacity duration-200 ${refreshing ? "opacity-60" : ""}`;
