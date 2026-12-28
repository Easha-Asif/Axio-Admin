import { MoreVertical } from "lucide-react";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";

/** "More actions" menu for a table row. */
export default function ActionMenu({ actions }: {
    actions: { label: string; onClick: () => void; danger?: boolean }[];
}) {
    return (
        <Dropdown
            width={144}
            trigger={(props) => (
                <button type="button" aria-label="More actions" {...props} className="cursor-pointer rounded-[6px] p-1 text-[#9CA3AF] transition-colors hover:bg-[#1E2433] hover:text-white">
                    <MoreVertical size={18} />
                </button>
            )}
        >
            {(close) => actions.map(({ label, onClick, danger }) => (
                <DropdownItem key={label} danger={danger} onClick={() => { close(); onClick(); }}>{label}</DropdownItem>
            ))}
        </Dropdown>
    );
}
