import { useCallback, useEffect, useRef, useState } from "react";
import { Sale, SaleLookup } from "../normalize";
import { revenueService } from "../services/revenue.service";

/** One set of sales that loads on request and keeps its data on screen while reloading. */
function useSales(status: "paid" | "all", lookup: SaleLookup, enabled: boolean) {
    const [sales, setSales] = useState<Sale[] | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            setSales(await revenueService.getSales({ lookup, status, names: true }));
        } catch (e: any) {
            setError(e.message || "Failed to load transactions");
        } finally {
            setLoading(false);
        }
    }, [lookup, status]);

    useEffect(() => { if (enabled) load(); }, [enabled, load]);

    return { sales, loading, error, load };
}

/**
 * Paid sales for the totals. Everything else (abandoned, failed…) is only read when
 * `needAll` is set, because the default view never shows it.
 */
export const useRevenue = (needAll: boolean) => {
    const lookup = useRef<SaleLookup>(null);
    lookup.current ??= new SaleLookup();
    const paid = useSales("paid", lookup.current, true);
    const all = useSales("all", lookup.current, needAll);
    return { paid, all };
};
