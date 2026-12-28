import { getInitials } from "@/lib/format";

export default function Avatar({ name, src, className = "size-[32px] text-[11px]" }: {
    name: string;
    src?: string | null;
    className?: string;
}) {
    return (
        <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 font-bold text-white ${className}`}>
            {src ? <img src={src} alt="" className="size-full object-cover" /> : getInitials(name)}
        </span>
    );
}
