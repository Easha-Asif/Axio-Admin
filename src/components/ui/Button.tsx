type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "secondary" | "danger" | "success";
    size?: "md" | "sm";
    icon?: React.ReactNode;
    /** Action in progress: swaps the icon for a spinner and disables the button. */
    busy?: boolean;
};

const VARIANTS = {
    primary: "bg-blue-600 hover:bg-blue-500 text-white",
    secondary: "bg-[#131B2E] border border-[#1E2433] text-[#D1D5DB] hover:text-white hover:border-[#2E3A4E]",
    danger: "bg-red-600 hover:bg-red-500 text-white",
    success: "bg-emerald-600 hover:bg-emerald-500 text-white",
};

const SIZES = {
    md: "h-[44px] px-4 gap-2.5 text-[14px]",
    sm: "h-[30px] px-3 gap-2 text-[12px]",
};

export function Spinner({ className = "size-[14px]" }: { className?: string }) {
    return <span aria-hidden className={`inline-block shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} />;
}

export function Button({ variant = "primary", size = "md", icon, busy, disabled, className = "", children, ...rest }: ButtonProps) {
    return (
        <button
            type="button"
            {...rest}
            disabled={disabled || busy}
            className={`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[8px] font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${SIZES[size]} ${VARIANTS[variant]} ${className}`}
        >
            {busy ? <Spinner /> : icon}
            {children}
        </button>
    );
}
