export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            onClick={() => onChange(!checked)}
            className={`relative h-[24px] w-[44px] shrink-0 cursor-pointer rounded-full transition-colors ${checked ? "bg-blue-600" : "bg-[#374151]"}`}
        >
            <span className={`absolute top-[2px] left-[2px] size-[20px] rounded-full bg-white shadow transition-transform ${checked ? "translate-x-[20px]" : ""}`} />
        </button>
    );
}
