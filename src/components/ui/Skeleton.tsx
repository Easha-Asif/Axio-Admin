/**
 * Shimmering placeholder. Size and shape come from className.
 *
 * Every skeleton on the page shares one light sweep: the highlight is painted
 * against the viewport (background-attachment: fixed), so it glides across all
 * placeholders as a single continuous wave instead of each block pulsing alone.
 *
 * The styles ship with the component (React 19 hoists and dedupes the <style> tag),
 * so the shimmer works without depending on a global stylesheet reload.
 */
const CSS = `
.axio-skeleton {
  display: block;
  background-color: rgba(255, 255, 255, 0.055);
  background-image: linear-gradient(
    100deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0) 38%,
    rgba(148, 178, 255, 0.10) 46%,
    rgba(255, 255, 255, 0.16) 50%,
    rgba(148, 178, 255, 0.10) 54%,
    rgba(255, 255, 255, 0) 62%,
    rgba(255, 255, 255, 0) 100%
  );
  background-size: 250vw 100%;
  background-repeat: no-repeat;
  background-attachment: fixed;
  animation: axio-skeleton-sweep 1.9s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}
.axio-skeleton--strong { background-color: rgba(255, 255, 255, 0.085); }
@keyframes axio-skeleton-sweep {
  0% { background-position: 150vw 0; }
  100% { background-position: -100vw 0; }
}
@media (prefers-reduced-motion: reduce) {
  .axio-skeleton { animation: none; background-image: none; }
}
`;

export function Skeleton({ className = "", strong = false, style }: {
    className?: string;
    /** Brighter base, for placeholders on raised cards. */
    strong?: boolean;
    style?: React.CSSProperties;
}) {
    return (
        <>
            <style href="axio-skeleton" precedence="default">{CSS}</style>
            <span
                aria-hidden
                style={style}
                className={`axio-skeleton ${strong ? "axio-skeleton--strong" : ""} ${/(^|\s)rounded(-|\s|$)/.test(className) ? "" : "rounded-[6px]"} ${className}`}
            />
        </>
    );
}

/**
 * Button-shaped placeholder: a filled (primary) or outlined (secondary) shell with
 * an icon dot and a label bar. Give it the real button's height and width so
 * nothing shifts when the button appears.
 */
export function SkeletonButton({
    className = "",
    variant = "primary",
    label = "w-24",
    icon = true,
}: {
    className?: string;
    variant?: "primary" | "secondary";
    /** Width class of the label bar. */
    label?: string;
    icon?: boolean;
}) {
    const primary = variant === "primary";
    return (
        <span
            aria-hidden
            className={`relative inline-flex shrink-0 items-center justify-center gap-[10px] overflow-hidden rounded-[8px] ${primary ? "" : "border border-[#ffffff1a]"} ${className}`}
        >
            {primary && <Skeleton strong className="absolute inset-0" />}
            {icon && <Skeleton strong={primary} className="relative size-[14px] rounded-[4px]" />}
            <Skeleton strong={primary} className={`relative h-[10px] ${label}`} />
        </span>
    );
}
