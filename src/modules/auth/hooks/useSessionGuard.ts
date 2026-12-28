import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import toast from "react-hot-toast";
import { auth } from "@/lib/firebase";
import { authService } from "../services/auth.service";

/**
 * The cookie opens the pages, but data and video links need the Firebase login.
 * When that is gone (expired, or signed out elsewhere), send the admin to sign in again.
 */
export function useSessionGuard() {
    useEffect(() => onAuthStateChanged(auth, async (user) => {
        // The first call comes after the saved login is restored, so null means there is none.
        if (user || authService.loggingOut) return;
        toast.error("Your session has expired. Please sign in again.", { id: "session-expired" });
        await fetch("/api/auth/session", { method: "DELETE" }).catch(() => { });
        // A full load also drops everything the old session had on screen.
        setTimeout(() => window.location.replace("/login"), 1200);
    }), []);
}
