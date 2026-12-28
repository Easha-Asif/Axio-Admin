import { createRemoteJWKSet, errors, jwtVerify } from "jose";

// Google's public keys for Firebase ID tokens. jose caches them between requests.
const KEYS = createRemoteJWKSet(
    new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

export class AuthError extends Error {
    constructor(message: string, readonly status: 401 | 403) {
        super(message);
    }
}

/**
 * Checks that a request comes from a signed-in admin and returns their uid.
 * Expects `Authorization: Bearer <Firebase ID token>`; throws AuthError otherwise.
 */
export async function requireAdmin(req: Request): Promise<string> {
    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    if (!projectId) throw new Error("NEXT_PUBLIC_FIREBASE_PROJECT_ID is not set");

    const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
    if (!token) throw new AuthError("Please sign in to continue.", 401);

    let uid: string | undefined;
    try {
        const { payload } = await jwtVerify(token, KEYS, {
            algorithms: ["RS256"],
            issuer: `https://securetoken.google.com/${projectId}`,
            audience: projectId,
            requiredClaims: ["exp", "sub"],
        });
        uid = payload.sub;
    } catch (e) {
        // Failing to fetch Google's keys (a generic or timeout error) doesn't mean the token is bad.
        const tokenRejected = e instanceof errors.JOSEError && !["ERR_JOSE_GENERIC", "ERR_JWKS_TIMEOUT"].includes(e.code);
        if (!tokenRejected) throw e;
    }
    if (!uid) throw new AuthError("Your session has expired. Please sign in again.", 401);

    // Read with the caller's own token, so the Firestore security rules still apply.
    const res = await fetch(
        `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/user/${encodeURIComponent(uid)}?mask.fieldPaths=type`,
        { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(10_000) }
    );
    if (!res.ok && ![401, 403, 404].includes(res.status)) throw new Error(`Admin check failed (${res.status})`);
    const type = res.ok ? (await res.json()).fields?.type?.stringValue : undefined;
    if (type !== "admin") throw new AuthError("Only admins can do this.", 403);
    return uid;
}
