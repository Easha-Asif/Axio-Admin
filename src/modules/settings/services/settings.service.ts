import { auth, db } from "@/lib/firebase";
import {
    doc,
    getDoc,
    setDoc,
    collection,
    addDoc,
    serverTimestamp,
    query,
    orderBy,
    limit,
    getDocs,
} from "firebase/firestore";

// ── Types ──────────────────────────────────────────────────────────────────

export type PayoutFrequency = "bi-weekly" | "monthly";

export interface GlobalSettings {
    min_payout_val: number;
    /** The platform's share of every sale. Null until an admin sets it: there is no built-in default. */
    platform_fee_percentage: number | null;
    default_payout_frequency: PayoutFrequency;
    enable_instant_payouts: boolean;
    platform_name: string;
    support_email: string;
    seo_keywords: string[];
}

export const DEFAULT_SETTINGS: GlobalSettings = {
    min_payout_val: 100,
    platform_fee_percentage: null,
    default_payout_frequency: "bi-weekly",
    enable_instant_payouts: false,
    platform_name: "",
    support_email: "",
    seo_keywords: [],
};

export interface LegalDocument {
    content: string; // HTML string
    updated_at: any;
    updated_by?: string;
    version?: string;
    status: "draft" | "published";
}

export interface LegalDocuments {
    terms_of_service: LegalDocument;
    privacy_policy: LegalDocument;
    creator_agreement: LegalDocument;
}

export interface AuditLogEntry {
    id: string;
    action: string;
    field: string;
    old_value: string;
    new_value: string;
    changed_at: any;
    changed_by?: string;
}

const SETTINGS_DOC = "global_settings";
const SETTINGS_COLLECTION = "settings";
const LEGAL_COLLECTION = "legal_documents";
const AUDIT_COLLECTION = "settings_audit_log";

// ── Service ────────────────────────────────────────────────────────────────

export const settingsService = {
    async getGlobalSettings(): Promise<GlobalSettings> {
        const snap = await getDoc(doc(db, SETTINGS_COLLECTION, SETTINGS_DOC));
        return { ...DEFAULT_SETTINGS, ...snap.data() };
    },

    /** The platform fee as a share, such as 0.2; null when it isn't set. Single source of truth for fees. */
    async getPlatformFeeRate(): Promise<number | null> {
        const percentage = (await this.getGlobalSettings()).platform_fee_percentage;
        const rate = Number(percentage) / 100;
        return percentage === null || !Number.isFinite(rate) ? null : rate;
    },

    async saveGlobalSettings(
        settings: GlobalSettings,
        oldSettings: GlobalSettings
    ): Promise<void> {
        const ref = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC);
        await setDoc(ref, settings, { merge: true });

        // Write audit log entries for changed fields
        for (const field of Object.keys(DEFAULT_SETTINGS) as (keyof GlobalSettings)[]) {
            const oldValue = auditValue(oldSettings[field]);
            const newValue = auditValue(settings[field]);
            if (newValue !== oldValue) {
                await addDoc(collection(db, AUDIT_COLLECTION), {
                    action: "updated",
                    field,
                    old_value: oldValue,
                    new_value: newValue,
                    changed_at: serverTimestamp(),
                    changed_by: currentAdmin(),
                });
            }
        }
    },

    async getLegalDocument(type: keyof LegalDocuments): Promise<LegalDocument> {
        const snap = await getDoc(doc(db, LEGAL_COLLECTION, type));
        if (snap.exists()) return snap.data() as LegalDocument;
        return {
            content: getDefaultContent(type),
            updated_at: null,
            status: "draft",
            version: "1.0",
        };
    },

    async saveLegalDocument(
        type: keyof LegalDocuments,
        content: string,
        status: "draft" | "published"
    ): Promise<void> {
        const ref = doc(db, LEGAL_COLLECTION, type);
        const existing = await getDoc(ref);
        const currentVersion = existing.exists()
            ? existing.data().version || "1.0"
            : "1.0";

        // Bump version on publish
        let newVersion = currentVersion;
        if (status === "published") {
            const [major, minor] = currentVersion.split(".").map(Number);
            newVersion = `${major}.${minor + 1}`;
        }

        await setDoc(ref, {
            content,
            updated_at: serverTimestamp(),
            status,
            version: newVersion,
        });

        // Audit
        await addDoc(collection(db, AUDIT_COLLECTION), {
            action: status === "published" ? "published" : "saved as draft",
            field: type,
            old_value: currentVersion,
            new_value: newVersion,
            changed_at: serverTimestamp(),
            changed_by: currentAdmin(),
        });
    },

    async getRecentAuditLog(count = 5): Promise<AuditLogEntry[]> {
        const snap = await getDocs(
            query(collection(db, AUDIT_COLLECTION), orderBy("changed_at", "desc"), limit(count))
        );
        return snap.docs.map((d) => ({ id: d.id, ...d.data() } as AuditLogEntry));
    },
};

const auditValue = (value: GlobalSettings[keyof GlobalSettings]) =>
    value === null ? "" : Array.isArray(value) ? value.join(", ") : String(value);

const currentAdmin = () => auth.currentUser?.displayName || auth.currentUser?.email || "Unknown admin";

function getDefaultContent(type: keyof LegalDocuments): string {
    const titles: Record<keyof LegalDocuments, string> = {
        terms_of_service: "Terms of Service",
        privacy_policy: "Privacy Policy",
        creator_agreement: "Creator Agreement",
    };
    return `<h2>${titles[type]}</h2>\n<p>Start writing your ${titles[type].toLowerCase()} here. Use the editor above to format and update this content. Changes are saved as drafts until you publish them.</p>`;
}
