import Link from "next/link";
import { LinkButton } from "./ui";

export function Logo() {
    return (
        <Link href="/" className="font-sign text-2xl leading-none text-brand" aria-label="ProRank home">
            ProRank
        </Link>
    );
}

export function SiteHeader() {
    return (
        <header className="border-b border-line bg-paper">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
                <Logo />
                <nav className="flex items-center gap-1 sm:gap-4">
                    <Link href="/markets" className="px-2 py-2 font-medium hover:text-brand">
                        Markets
                    </Link>
                    <Link href="/pricing" className="px-2 py-2 font-medium hover:text-brand">
                        Pricing
                    </Link>
                    <LinkButton href="/login" look="plain" className="whitespace-nowrap px-3">
                        <span className="sm:hidden">Sign in</span>
                        <span className="hidden sm:inline">Shopkeeper sign in</span>
                    </LinkButton>
                </nav>
            </div>
        </header>
    );
}

export function SiteFooter() {
    return (
        <footer className="mt-16 border-t border-line bg-paper">
            <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-[15px] text-body sm:flex-row sm:items-center sm:justify-between">
                <p>© {new Date().getFullYear()} ProRank, a product by Provision</p>
                <nav className="flex flex-wrap gap-x-5 gap-y-2">
                    <Link href="/partners" className="hover:text-brand">
                        Become a partner
                    </Link>
                    <Link href="/privacy" className="hover:text-brand">
                        Privacy
                    </Link>
                    <Link href="/terms" className="hover:text-brand">
                        Terms
                    </Link>
                    <a href="mailto:support@prorank.in" className="hover:text-brand">
                        support@prorank.in
                    </a>
                </nav>
            </div>
        </footer>
    );
}
