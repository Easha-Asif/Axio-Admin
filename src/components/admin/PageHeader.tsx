export default function PageHeader({ title, subtitle, children }: {
    title: React.ReactNode;
    subtitle?: React.ReactNode;
    /** Buttons on the right. */
    children?: React.ReactNode;
}) {
    return (
        <div className="mb-8 flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
            <div className="min-w-0">
                <h2 className="text-[26px] leading-[1.25] font-extrabold tracking-[-0.02em] text-white sm:text-[34px]">{title}</h2>
                {subtitle && <p className="mt-1 text-[14px] leading-[20px] text-[#9CA3AF]">{subtitle}</p>}
            </div>
            {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
        </div>
    );
}
