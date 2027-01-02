"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Banknote, ChevronDown, History, Scale } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/Button";
import { ErrorBanner, refreshingClass, Updating } from "@/components/ui/LoadState";
import { Skeleton, SkeletonButton } from "@/components/ui/Skeleton";
import { validateEmail } from "@/lib/validator";
import { LegalDocuments, PayoutFrequency } from "@/modules/settings/services/settings.service";
import { useSettings } from "@/modules/settings/useSettings";
import { AuditEntry, AuditEntrySkeleton } from "./components/AuditEntry";
import { KeywordsField } from "./components/KeywordsField";
import { LegalRow } from "./components/LegalDocumentRow";
import LegalEditorModal from "./components/LegalEditorModal";
import { SectionCard } from "./components/SessionCard";
import { Toggle } from "./components/Toggle";

type LegalType = keyof LegalDocuments;

const LEGAL: { type: LegalType; label: string }[] = [
    { type: "terms_of_service", label: "Terms of Service" },
    { type: "privacy_policy", label: "Privacy Policy" },
    { type: "creator_agreement", label: "Creator Agreement" },
];

// Placeholder values: system status is not part of this release.
const SYSTEM_META = [
    { label: "Region", value: "Global (Multi-AZ)" },
    { label: "Currency", value: "USD ($)" },
    { label: "API Status", value: "Healthy", dot: true },
    { label: "Platform Name", value: "CreatorPlatform V2" },
];

const LABEL = "mb-2.5 block text-[12px] leading-[16px] font-semibold text-[#D1D5DB]";
const HINT = "mt-2 text-[10px] leading-[16px] text-[#9CA3AF]";
const FIELD = "w-full rounded-[8px] border border-[#1E2433] bg-[#0D1117] text-white placeholder-[#6B7280] outline-none transition-colors focus:border-blue-500";
const TAG = "rounded-[4px] px-2 text-[10px] leading-[19px] font-bold uppercase";

function NumberField({ id, label, hint, value, onChange, prefix, suffix, max }: {
    id: string;
    label: string;
    hint: string;
    /** Undefined while loading, null when not set. */
    value?: number | null;
    /** Null when the field is emptied. */
    onChange: (v: number | null) => void;
    prefix?: string;
    suffix?: string;
    max?: number;
}) {
    return (
        <div>
            <label htmlFor={id} className={LABEL}>{label}</label>
            {value === undefined ? (
                <Skeleton strong className="h-[50px] w-full rounded-[8px]" />
            ) : (
                <div className="relative">
                    {prefix && <span className="absolute top-1/2 left-4 -translate-y-1/2 text-[#9CA3AF]">{prefix}</span>}
                    <input
                        id={id}
                        type="number"
                        min={0}
                        max={max}
                        step="any"
                        value={value ?? ""}
                        placeholder="Not set"
                        onChange={(e) => onChange(e.target.value === "" ? null : Math.min(max ?? Infinity, Math.max(0, parseFloat(e.target.value) || 0)))}
                        className={`h-[50px] text-[18px] font-semibold ${FIELD} ${prefix ? "pl-9" : "pl-4"} ${suffix ? "pr-10" : "pr-4"}`}
                    />
                    {suffix && <span className="absolute top-1/2 right-4 -translate-y-1/2 text-[#9CA3AF]">{suffix}</span>}
                </div>
            )}
            <p className={HINT}>{hint}</p>
        </div>
    );
}

export default function SettingsPage() {
    const {
        settings, settingsSaving, settingsError, isDirty, updateSetting, saveSettings, loadSettings,
        legalDocs, legalErrors, legalSaving, loadLegalDoc, saveLegalDoc,
        auditLog, auditLoading, auditError, loadAuditLog,
    } = useSettings();
    const [editing, setEditing] = useState<LegalType | null>(null);
    const showFields = !!settings || !settingsError;
    const emailError = settings?.support_email ? validateEmail(settings.support_email) : null;

    const handleSave = async () => {
        if (await saveSettings()) toast.success("Settings saved successfully");
        else toast.error("Failed to save settings");
    };

    return (
        <AdminLayout title="Settings">
            <PageHeader
                title="Global Platform Settings"
                subtitle={
                    <span className="block max-w-[670px]">
                        Configure mission-critical financial parameters, legal documentation, and global metadata. Changes here affect all users across the platform.
                    </span>
                }
            >
                {settings || settingsError ? (
                    <Button className="w-[131px]" busy={settingsSaving} disabled={!isDirty || !!emailError || settings?.platform_fee_percentage === null} onClick={handleSave}>
                        {settingsSaving ? "Saving…" : "Save Changes"}
                    </Button>
                ) : (
                    <SkeletonButton className="h-[44px] w-[131px]" icon={false} label="w-[92px]" />
                )}
            </PageHeader>

            <ErrorBanner message={settingsError} onRetry={loadSettings} />

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[723fr_373fr]">
                <div className="min-w-0 space-y-6">
                    {showFields && (
                        <SectionCard
                            title="Revenue & Payouts"
                            icon={<Banknote size={20} />}
                            action={
                                <span className="flex gap-2">
                                    <span className={`${TAG} bg-emerald-500/10 text-emerald-400`}>Active</span>
                                    <span className={`${TAG} bg-red-500/10 text-red-400`}>High Impact</span>
                                </span>
                            }
                        >
                            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                                <div className="space-y-6">
                                    <NumberField
                                        id="platform-fee"
                                        label="Platform Fee Percentage"
                                        hint={settings?.platform_fee_percentage === null
                                            ? "No fee is set. Enter one to save your changes."
                                            : "Applies to new payments only; past payments keep the fee saved on them."}
                                        suffix="%"
                                        max={100}
                                        value={settings?.platform_fee_percentage}
                                        onChange={(v) => updateSetting("platform_fee_percentage", v)}
                                    />
                                    <NumberField
                                        id="min-payout"
                                        label="Minimum Payout Threshold"
                                        hint="Minimum wallet balance required for payout requests."
                                        prefix="$"
                                        value={settings?.min_payout_val}
                                        onChange={(v) => updateSetting("min_payout_val", v ?? 0)}
                                    />
                                </div>
                                <div>
                                    <label htmlFor="payout-frequency" className={LABEL}>Default Payout Frequency</label>
                                    {settings ? (
                                        <div className="relative">
                                            <select
                                                id="payout-frequency"
                                                value={settings.default_payout_frequency}
                                                onChange={(e) => updateSetting("default_payout_frequency", e.target.value as PayoutFrequency)}
                                                className={`h-[46px] cursor-pointer appearance-none pr-12 pl-4 text-[16px] ${FIELD}`}
                                            >
                                                <option value="bi-weekly">Bi-weekly (1st &amp; 15th)</option>
                                                <option value="monthly">Monthly</option>
                                            </select>
                                            <ChevronDown size={20} className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[#9CA3AF]" />
                                        </div>
                                    ) : (
                                        <Skeleton strong className="h-[46px] w-full rounded-[8px]" />
                                    )}
                                    <div className="mt-6 flex items-center gap-3">
                                        {settings
                                            ? <Toggle label="Enable Instant Payouts (Stripe)" checked={settings.enable_instant_payouts} onChange={(v) => updateSetting("enable_instant_payouts", v)} />
                                            : <Skeleton strong className="h-[24px] w-[44px] shrink-0 rounded-full" />}
                                        <span className="text-[14px] leading-[20px] font-medium text-white">Enable Instant Payouts (Stripe)</span>
                                    </div>
                                    <p className="mt-3 rounded-[8px] border border-blue-600/20 bg-blue-600/5 px-4 py-2.5 text-[11px] leading-[16px] text-[#9CA3AF]">
                                        Standard fees apply. Note: 1.5% surcharge per transaction will be deducted.
                                    </p>
                                </div>
                            </div>
                        </SectionCard>
                    )}

                    <SectionCard
                        title="Legal & Compliance"
                        icon={<Scale size={20} />}
                        className=""
                        action={<Link href="/legal/terms-of-service" target="_blank" className="text-[12px] font-semibold text-blue-400 hover:text-blue-300">Manage All</Link>}
                    >
                        {LEGAL.map(({ type, label }) => (
                            <LegalRow
                                key={type}
                                label={label}
                                slug={type.replace(/_/g, "-")}
                                document={legalDocs[type]}
                                error={legalErrors[type]}
                                onEdit={() => setEditing(type)}
                                onRetry={() => loadLegalDoc(type)}
                            />
                        ))}
                    </SectionCard>
                </div>

                <div className="min-w-0 space-y-6">
                    <section className="rounded-[12px] border border-[#1E2433] bg-[#131B2E] p-6">
                        <h3 className="mb-6 text-[16px] leading-[24px] font-bold text-white">System Meta</h3>
                        <dl>
                            {SYSTEM_META.map(({ label, value, dot }) => (
                                <div key={label} className="flex h-[45px] items-center justify-between gap-3 border-b border-[#1E2433] text-[12px] last:border-b-0">
                                    <dt className="text-[#9CA3AF]">{label}</dt>
                                    <dd className="flex items-center gap-1.5 font-semibold text-white">
                                        {dot && <span className="size-[8px] rounded-full bg-emerald-400" />}
                                        {value}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </section>

                    <section className="rounded-[12px] border border-[#1E2433] bg-[#131B2E] p-6">
                        <h3 className="mb-4 flex items-center gap-2 text-[16px] leading-[24px] font-bold text-white">
                            <History size={18} className="text-blue-400" />
                            Recent Changes
                            <Updating show={auditLoading && !!auditLog} />
                        </h3>
                        <ErrorBanner message={auditError} onRetry={loadAuditLog} className="mb-4" />
                        {auditLog ? (
                            auditLog.length === 0
                                ? <p className="py-4 text-[12px] text-[#9CA3AF]">No changes recorded yet. Changes will appear here after saving.</p>
                                : <ul className={refreshingClass(auditLoading)}>{auditLog.map((entry) => <AuditEntry key={entry.id} entry={entry} />)}</ul>
                        ) : !auditError && (
                            <ul>{[0, 1, 2, 3].map((i) => <AuditEntrySkeleton key={i} i={i} />)}</ul>
                        )}
                        <Link href="/settings/audit-logs" className="mt-6 flex h-[44px] items-center justify-center rounded-[8px] border border-[#1E2433] text-[12px] font-semibold text-[#D1D5DB] transition-colors hover:border-[#2E3A4E] hover:text-white">
                            View Full Audit Log
                        </Link>
                    </section>
                </div>
            </div>

            {showFields && (
                <div className="mt-6">
                    <SectionCard title="Global Platform Metadata">
                        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">
                            <div className="space-y-6">
                                <div>
                                    <label htmlFor="platform-name" className={LABEL}>Public Platform Name</label>
                                    {settings
                                        ? <input id="platform-name" value={settings.platform_name} placeholder="CreatorPlatform" onChange={(e) => updateSetting("platform_name", e.target.value)} className={`h-[42px] px-4 text-[16px] ${FIELD}`} />
                                        : <Skeleton strong className="h-[42px] w-full rounded-[8px]" />}
                                </div>
                                <div>
                                    <label htmlFor="support-email" className={LABEL}>Support Contact Email</label>
                                    {settings
                                        ? <input id="support-email" type="email" value={settings.support_email} placeholder="ops@creatorplatform.io" aria-invalid={!!emailError} onChange={(e) => updateSetting("support_email", e.target.value)} className={`h-[42px] px-4 text-[16px] ${FIELD} ${emailError ? "!border-red-500" : ""}`} />
                                        : <Skeleton strong className="h-[42px] w-full rounded-[8px]" />}
                                    {emailError && <p className="mt-2 text-[12px] text-red-400">{emailError}</p>}
                                </div>
                            </div>
                            <div>
                                <p className={LABEL}>Global SEO Keywords</p>
                                {settings ? (
                                    <KeywordsField keywords={settings.seo_keywords} onChange={(v) => updateSetting("seo_keywords", v)} />
                                ) : (
                                    <div className="flex min-h-[128px] flex-wrap content-start gap-2 rounded-[8px] border border-[#1E2433] bg-[#0D1117] p-4">
                                        {["w-[92px]", "w-[78px]", "w-[96px]", "w-[64px]", "w-[86px]"].map((w) => <Skeleton key={w} className={`h-[26px] ${w}`} />)}
                                    </div>
                                )}
                                <p className={HINT}>Manage high-level platform tags for discovery and internal classification.</p>
                            </div>
                        </div>
                    </SectionCard>
                </div>
            )}

            {editing && (
                <LegalEditorModal
                    type={editing}
                    document={legalDocs[editing] ?? null}
                    loading={!legalDocs[editing]}
                    saving={legalSaving[editing] ?? false}
                    onClose={() => setEditing(null)}
                    onSave={async (content, status) => {
                        const ok = await saveLegalDoc(editing, content, status);
                        if (!ok) toast.error("Failed to save document");
                        else {
                            toast.success(status === "published" ? "Document published!" : "Draft saved!");
                            if (status === "published") setEditing(null);
                        }
                        return ok;
                    }}
                />
            )}
        </AdminLayout>
    );
}
