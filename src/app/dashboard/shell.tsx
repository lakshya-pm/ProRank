"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    Building2,
    ChartColumn,
    CreditCard,
    Home,
    LogOut,
    MapPinned,
    Menu,
    MessageCircle,
    Package,
    PenLine,
    Plug,
    Printer,
    Shield,
    Star,
    Store,
    UserRound,
    UserSearch,
    X,
} from "lucide-react";
import { Logo } from "@/components/site";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";

interface Props {
    shops: { id: string; name: string; city: string | null }[];
    activeId?: string;
    /** How many things wait on a page, by its address. */
    waiting: Record<string, number>;
    partner: boolean;
    admin: boolean;
    children: React.ReactNode;
}

const MAIN = [
    { href: "/dashboard", icon: Home, label: "Home" },
    { href: "/dashboard/ranking", icon: MapPinned, label: "Ranking" },
    { href: "/dashboard/reviews", icon: Star, label: "Reviews" },
    { href: "/dashboard/whatsapp", icon: MessageCircle, label: "WhatsApp" },
];
const MORE = [
    { href: "/dashboard/posts", icon: PenLine, label: "Posts" },
    { href: "/dashboard/profile", icon: UserSearch, label: "Google profile" },
    { href: "/dashboard/results", icon: ChartColumn, label: "Results" },
    { href: "/dashboard/catalogue", icon: Package, label: "Catalogue" },
    { href: "/dashboard/poster", icon: Printer, label: "QR poster" },
    { href: "/dashboard/business", icon: Store, label: "Business and autopilot" },
    { href: "/dashboard/connections", icon: Plug, label: "Connections" },
    { href: "/dashboard/billing", icon: CreditCard, label: "Plan and coins" },
    { href: "/dashboard/account", icon: UserRound, label: "Account" },
];

export function chooseShop(id: string) {
    document.cookie = `prorank-shop=${id}; path=/; max-age=31536000; samesite=lax`;
}

export function Shell({ shops, activeId, waiting, partner, admin, children }: Props) {
    const path = usePathname();
    const router = useRouter();
    const [open, setOpen] = useState(false);

    const extra = [
        ...(partner || shops.length > 1 ? [{ href: "/dashboard/locations", icon: Building2, label: "All businesses" }] : []),
        ...(admin ? [{ href: "/dashboard/admin", icon: Shield, label: "Admin" }] : []),
    ];
    const items = activeId ? [...MAIN, ...MORE, ...extra] : [...extra, MORE[MORE.length - 1]];

    const row = (item: (typeof MAIN)[number]) => (
        <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            aria-current={path === item.href ? "page" : undefined}
            className={cn(
                "flex min-h-11 items-center gap-3 rounded-lg px-3",
                path === item.href ? "bg-brand-soft font-bold text-brand-dark" : "text-ink hover:bg-ground",
            )}
        >
            <item.icon className="size-5 shrink-0" aria-hidden /> {item.label}
            {waiting[item.href] > 0 && (
                <span className="ml-auto rounded-full bg-bad px-2 text-sm font-bold text-white">{waiting[item.href]}</span>
            )}
        </Link>
    );
    const picker = shops.length > 1 && (
        <select
            aria-label="Business"
            value={activeId}
            onChange={(e) => {
                chooseShop(e.target.value);
                setOpen(false);
                router.refresh();
            }}
            className="min-h-11 w-full rounded-md border border-line bg-paper px-2"
        >
            {shops.map((s) => (
                <option key={s.id} value={s.id}>
                    {s.city ? `${s.name}, ${s.city}` : s.name}
                </option>
            ))}
        </select>
    );
    const signOut = (
        <button
            type="button"
            className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 hover:bg-ground"
            onClick={async () => {
                await api("/api/auth/logout", { body: {} });
                location.href = "/";
            }}
        >
            <LogOut className="size-5" aria-hidden /> Sign out
        </button>
    );

    return (
        <div className="lg:grid lg:grid-cols-[15rem_1fr]">
            <aside className="no-print sticky top-0 hidden h-screen flex-col gap-1 overflow-y-auto border-r border-line bg-paper p-3 lg:flex">
                <div className="px-3 py-3">
                    <Logo />
                </div>
                {picker}
                <nav className="flex flex-col gap-0.5 pt-2">{items.map(row)}</nav>
                <div className="mt-auto pt-4">{signOut}</div>
            </aside>

            <div className="min-w-0 pb-24 lg:pb-10">
                <header className="no-print flex h-14 items-center justify-between gap-3 border-b border-line bg-paper px-4 lg:hidden">
                    <Logo />
                    <div className="min-w-0 max-w-[60%]">
                        {picker || <p className="truncate font-semibold">{shops.find((s) => s.id === activeId)?.name}</p>}
                    </div>
                </header>
                <main className="mx-auto max-w-4xl px-4 py-6">{children}</main>
            </div>

            {open && (
                <div className="no-print fixed inset-0 z-40 overflow-y-auto bg-paper p-4 pb-24 lg:hidden">
                    <div className="mb-2 flex items-center justify-between">
                        <Logo />
                        <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="grid size-11 place-items-center">
                            <X aria-hidden />
                        </button>
                    </div>
                    <nav className="flex flex-col gap-0.5">{items.map(row)}</nav>
                    {signOut}
                </div>
            )}
            <nav
                aria-label="Main"
                className="no-print fixed inset-x-0 bottom-0 z-50 grid grid-flow-col auto-cols-fr border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden"
            >
                {(activeId ? MAIN : []).map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        aria-current={path === item.href ? "page" : undefined}
                        className={cn("relative flex flex-col items-center py-2 text-xs", path === item.href ? "font-bold text-brand" : "text-body")}
                    >
                        <item.icon className="size-6" aria-hidden /> {item.label}
                        {waiting[item.href] > 0 && (
                            <span className="absolute left-1/2 top-1 ml-1.5 rounded-full bg-bad px-1.5 text-xs font-bold text-white">{waiting[item.href]}</span>
                        )}
                    </Link>
                ))}
                <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex flex-col items-center py-2 text-xs text-body">
                    <Menu className="size-6" aria-hidden /> More
                </button>
            </nav>
        </div>
    );
}
