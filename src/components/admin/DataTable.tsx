export interface Column {
    label: string;
    align?: "left" | "center" | "right";
    /** Fixed share of the table, such as "w-[30%]", so columns don't move when data arrives. */
    width: string;
}

const ALIGN = { left: "text-left", center: "text-center", right: "text-right" };

export const CARD = "overflow-hidden rounded-[12px] border border-[#1E2433] bg-[#131B2E]";
export const ROW = "border-b border-[#1E2433] last:border-b-0";
export const CELL = "px-4 sm:px-6";

/**
 * Table that scrolls sideways inside its card on narrow screens. On phones each row
 * becomes a card with its column labels (.data-table in global.css).
 */
export default function DataTable({ columns, minWidth, children }: {
    columns: Column[];
    /** Width below which the table scrolls, in px. */
    minWidth: number;
    children: React.ReactNode;
}) {
    const labels = Object.fromEntries(columns.map(({ label }, i) => [`--label-${i + 1}`, JSON.stringify(label)]));
    return (
        <div className="overflow-x-auto">
            <table className={`data-table ${minWidth > 1200 ? "data-table-wide" : ""} w-full table-fixed [&_td>code]:align-middle [&_td>span]:align-middle`} style={{ minWidth, ...labels }}>
                <thead>
                    <tr className="border-b border-[#1E2433] bg-white/[0.02]">
                        {columns.map(({ label, align = "left", width }) => (
                            <th key={label} className={`h-[48px] text-[11px] font-semibold tracking-[0.05em] whitespace-nowrap text-[#9CA3AF] uppercase ${CELL} ${ALIGN[align]} ${width}`}>
                                {label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>{children}</tbody>
            </table>
        </div>
    );
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
    return (
        <tr>
            <td colSpan={colSpan} className="px-6 py-12 text-center text-[13px] text-[#9CA3AF]">{children}</td>
        </tr>
    );
}
