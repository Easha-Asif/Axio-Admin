"use client";

import { useState, useEffect, useCallback } from "react";
import {
    settingsService,
    GlobalSettings,
    LegalDocuments,
    AuditLogEntry,
} from "./services/settings.service";

type LegalType = keyof LegalDocuments;

const LEGAL_TYPES: LegalType[] = ["terms_of_service", "privacy_policy", "creator_agreement"];

export function useSettings() {
    // Null until loaded, so defaults can never be saved over the real values.
    const [settings, setSettings] = useState<GlobalSettings | null>(null);
    const [originalSettings, setOriginalSettings] = useState<GlobalSettings | null>(null);
    const [settingsSaving, setSettingsSaving] = useState(false);
    const [settingsError, setSettingsError] = useState<string | null>(null);

    const [legalDocs, setLegalDocs] = useState<Partial<LegalDocuments>>({});
    const [legalErrors, setLegalErrors] = useState<Partial<Record<LegalType, string>>>({});
    const [legalSaving, setLegalSaving] = useState<Partial<Record<LegalType, boolean>>>({});

    const [auditLog, setAuditLog] = useState<AuditLogEntry[] | null>(null);
    const [auditLoading, setAuditLoading] = useState(true);
    const [auditError, setAuditError] = useState<string | null>(null);

    const loadSettings = useCallback(async () => {
        setSettingsError(null);
        try {
            const data = await settingsService.getGlobalSettings();
            setSettings(data);
            setOriginalSettings(data);
        } catch (e: any) {
            setSettingsError(e.message || "Failed to load settings");
        }
    }, []);

    const loadLegalDoc = useCallback(async (type: LegalType) => {
        setLegalErrors((p) => ({ ...p, [type]: undefined }));
        try {
            const doc = await settingsService.getLegalDocument(type);
            setLegalDocs((p) => ({ ...p, [type]: doc }));
        } catch (e: any) {
            setLegalErrors((p) => ({ ...p, [type]: e.message || "Failed to load document" }));
        }
    }, []);

    const loadAuditLog = useCallback(async () => {
        setAuditLoading(true);
        setAuditError(null);
        try {
            setAuditLog(await settingsService.getRecentAuditLog(4));
        } catch (e: any) {
            setAuditError(e.message || "Failed to load recent changes");
        } finally {
            setAuditLoading(false);
        }
    }, []);

    useEffect(() => {
        loadSettings();
        loadAuditLog();
        LEGAL_TYPES.forEach(loadLegalDoc);
    }, [loadSettings, loadAuditLog, loadLegalDoc]);

    const saveSettings = async (): Promise<boolean> => {
        if (!settings || !originalSettings) return false;
        setSettingsSaving(true);
        try {
            await settingsService.saveGlobalSettings(settings, originalSettings);
            setOriginalSettings(settings);
            loadAuditLog();
            return true;
        } catch (e) {
            console.error("Failed to save settings:", e);
            return false;
        } finally {
            setSettingsSaving(false);
        }
    };

    const updateSetting = <K extends keyof GlobalSettings>(key: K, value: GlobalSettings[K]) =>
        setSettings((prev) => prev && { ...prev, [key]: value });

    const saveLegalDoc = async (type: LegalType, content: string, status: "draft" | "published"): Promise<boolean> => {
        setLegalSaving((p) => ({ ...p, [type]: true }));
        try {
            await settingsService.saveLegalDocument(type, content, status);
            // Read it back for the new version number and date.
            await loadLegalDoc(type);
            loadAuditLog();
            return true;
        } catch (e) {
            console.error("Failed to save document:", e);
            return false;
        } finally {
            setLegalSaving((p) => ({ ...p, [type]: false }));
        }
    };

    return {
        settings,
        settingsSaving,
        settingsError,
        isDirty: JSON.stringify(settings) !== JSON.stringify(originalSettings),
        updateSetting,
        saveSettings,
        loadSettings,

        legalDocs,
        legalErrors,
        legalSaving,
        loadLegalDoc,
        saveLegalDoc,

        auditLog,
        auditLoading,
        auditError,
        loadAuditLog,
    };
}
