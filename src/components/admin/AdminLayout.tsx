"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu, Search, Zap } from "lucide-react";
import logo from "@/assets/axios.svg";
import Avatar from "@/components/admin/Avatar";
import LogoutDialog from "@/components/admin/LogoutDialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { comingSoon } from "@/lib/comingSoon";
import { useAdminProfile } from "@/modules/auth/hooks/useAdminProfile";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import { useSessionGuard } from "@/modules/auth/hooks/useSessionGuard";

const NAV_ITEMS = [
    {
        label: "Dashboard",
        href: "/dashboard",
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
                <rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
            </svg>
        ),
    },
    {
        label: "Creators",
        href: "/creators",
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
        ),
    },
    {
        label: "Content",
        href: "/content",
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
            </svg>
        ),
    },
    {
        label: "Revenue",
        href: "/revenue",
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
        ),
    },
    {
        label: "Payouts",
        href: "/payouts",
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="4" width="22" height="16" rx="2" ry="2" /><line x1="1" y1="10" x2="23" y2="10" />
            </svg>
        ),
    },
    {
        label: "Subscription",
        href: "/subscription",
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
        ),
    },
    {
        label: "Settings",
        href: "/settings",
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
        ),
    },
];

interface AdminLayoutProps {
    children: React.ReactNode;
    title: string;
    /** Date range shown beside the title. */
    dateRange?: React.ReactNode;
}

export default function AdminLayout({ children, title, dateRange }: AdminLayoutProps) {
    const pathname = usePathname();
    const { logout, loading, error: logoutError } = useAuth();
    useSessionGuard();
    const profile = useAdminProfile();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [logoutOpen, setLogoutOpen] = useState(false);

    return (
        <div className="flex h-dvh overflow-hidden bg-[#0D1117]">
            {/* Mobile Overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-20 bg-black/60 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-30 flex w-[256px] shrink-0 flex-col border-r border-[#1E2433] overflow-y-auto bg-[#0D1117] p-4 transition-transform duration-300 lg:static ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
            >
                {/* Logo */}
                <div className="flex h-[56px] shrink-0 items-start gap-3">
                    <Image src={logo} alt="" width={40} height={40} />
                    <div className="pt-0.5">
                        <p className="text-[16px] leading-[20px] font-bold text-white">AXIO</p>
                        <p className="text-[12px] leading-[16px] whitespace-nowrap text-[#9CA3AF]">Learn, Earn and Contribute</p>
                    </div>
                </div>

                {/* Nav */}
                <nav className="mt-4 flex-1 space-y-1">
                    {NAV_ITEMS.map((item) => {
                        const active = pathname === item.href || pathname.startsWith(item.href + "/");
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                aria-current={active ? "page" : undefined}
                                className={`flex h-[52px] items-center gap-3 rounded-[8px] px-3 text-[14px] font-medium transition-colors ${active ? "bg-blue-600/15 text-blue-400" : "text-[#9CA3AF] hover:bg-[#1E2433] hover:text-white"}`}
                            >
                                {item.icon}
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>

                {/* Storage widget: placeholder values, not part of this release */}
                <div className="mt-4 shrink-0">
                    <div className="rounded-[12px] border border-[#1E2433] bg-[#131B2E] p-4">
                        <p className="text-[12px] leading-[16px] text-[#9CA3AF]">Storage used</p>
                        <div className="mt-1 h-[6px] overflow-hidden rounded-full bg-[#1E2433]">
                            <div className="h-full w-3/4 rounded-full bg-blue-600" />
                        </div>
                        <p className="mt-2 text-[10px] leading-[15px] text-[#9CA3AF]">75% of 100GB plan used</p>
                    </div>
                    <button type="button" onClick={comingSoon} className="mt-4 flex h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-[8px] bg-blue-600 text-[14px] font-semibold text-white transition-colors hover:bg-blue-500">
                        <Zap size={16} />
                        Upgrade Plan
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                {/* Top Bar */}
                <header className="flex h-[73px] shrink-0 items-center justify-between gap-4 border-b border-[#1E2433] px-4 lg:px-8">
                    <div className="flex min-w-0 items-center gap-3 sm:gap-6">
                        <button
                            type="button"
                            aria-label="Open menu"
                            onClick={() => setSidebarOpen(!sidebarOpen)}
                            className="cursor-pointer text-[#9CA3AF] hover:text-white lg:hidden"
                        >
                            <Menu size={20} />
                        </button>
                        <h1 className="truncate text-[16px] leading-[28px] font-bold text-white sm:text-[18px]">{title}</h1>
                        {dateRange && (
                            <div className="flex items-center gap-6 max-md:hidden">
                                <span className="h-[24px] w-px bg-[#1E2433]" />
                                {dateRange}
                            </div>
                        )}
                    </div>

                    <div className="flex shrink-0 items-center gap-4">
                        {/* Search: placeholder, not part of this release */}
                        <label className="hidden h-[40px] w-[256px] items-center gap-2 rounded-[8px] border border-[#1E2433] bg-[#131B2E] px-3 text-[#6B7280] xl:flex">
                            <Search size={16} className="shrink-0" />
                            <input
                                type="text"
                                aria-label="Search analytics"
                                onKeyDown={(e) => { if (e.key === "Enter") comingSoon(); }}
                                placeholder="Search analytics..."
                                className="w-full bg-transparent text-[14px] text-white placeholder-[#6B7280] outline-none"
                            />
                        </label>

                        <button type="button" aria-label="Notifications" onClick={comingSoon} className="relative flex size-[40px] cursor-pointer items-center justify-center rounded-[8px] border border-[#1E2433] bg-[#131B2E] text-[#9CA3AF] transition-colors hover:text-white">
                            <Bell size={18} />
                            <span className="absolute top-2 right-2 size-[6px] rounded-full bg-blue-500" />
                        </button>

                        {/* Avatar / Logout */}
                        <button
                            type="button"
                            onClick={() => setLogoutOpen(true)}
                            aria-haspopup="dialog"
                            title={profile ? `${profile.name} (log out)` : "Log out"}
                            aria-label="Log out"
                            className="cursor-pointer rounded-full transition-opacity hover:opacity-80"
                        >
                            {profile
                                ? <Avatar name={profile.name} src={profile.photo} className="size-[40px] text-[14px]" />
                                : <Skeleton className="size-[40px] rounded-full" />}
                        </button>
                        <LogoutDialog
                            open={logoutOpen}
                            onClose={() => setLogoutOpen(false)}
                            onConfirm={logout}
                            busy={loading}
                            error={logoutError}
                            name={profile?.name ?? "Admin"}
                            photo={profile?.photo ?? null}
                        />
                    </div>
                </header>

                {/* Page Content */}
                {/* Content stops growing at 1600px and stays centred on very wide monitors. */}
                <main className="flex-1 overflow-y-auto p-4 [scrollbar-gutter:stable] lg:px-[max(32px,calc((100%-1600px)/2))] lg:py-8">
                    {/* The top bar has no room for the date range on phones. */}
                    {dateRange && <div className="mb-4 md:hidden">{dateRange}</div>}
                    {children}
                </main>
            </div>
        </div>
    );
}
