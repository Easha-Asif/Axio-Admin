"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const MARGIN = 8;

/**
 * Popover anchored to a trigger. It renders in a portal, so scrolling tables and
 * overflow-hidden cards can't clip it.
 */
export function Dropdown({ trigger, children, width = 176 }: {
    trigger: (props: { onClick: () => void; "aria-expanded": boolean; "aria-haspopup": true }) => React.ReactNode;
    children: (close: () => void) => React.ReactNode;
    width?: number;
}) {
    const anchor = useRef<HTMLSpanElement>(null);
    const [pos, setPos] = useState<React.CSSProperties | null>(null);
    const close = () => setPos(null);

    const toggle = () => {
        if (pos) return close();
        const r = anchor.current!.getBoundingClientRect();
        const left = Math.min(Math.max(MARGIN, r.right - width), window.innerWidth - width - MARGIN);
        const below = r.bottom + 6;
        setPos(
            window.innerHeight - below < 200 && r.top > 200
                ? { left, width, bottom: window.innerHeight - r.top + 6 }
                : { left, width, top: below }
        );
    };

    useEffect(() => {
        if (!pos) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
        window.addEventListener("keydown", onKey);
        window.addEventListener("resize", close);
        window.addEventListener("scroll", close, true);
        return () => {
            window.removeEventListener("keydown", onKey);
            window.removeEventListener("resize", close);
            window.removeEventListener("scroll", close, true);
        };
    }, [pos]);

    return (
        <span ref={anchor} className="inline-flex">
            {trigger({ onClick: toggle, "aria-expanded": !!pos, "aria-haspopup": true })}
            {pos && createPortal(
                <>
                    <div className="fixed inset-0 z-40" onClick={close} />
                    <div style={pos} className="fixed z-50 overflow-hidden rounded-[8px] border border-[#1E2433] bg-[#131B2E] shadow-2xl">
                        {children(close)}
                    </div>
                </>,
                document.body
            )}
        </span>
    );
}

export function DropdownItem({ onClick, active, danger, children }: {
    onClick: () => void;
    active?: boolean;
    danger?: boolean;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`block w-full cursor-pointer px-3.5 py-2.5 text-left text-[12px] font-medium transition-colors hover:bg-[#1E2433] ${danger ? "text-red-400" : active ? "text-blue-400" : "text-[#9CA3AF] hover:text-white"}`}
        >
            {children}
        </button>
    );
}
