/** Settings card with a header row. */
export function SectionCard({ title, icon, action, children, className = "p-4 sm:p-6" }: {
    title: string;
    icon?: React.ReactNode;
    action?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <section className="overflow-hidden rounded-[12px] border border-[#1E2433] bg-[#131B2E]">
            <div className="flex min-h-[57px] flex-wrap items-center justify-between gap-2 border-b border-[#1E2433] px-4 py-3 sm:px-6">
                <h3 className="flex items-center gap-3 text-[16px] leading-[24px] font-bold text-white">
                    {icon && <span className="text-blue-400">{icon}</span>}
                    {title}
                </h3>
                {action}
            </div>
            <div className={className}>{children}</div>
        </section>
    );
}
