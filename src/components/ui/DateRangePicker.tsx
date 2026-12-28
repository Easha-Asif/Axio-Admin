"use client";

import { Calendar } from "lucide-react";
import { ALL_TIME, DateRange } from "@/lib/dateRange";
import { formatDate } from "@/lib/format";
import { Dropdown, DropdownItem } from "./Dropdown";

const inputValue = (d: Date | null) =>
    d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : "";

function month(offset: number): DateRange {
    const now = new Date();
    return {
        from: new Date(now.getFullYear(), now.getMonth() + offset, 1),
        to: new Date(now.getFullYear(), now.getMonth() + offset + 1, 0, 23, 59, 59, 999),
    };
}

function label({ from, to }: DateRange) {
    if (!from && !to) return "All time";
    if (!from) return `Until ${formatDate(to)}`;
    if (!to) return `Since ${formatDate(from)}`;
    return `${formatDate(from)} - ${formatDate(to)}`;
}

/** Date label in the top bar. Without onChange it only shows the range. */
export function DateRangePicker({ value, onChange }: { value: DateRange; onChange?: (r: DateRange) => void }) {
    const content = <><Calendar size={15} className="shrink-0" />{label(value)}</>;
    const classes = "inline-flex items-center gap-2 text-[13px] text-[#9CA3AF] whitespace-nowrap";
    if (!onChange) return <span className={classes}>{content}</span>;

    const input = "h-[36px] w-full rounded-[6px] border border-[#1E2433] bg-[#0D1117] px-2.5 text-[12px] text-white outline-none [color-scheme:dark] focus:border-blue-500";
    return (
        <Dropdown
            width={224}
            trigger={(props) => <button type="button" {...props} className={`${classes} cursor-pointer hover:text-white`}>{content}</button>}
        >
            {(close) => (
                <>
                    {([["All time", ALL_TIME], ["This month", month(0)], ["Last month", month(-1)]] as const).map(([name, range]) => (
                        <DropdownItem key={name} active={label(range) === label(value)} onClick={() => { onChange(range); close(); }}>
                            {name}
                        </DropdownItem>
                    ))}
                    <div className="space-y-2 border-t border-[#1E2433] p-3 text-[11px] text-[#9CA3AF]">
                        <label className="block">
                            From
                            <input
                                type="date"
                                value={inputValue(value.from)}
                                max={inputValue(value.to) || undefined}
                                onChange={(e) => onChange({ ...value, from: e.target.value ? new Date(`${e.target.value}T00:00:00`) : null })}
                                className={input}
                            />
                        </label>
                        <label className="block">
                            To
                            <input
                                type="date"
                                value={inputValue(value.to)}
                                min={inputValue(value.from) || undefined}
                                onChange={(e) => onChange({ ...value, to: e.target.value ? new Date(`${e.target.value}T23:59:59.999`) : null })}
                                className={input}
                            />
                        </label>
                    </div>
                </>
            )}
        </Dropdown>
    );
}
