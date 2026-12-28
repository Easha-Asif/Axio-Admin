"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";

/** Tag chips with an inline "Add Keyword" input. */
export function KeywordsField({ keywords, onChange }: { keywords: string[]; onChange: (k: string[]) => void }) {
    const [draft, setDraft] = useState<string | null>(null);
    const chip = "inline-flex h-[26px] items-center gap-2 rounded-[6px] border px-3 text-[12px]";

    const commit = () => {
        const keyword = draft?.trim();
        if (keyword && !keywords.some((k) => k.toLowerCase() === keyword.toLowerCase())) onChange([...keywords, keyword]);
        setDraft(null);
    };

    return (
        <div className="flex min-h-[128px] flex-wrap content-start gap-2 rounded-[8px] border border-[#1E2433] bg-[#0D1117] p-4">
            {keywords.map((k) => (
                <span key={k} className={`${chip} border-blue-600/30 bg-blue-600/10 text-blue-300`}>
                    {k}
                    <button type="button" aria-label={`Remove ${k}`} onClick={() => onChange(keywords.filter((x) => x !== k))} className="cursor-pointer hover:text-white">
                        <X size={12} />
                    </button>
                </span>
            ))}
            {draft === null ? (
                <button type="button" onClick={() => setDraft("")} className={`${chip} cursor-pointer border-dashed border-[#374151] text-[#9CA3AF] hover:text-white`}>
                    <Plus size={12} />
                    Add Keyword
                </button>
            ) : (
                <input
                    autoFocus
                    aria-label="New keyword"
                    value={draft}
                    maxLength={40}
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={commit}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") { e.preventDefault(); commit(); }
                        if (e.key === "Escape") setDraft(null);
                    }}
                    className={`${chip} w-[150px] border-blue-500 bg-transparent text-white outline-none`}
                />
            )}
        </div>
    );
}
