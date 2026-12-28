import { Fingerprint, Lock, ShieldCheck } from "lucide-react";
import AuthHeader from "../AuthHeader";
import Divider from "../Divider";

/** Page frame shared by the sign-in, password reset and 2FA screens. */
export default function AuthShell({ children, badges = false }: {
    children: React.ReactNode;
    /** Shows the encryption line and icons under the card. */
    badges?: boolean;
}) {
    return (
        <div className="relative flex min-h-dvh flex-col bg-[#141433]">
            <AuthHeader />
            <main className="flex flex-1 flex-col items-center justify-center px-4 pt-[121px] pb-10">
                {children}
                {badges && (
                    <div className="mt-[34px] flex flex-col items-center gap-4 text-[#6B7280]">
                        <p className="flex items-center gap-2 text-center text-[10px] leading-[15px] tracking-[0.05em] uppercase">
                            <ShieldCheck size={14} className="shrink-0" />
                            Protected by Enterprise Grade Encryption
                        </p>
                        <div aria-hidden className="flex gap-6"><ShieldCheck size={20} /><Lock size={20} /><Fingerprint size={20} /></div>
                    </div>
                )}
            </main>
            <footer className="px-4 pb-6">
                <Divider color="white" opacity={0.1} />
                <p className="mt-6 text-center text-[12px] leading-[17px] text-gray-500">
                    © 2024 CreatorPlatform Inc. Administrative Terminal v2.4.0. All access is logged and monitored.
                </p>
            </footer>
        </div>
    );
}

export const AUTH_CARD = "w-full max-w-[440px] rounded-[16px] border border-[#2a2a2a] bg-[#1b1b3a] shadow-2xl";
export const AUTH_INPUT = "h-[58px] w-full rounded-[8px] border bg-[#25254d] px-4 text-[16px] text-white placeholder-[#6B7280] transition-colors focus:border-blue-500 focus:outline-none";
