export interface DateRange {
    from: Date | null;
    to: Date | null;
}

export const ALL_TIME: DateRange = { from: null, to: null };

export function inRange(date: Date | null, { from, to }: DateRange): boolean {
    if (!from && !to) return true;
    return !!date && (!from || date >= from) && (!to || date <= to);
}
