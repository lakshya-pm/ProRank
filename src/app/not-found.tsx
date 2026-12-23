import { SiteFooter, SiteHeader } from "@/components/site";
import { LinkButton } from "@/components/ui";

export default function NotFound() {
    return (
        <>
            <SiteHeader />
            <main className="mx-auto max-w-xl px-4 py-20 text-center">
                <h1 className="text-3xl font-bold">This page is not here</h1>
                <p className="mt-2 text-body">The shop may have moved or closed its page.</p>
                <LinkButton href="/markets" className="mt-6">
                    Find a shop
                </LinkButton>
            </main>
            <SiteFooter />
        </>
    );
}
