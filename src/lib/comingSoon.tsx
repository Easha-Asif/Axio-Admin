import { Sparkles } from "lucide-react";
import toast from "react-hot-toast";

/** Notice for controls that aren't part of this release. Repeated taps reuse one toast. */
export const comingSoon = () => {
    toast("Coming Soon", { id: "coming-soon", icon: <Sparkles size={16} className="text-blue-400" /> });
};
