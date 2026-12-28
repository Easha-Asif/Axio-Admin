"use client";

import { useState } from "react";
import { PlayerIcon } from "./PlayerIcon";

/** Fills its (relative) parent with the video's thumbnail, or "No Preview" when it is missing or broken. */
export function VideoThumbnail({ src, compact = false }: { src: string | null; compact?: boolean }) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);

    if (src && src !== failedSrc) {
        return <img src={src} alt="" draggable={false} onError={() => setFailedSrc(src)} className="absolute inset-0 size-full object-cover" />;
    }
    return (
        <span className="absolute inset-0 flex flex-col items-center justify-center bg-[#152642] text-[12px] font-medium text-[#64748B]">
            {!compact && <><PlayerIcon name="error" className="size-[30px]" />No Preview</>}
        </span>
    );
}
