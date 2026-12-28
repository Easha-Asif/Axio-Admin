import { getSessionToken } from "@/modules/auth/session";

const ACCESS_URL = `https://us-central1-${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}.cloudfunctions.net/getVideoAccessUrl`;

/**
 * Exchanges a video's storage path for a playable link. The link lasts an hour.
 * Same Cloud Function as the mobile app and creator portal. It doesn't count a view.
 */
export async function getVideoAccessUrl(videoId: string, path: string, signal?: AbortSignal): Promise<string> {
    const token = await getSessionToken();

    const res = await fetch(ACCESS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ videoId, path }),
        signal,
    });
    if (!res.ok) throw new Error(`Failed to get the video link (${res.status})`);
    const { url } = await res.json();
    if (!url) throw new Error("Failed to get the video link");
    return url;
}
