"use client";

import { useState } from "react";
import { ArrowRight, RotateCw, ShieldCheck } from "lucide-react";
import OtpInput from "react-otp-input";
import AppButton from "@/components/AppButton";
import AuthShell, { AUTH_CARD } from "@/components/auth/AuthShell";
import { comingSoon } from "@/lib/comingSoon";

// Placeholder flow: 2FA codes are not sent or checked in this release.
export default function OtpPage() {
    const [otp, setOtp] = useState("");

    return (
        <AuthShell>
            <div className={`p-6 sm:p-10 ${AUTH_CARD}`}>
                <span className="mx-auto mb-6 flex size-[64px] items-center justify-center rounded-full bg-blue-600/20 text-blue-400">
                    <ShieldCheck size={30} />
                </span>
                <h1 className="text-center text-[24px] leading-[32px] font-bold text-white">Enter 2FA Code</h1>
                <p className="mx-auto mt-2 mb-8 max-w-[240px] text-center text-[14px] leading-[23px] text-gray-400">
                    Enter the 6-digit code sent to your registered device to continue.
                </p>

                <OtpInput
                    value={otp}
                    onChange={setOtp}
                    numInputs={6}
                    shouldAutoFocus
                    inputType="tel"
                    containerStyle="flex justify-between gap-2"
                    renderInput={({ style: _style, ...props }) => (
                        <input
                            {...props}
                            placeholder="•"
                            className="h-[56px] w-full min-w-0 flex-1 rounded-[8px] border-2 border-[#282E39] bg-black text-center text-[18px] text-white placeholder-white/40 focus:border-[#3B82F6] focus:outline-none"
                        />
                    )}
                />

                <AppButton onClick={comingSoon} className="mt-8 !h-[56px] !rounded-[8px]">
                    Verify &amp; Access
                    <ArrowRight size={18} />
                </AppButton>

                <div className="mt-8 border-t border-white/10 pt-6">
                    <button type="button" onClick={comingSoon} className="mx-auto flex cursor-pointer items-center gap-2 text-[14px] leading-[24px] font-medium text-gray-300 hover:text-white">
                        <RotateCw size={15} />
                        Resend Code
                    </button>
                </div>
            </div>
        </AuthShell>
    );
}
