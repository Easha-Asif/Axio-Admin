"use client";

import { useEffect, useRef } from "react";
import { LogOut } from "lucide-react";
import Avatar from "@/components/admin/Avatar";
import { Button } from "@/components/ui/Button";

/** Asks before logging out. A native modal dialog, so focus stays inside it. */
export default function LogoutDialog({ open, onClose, onConfirm, busy, error, name, photo }: {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    busy: boolean;
    error: string | null;
    name: string;
    photo: string | null;
}) {
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        if (open) ref.current?.showModal();
        else ref.current?.close();
    }, [open]);

    return (
        <dialog
            ref={ref}
            aria-labelledby="logout-title"
            aria-describedby="logout-text"
            onClose={onClose}
            onCancel={(e) => { if (busy) e.preventDefault(); }}
            // The content fills the dialog, so a click on the element itself is on the backdrop.
            onClick={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}
            className="m-auto w-[calc(100%-32px)] max-w-[400px] translate-y-2 scale-95 overflow-hidden rounded-[20px] border border-white/10 bg-[#131B2E] p-0 text-center opacity-0 shadow-[0_32px_80px_-16px_rgba(0,0,0,0.8)] transition-all transition-discrete duration-200 ease-out backdrop:bg-black/0 backdrop:transition-all backdrop:transition-discrete backdrop:duration-200 open:translate-y-0 open:scale-100 open:opacity-100 open:backdrop:bg-black/70 open:backdrop:backdrop-blur-md motion-reduce:transition-none motion-reduce:backdrop:transition-none starting:open:translate-y-2 starting:open:scale-95 starting:open:opacity-0 starting:open:backdrop:bg-black/0"
        >
            <div className="relative px-6 pt-10 pb-6 sm:px-8 sm:pb-8">
                <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[160px] bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.35),transparent_70%)]" />
                <div aria-hidden className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/70 to-transparent" />

                <div className="relative">
                    <div className="relative mx-auto w-fit rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 p-[2px] shadow-[0_0_32px_rgba(37,99,235,0.45)]">
                        <div className="rounded-full bg-[#131B2E] p-[3px]">
                            <Avatar name={name} src={photo} className="size-[64px] text-[20px]" />
                        </div>
                        <span className="absolute -right-1 -bottom-1 flex size-[28px] items-center justify-center rounded-full border-[3px] border-[#131B2E] bg-red-600 text-white">
                            <LogOut size={12} />
                        </span>
                    </div>

                    <h2 id="logout-title" className="mt-6 text-[22px] leading-[28px] font-extrabold tracking-[-0.02em] text-white">Log out of AXIO?</h2>
                    <p id="logout-text" className="mt-2 text-[14px] leading-[22px] break-words text-[#9CA3AF]">
                        You&apos;re signed in as <span className="font-semibold text-white">{name}</span>. You&apos;ll need to sign in again to manage the platform.
                    </p>
                    {error && <p role="alert" className="mt-4 text-[13px] font-medium text-red-400">{error}</p>}

                    <div className="mt-8 grid grid-cols-2 gap-3">
                        <Button variant="secondary" className="!h-[48px] !rounded-[12px] !bg-white/5" disabled={busy} onClick={onClose}>Cancel</Button>
                        <Button variant="danger" className="!h-[48px] !rounded-[12px]" busy={busy} icon={<LogOut size={16} />} onClick={onConfirm}>
                            {busy ? "Logging out…" : "Log out"}
                        </Button>
                    </div>
                </div>
            </div>
        </dialog>
    );
}
