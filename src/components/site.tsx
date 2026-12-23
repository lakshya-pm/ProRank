import Link from "next/link";
import { cn } from "@/lib/utils";

export const CALL = "https://calendly.com/prorankindia/new-meeting";
export const EMAIL = "founder@prorank.in";

export function Logo({ dark }: { dark?: boolean }) {
    return (
        <Link href="/" className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight" aria-label="ProRank home">
            <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-mint text-lg text-night">
                P
            </span>
            <span className={dark ? "text-white" : "text-ink"}>ProRank</span>
        </Link>
    );
}

/** Buttons for the dark public pages. */
export const cta = {
    primary: "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-6 font-bold text-night hover:bg-[#dfe7e3]",
    outline: "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-night-line px-6 font-bold text-white hover:border-fog",
};

export function SiteHeader() {
    const link = "hidden px-3 py-2 font-semibold text-fog hover:text-white sm:block";
    return (
        <header className="sticky top-0 z-40 px-3 pt-3">
            <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 rounded-full border border-night-line bg-night-soft pl-3 pr-1.5">
                <Logo dark />
                <nav className="flex items-center gap-1">
                    <Link href="/#features" className={link}>
                        Features
                    </Link>
                    <Link href="/pricing" className={link}>
                        Pricing
                    </Link>
                    <Link href="/login" className="px-3 py-2 font-semibold text-fog hover:text-white">
                        Sign in
                    </Link>
                    <Link href="/#check" className="inline-flex min-h-11 items-center rounded-full bg-mint px-5 font-bold text-night hover:bg-[#34d399]">
                        Free check
                    </Link>
                </nav>
            </div>
        </header>
    );
}

export function SiteFooter() {
    return (
        <footer className="mt-24 border-t border-night-line">
            <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-fog sm:flex-row sm:items-center sm:justify-between">
                <p>© {new Date().getFullYear()} ProRank. Built in Mumbai.</p>
                <nav className="flex flex-wrap gap-x-5 gap-y-2">
                    {[
                        ["/pricing", "Pricing"],
                        ["/partners", "Partners"],
                        ["/privacy", "Privacy"],
                        ["/terms", "Terms"],
                    ].map(([href, label]) => (
                        <Link key={href} href={href} className="hover:text-white">
                            {label}
                        </Link>
                    ))}
                    <a href={`mailto:${EMAIL}`} className="hover:text-white">
                        {EMAIL}
                    </a>
                </nav>
            </div>
        </footer>
    );
}

/** The dark page around everything public. */
export function Site({ children, className }: { children: React.ReactNode; className?: string }) {
    return (
        <div className="min-h-screen bg-night text-white">
            <SiteHeader />
            <main className={cn("mx-auto max-w-6xl px-4 pt-14", className)}>{children}</main>
            <SiteFooter />
        </div>
    );
}
