type Cell = string | number | null | undefined;

function escapeCell(value: Cell): string {
    let s = String(value ?? "");
    // Text starting with these characters would run as a formula in Excel / Sheets.
    if (typeof value !== "number" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function downloadCsv(name: string, rows: Cell[][]) {
    const csv = rows.map((r) => r.map(escapeCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}-${new Date().toLocaleDateString("en-CA")}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
