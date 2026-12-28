import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

interface AdminProfile {
    name: string;
    photo: string | null;
}

// AdminLayout remounts on every page, so the profile is kept between pages.
let cached: { uid: string; profile: AdminProfile } | null = null;

const FALLBACK: AdminProfile = { name: "Admin", photo: null };

/** The signed-in admin's name and photo; null while loading. */
export function useAdminProfile(): AdminProfile | null {
    const [profile, setProfile] = useState<AdminProfile | null>(cached?.profile ?? null);

    useEffect(() => {
        let active = true;
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                cached = null;
                setProfile(FALLBACK);
                return;
            }
            if (cached?.uid === user.uid) return setProfile(cached.profile);
            let next: AdminProfile = { name: user.displayName || user.email || FALLBACK.name, photo: user.photoURL };
            try {
                const data = (await getDoc(doc(db, "user", user.uid))).data();
                next = { name: data?.name || next.name, photo: data?.profile_url || next.photo };
            } catch (e) {
                console.error("Failed to load admin profile:", e);
            }
            cached = { uid: user.uid, profile: next };
            if (active) setProfile(next);
        });
        return () => {
            active = false;
            unsubscribe();
        };
    }, []);

    return profile;
}
