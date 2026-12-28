import { auth } from "@/lib/firebase";

/**
 * A valid Firebase ID token for the signed-in admin, refreshed when expired.
 * Waits for Firebase to restore the saved login first: until then currentUser is null.
 */
export async function getSessionToken(): Promise<string> {
    await auth.authStateReady();
    const token = await auth.currentUser?.getIdToken();
    if (!token) throw new Error("Your session has expired. Please sign in again.");
    return token;
}
