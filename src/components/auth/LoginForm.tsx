"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Mail, ShieldCheck } from "lucide-react";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { Spinner } from "../ui/Button";
import AppButton from "../AppButton";
import AuthShell, { AUTH_CARD, AUTH_INPUT } from "./AuthShell";

export default function LoginForm() {
    const { login, loading, error } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        login(email, password);
    };

    return (
        <AuthShell badges>
            <span className="mb-6 rounded-full bg-white px-4 py-[6px] text-[12px] leading-[16px] font-bold tracking-[0.05em] text-[#3C83F6] uppercase">
                Admin Access Only
            </span>
            <h1 className="text-center text-[26px] leading-[40px] font-bold text-white sm:text-[32px]">Secure Admin Portal</h1>
            <p className="mt-3 mb-8 text-center text-[14px] leading-[20px] text-gray-400">
                Enter your credentials to access the management suite.
            </p>

            <form onSubmit={handleLogin} className={`relative p-6 sm:p-8 ${AUTH_CARD}`}>
                <span className="absolute -top-[13px] right-6 hidden items-center gap-1.5 rounded-full border border-[#2a2a4a] bg-[#1b1b3a] px-3 text-[10px] leading-[23px] font-semibold text-emerald-400 uppercase sm:flex">
                    <ShieldCheck size={13} />
                    Role-based access enabled
                </span>

                <label htmlFor="email" className="mb-2 flex items-center justify-between text-[14px] leading-[20px] font-medium text-gray-300">
                    Email Address
                    <Mail size={14} className="text-gray-500" />
                </label>
                <input
                    id="email"
                    type="email"
                    autoComplete="username"
                    placeholder="admin@creatorplatform.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`${AUTH_INPUT} border-[#333]`}
                />

                <label htmlFor="password" className="mt-6 mb-2 block text-[14px] leading-[20px] font-medium text-gray-300">Password</label>
                {error && !loading && (
                    <p role="alert" className="mb-2 flex items-center gap-2 text-[12px] leading-[16px] text-red-400">
                        <AlertCircle size={16} className="shrink-0" />
                        {error}
                    </p>
                )}
                <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••••••"
                    value={password}
                    aria-invalid={!!error}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${AUTH_INPUT} ${error && !loading ? "border-red-500" : "border-[#333]"}`}
                />

                <AppButton
                    type="submit"
                    className="mt-6 !h-[56px] !rounded-[8px]"
                    loading={loading}
                    loadingText={<><Spinner className="size-[18px]" />Signing in...</>}
                    disabled={!email || !password}
                >
                    Sign In to Dashboard
                    <ArrowRight size={18} />
                </AppButton>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-2 text-[12px] leading-[16px]">
                    <Link href="/forgot-password" className="text-blue-500 hover:underline">Forgot password?</Link>
                    <span className="text-gray-400">System Status: <span className="text-green-500">Operational</span></span>
                </div>
            </form>
        </AuthShell>
    );
}
