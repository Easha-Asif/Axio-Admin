"use client";

import { useCallback, useEffect, useState } from "react";
import { ErrorBanner } from "@/components/ui/LoadState";
import { Skeleton } from "@/components/ui/Skeleton";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import Link from "next/link";

type LegalType = "terms-of-service" | "privacy-policy" | "creator-agreement";

const TYPE_MAP: Record<LegalType, string> = {
    "terms-of-service": "terms_of_service",
    "privacy-policy": "privacy_policy",
    "creator-agreement": "creator_agreement",
};

const TITLE_MAP: Record<LegalType, string> = {
    "terms-of-service": "Terms of Service",
    "privacy-policy": "Privacy Policy",
    "creator-agreement": "Creator Agreement",
};

export default function PublicLegalPage({ type }: { type: LegalType }) {
    const [content, setContent] = useState<string | null>(null);
    const [status, setStatus] = useState<"draft" | "published" | null>(null);
    const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
    const [version, setVersion] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const dbKey = TYPE_MAP[type];
    const title = TITLE_MAP[type];

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const snap = await getDoc(doc(db, "legal_documents", dbKey));
            if (snap.exists()) {
                const data = snap.data();
                setContent(data.content || "");
                setStatus(data.status || "draft");
                setVersion(data.version || null);
                setUpdatedAt(data.updated_at?.toDate ? data.updated_at.toDate() : null);
            } else {
                setContent("<p>This document has not been published yet.</p>");
                setStatus("draft");
            }
        } catch {
            setError("Failed to load this document. Please try again later.");
        } finally {
            setLoading(false);
        }
    }, [dbKey]);

    useEffect(() => { load(); }, [load]);

    return (
        <div className="min-h-screen bg-[#0D1117]">
            {/* Top Bar */}
            <header className="border-b border-[#1E2433] bg-[#0D1117]/90 backdrop-blur-sm sticky top-0 z-10">
                <div className="max-w-4xl mx-auto px-5 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Link href="/" className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-blue-500 flex items-center justify-center">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
                                    <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                            </div>
                            <span className="text-white font-semibold text-[13px]">AXIO</span>
                        </Link>
                        <span className="text-[#374151]">/</span>
                        <span className="text-[#6B7280] text-[13px]">{title}</span>
                    </div>
                    <div className="flex items-center gap-3">
                        {status === "draft" && (
                            <span className="text-[9px] font-bold px-2 py-1 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                DRAFT — NOT PUBLISHED
                            </span>
                        )}
                        {version && (
                            <span className="text-[11px] text-[#4B5563]">v{version}</span>
                        )}
                    </div>
                </div>
            </header>

            {/* Content */}
            <main className="max-w-4xl mx-auto px-5 py-12">
                <div className="mb-8 border-b border-[#1E2433] pb-6">
                    <h1 className="text-[32px] font-bold text-white">{title}</h1>
                    {loading ? (
                        <Skeleton className="mt-[13px] mb-[4px] h-[11px] w-[190px]" />
                    ) : updatedAt && (
                        <p className="mt-2 text-[13px] text-[#6B7280]">
                            Last updated:{" "}
                            {updatedAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                        </p>
                    )}
                </div>

                {error ? (
                    <ErrorBanner message={error} onRetry={load} />
                ) : loading ? (
                    <div>
                        {[0, 1, 2].map((section) => (
                            <div key={section} className="mb-10">
                                <Skeleton className={`h-[20px] ${["w-[34%]", "w-[26%]", "w-[40%]"][section]}`} />
                                {["w-[97%]", "w-[92%]", "w-[95%]", "w-[58%]"].map((w) => (
                                    <Skeleton key={w} className={`mt-[14px] h-[11px] ${w}`} />
                                ))}
                            </div>
                        ))}
                    </div>
                ) : (
                    <>
                        <div
                            className="legal-content"
                            dangerouslySetInnerHTML={{ __html: content ?? "" }}
                        />

                        <div className="mt-16 pt-6 border-t border-[#1E2433] flex items-center justify-between">
                            <p className="text-[#374151] text-[11px]">
                                © {new Date().getFullYear()} AXIO — CreatorPlatform V2
                            </p>
                            <div className="flex items-center gap-4">
                                {(["terms-of-service", "privacy-policy", "creator-agreement"] as LegalType[])
                                    .filter((t) => t !== type)
                                    .map((t) => (
                                        <Link
                                            key={t}
                                            href={`/legal/${t}`}
                                            className="text-[11px] text-[#4B5563] hover:text-white transition-colors"
                                        >
                                            {TITLE_MAP[t]}
                                        </Link>
                                    ))}
                            </div>
                        </div>
                    </>
                )}
            </main>

            {/* Typography for legal content */}
            <style>{`
                .legal-content { color: #D1D5DB; line-height: 1.8; font-size: 14px; }
                .legal-content h2 { color: #F9FAFB; font-size: 22px; font-weight: 700; margin: 32px 0 12px; }
                .legal-content h3 { color: #E5E7EB; font-size: 17px; font-weight: 600; margin: 24px 0 10px; }
                .legal-content p { margin: 12px 0; color: #9CA3AF; }
                .legal-content ul, .legal-content ol { padding-left: 28px; margin: 12px 0; color: #9CA3AF; }
                .legal-content li { margin: 6px 0; }
                .legal-content strong { color: #E5E7EB; }
                .legal-content a { color: #60A5FA; text-decoration: underline; }
            `}</style>
        </div>
    );
}
