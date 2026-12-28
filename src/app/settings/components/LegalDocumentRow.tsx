import { ExternalLink, FileText } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Skeleton, SkeletonButton } from "@/components/ui/Skeleton";
import { formatDate } from "@/lib/format";
import { LegalDocument } from "@/modules/settings/services/settings.service";

export function LegalRow({ label, slug, document, error, onEdit, onRetry }: {
    label: string;
    /** Public page path segment, such as "privacy-policy". */
    slug: string;
    /** Undefined while loading. */
    document?: LegalDocument;
    error?: string;
    onEdit: () => void;
    onRetry: () => void;
}) {
    const draft = document?.status !== "published";
    return (
        <div className="flex min-h-[89px] flex-wrap items-center justify-between gap-3 border-b border-[#1E2433] px-4 py-4 last:border-b-0 sm:px-6">
            <div className="flex min-w-0 items-center gap-4">
                <span className="flex size-[40px] shrink-0 items-center justify-center rounded-[8px] bg-[#1E2433] text-[#9CA3AF]">
                    <FileText size={18} />
                </span>
                <div className="min-w-0">
                    <p className="text-[16px] leading-[24px] font-semibold text-white">{label}</p>
                    <div className="flex h-[16px] items-center text-[12px] text-[#9CA3AF]">
                        {document
                            ? draft ? `Draft version ${document.version ?? "1.0"}` : `Last updated: ${formatDate(document.updated_at)}`
                            : error
                                ? <span className="truncate text-red-400" title={error}>Couldn&apos;t load this document</span>
                                : <Skeleton strong className="h-[10px] w-[148px]" />}
                    </div>
                </div>
            </div>
            <div className="flex items-center gap-2">
                <a
                    href={`/legal/${slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-[30px] items-center gap-2 rounded-[8px] border border-[#1E2433] px-3 text-[12px] font-semibold text-[#D1D5DB] transition-colors hover:border-[#2E3A4E] hover:text-white"
                >
                    <ExternalLink size={13} />
                    Preview
                </a>
                {document
                    // Publish opens the editor, so nothing goes live without a last look.
                    ? <Button size="sm" className="w-[68px]" onClick={onEdit}>{draft ? "Publish" : "Edit"}</Button>
                    : error
                        ? <Button size="sm" className="w-[68px]" variant="secondary" onClick={onRetry}>Retry</Button>
                        : <SkeletonButton className="h-[30px] w-[68px]" icon={false} label="w-[28px]" />}
            </div>
        </div>
    );
}
