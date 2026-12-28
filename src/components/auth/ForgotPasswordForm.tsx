"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import AppButton from "../AppButton";
import AuthShell, { AUTH_CARD, AUTH_INPUT } from "./AuthShell";

export default function ForgotPasswordForm() {
    const { handleForgotPassword, loading } = useAuth();
    const [email, setEmail] = useState("");

    return (
        <AuthShell>
            <form
                onSubmit={(e) => { e.preventDefault(); handleForgotPassword(email); }}
                className={`p-6 sm:p-10 ${AUTH_CARD}`}
            >
                <h1 className="text-center text-[28px] font-semibold text-white">Forgot Password</h1>
                <p className="mt-2 mb-8 text-center text-sm text-gray-400">
                    Enter your email address below and we&apos;ll send you a secure link to reset your account password.
                </p>
                <label htmlFor="reset-email" className="mb-2 flex items-center justify-between text-[14px] font-medium text-gray-300">
                    Email Address
                    <Mail size={14} className="text-gray-500" />
                </label>
                <input
                    id="reset-email"
                    type="email"
                    autoComplete="username"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`${AUTH_INPUT} border-[#333]`}
                />
                <AppButton type="submit" className="mt-6 !h-[56px] !rounded-[8px]" disabled={!email} loading={loading} loadingText="Sending link...">
                    Send reset link
                </AppButton>
                <Link href="/login" className="mt-6 block text-center text-[12px] text-blue-500 hover:underline">Back to sign in</Link>
            </form>
        </AuthShell>
    );
}
