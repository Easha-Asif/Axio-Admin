import { auth, db } from "@/lib/firebase"; // Your firebase config file
import { validateEmail } from "@/lib/validator";
import { FirebaseError } from "firebase/app";
import {
    signInWithEmailAndPassword,
    signOut,
    getIdToken,
    sendPasswordResetEmail,
    User
} from "firebase/auth";
import { doc, getDoc, collection, addDoc, serverTimestamp, deleteDoc, setDoc, query, where, limit, getDocs } from "firebase/firestore";
import { toast } from "react-hot-toast";

export const authService = {
    /** True while the admin is logging out on purpose, so it isn't reported as an expired session. */
    loggingOut: false,

    showError(msg: string) {
        toast.error(msg);
        throw new Error(msg);
    },

    async login(credentials: any) {
        try {
            this.loggingOut = false;
            const { email, password } = credentials;
            const userEmail = email.trim().toLowerCase();
            // 1. Firebase Auth Sign In
            const userCredential = await signInWithEmailAndPassword(
                auth,
                userEmail,
                password.trim()
            );

            const firebaseUser = userCredential.user;

            if (!firebaseUser) this.showError("Login failed");

            // 2. Validate User in Firestore (Equivalent to __validateUserForLogin)
            const userDocRef = doc(db, "user", firebaseUser.uid);
            const userDoc = await getDoc(userDocRef);

            if (!userDoc.exists()) {
                await signOut(auth);
                this.showError("User profile not found. Contact support.");
            }

            const userData = userDoc.data();

            // 3. Role & Status Validation
            if (userData.type !== "admin") {
                this.showError("Only creator can login to this panel");
            }

            // 4. Create Session Record (Equivalent to sessionTable logic)
            await this.addTokenToCookie(
                firebaseUser,
                userData.type
            );

            toast.success("User login successful");

            return {
                success: true,
                userData,
            };
        } catch (e) {
            let friendlyMessage = "An unexpected error occurred.";

            // Handle Firebase Specific Errors
            if (e instanceof FirebaseError) {
                switch (e.code) {
                    case 'auth/invalid-email':
                        friendlyMessage = "Invalid email provided";
                        break;
                    case 'auth/invalid-credential':
                        friendlyMessage = "Invalid email or password.";
                        break;
                    case 'auth/user-disabled':
                        friendlyMessage = "This account has been disabled.";
                        break;
                    case 'auth/too-many-requests':
                        friendlyMessage = "Too many failed attempts. Please try again later.";
                        break;
                    case 'auth/network-request-failed':
                        friendlyMessage = "Network error. Check your internet connection.";
                        break;
                    case 'permission-denied':
                        friendlyMessage = "Firestore Permission Denied. Check your security rules.";
                        break;
                    default:
                        friendlyMessage = e.message; // Fallback to Firebase's own message
                }
                // console.error("Login Error Code:", e.code || "N/A", e);

                // Trigger the UI feedback
                this.showError(friendlyMessage);
            }
            throw Error(friendlyMessage);

        }
    },

    async addTokenToCookie(firebaseUser: User, type: string) {

        // 4. Create Session Record (Equivalent to sessionTable logic)
        await addDoc(collection(db, "sessions"), {
            uid: firebaseUser.uid,
            ip: "web_client",
            createdAt: serverTimestamp(),
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 Days
            role: type,
        });
        // 6. IMPORTANT: GET ID TOKEN
        const token = await getIdToken(firebaseUser, true);

        // 7. SET COOKIE VIA API (CRITICAL FIX)
        const res = await fetch("/api/auth/session", {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ token }),
        });

        if (!res.ok) {
            throw new Error("Failed to set session cookie");
        }
    },

    async logout() {
        // The cookie is httpOnly, so only the server can clear it.
        const res = await fetch("/api/auth/session", { method: "DELETE" });
        if (!res.ok) throw new Error("Failed to clear session cookie");
        this.loggingOut = true;
        try {
            await signOut(auth);
        } catch (e) {
            this.loggingOut = false;
            throw e;
        }
    },

    async validateAdminEmail(email: string) {
        const userEmail = email.trim().toLowerCase();
        const usersRef = collection(db, "user");

        // Query Firestore for this email
        const q = query(usersRef, where("email", "==", userEmail), limit(1));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            throw new Error("No account found with this email address.");
        }

        const userData = querySnapshot.docs[0].data();

        // STRICT CHECK: Block Viewers from using Web Admin Panel reset
        if (userData.type !== "admin") {
            throw new Error("Access denied. This panel is for Admin only.");
        }

        return true;
    },

    async forgotPassword(email: string) {
        const userEmail = email.trim().toLowerCase();

        const emailError = validateEmail(userEmail);
        if (emailError) this.showError('Invalid email provided');

        try {
            // 1. Mirror your Flutter logic: Check if email exists in our DB
            const isEmailRegistered = await this.validateAdminEmail(userEmail);
            if (!isEmailRegistered) {
                this.showError("No account found with this email address.");
            }

            // 2. Send Firebase Reset Email
            await sendPasswordResetEmail(auth, userEmail);
            toast.success("Your reset link has been sent to the email");
            return "success";

        } catch (error: any) {
            // Mapping Firebase codes to your friendly Dart messages

            switch (error.code) {
                case 'auth/invalid-email':
                    this.showError("Invalid email address.");
                case 'auth/too-many-requests':
                    this.showError("Too many requests. Try again later.");
                default:
                    this.showError(error.message || "Something went wrong.");
            }
        }
    }
}