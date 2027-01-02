import { TrendingDown, TrendingUp } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";

interface StatCardProps {
    label: string;
    value: string | number;
    /** Percent change; null hides it. */
    trend?: number | null;
    /** Text beside the value, in place of a trend. */
    note?: React.ReactNode;
    /** Small line under the value. */
    footer?: string;
    loading?: boolean;
    /** Width class of the value placeholder. */
    skeletonWidth?: string;
}

export default function StatCard({ label, value, trend, note, footer, loading, skeletonWidth = "w-[96px]" }: StatCardProps) {
    const up = (trend ?? 0) >= 0;
    const TrendIcon = up ? TrendingUp : TrendingDown;

    return (
        <div className="min-w-0 rounded-[12px] border border-[#1E2433] bg-[#131B2E] p-4 sm:p-6">
            <p className="text-[12px] leading-[16px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">{label}</p>
            <div className="mt-2 flex min-h-[36px] flex-wrap items-center gap-x-3 gap-y-1">
                {loading ? (
                    <Skeleton strong className={`h-[30px] rounded-[8px] ${skeletonWidth}`} />
                ) : (
                    <>
                        <span className="text-[26px] leading-[36px] font-bold tracking-tight text-white sm:text-[30px]">{value}</span>
                        {trend != null && (
                            <span className={`inline-flex items-center gap-1 text-[12px] font-semibold ${up ? "text-emerald-400" : "text-red-400"}`}>
                                <TrendIcon size={12} />
                                {Math.abs(trend).toFixed(1)}%
                            </span>
                        )}
                        {note}
                    </>
                )}
            </div>
            {footer !== undefined && (
                <div className="mt-1 flex min-h-[16px] items-center text-[12px] leading-[16px] text-[#9CA3AF]">
                    {loading ? <Skeleton strong className="h-[10px] w-[170px]" /> : footer}
                </div>
            )}
        </div>
    );
}
