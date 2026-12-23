import { SiteFooter, SiteHeader } from "./site";

export function Legal({ title, updated, sections }: { title: string; updated: string; sections: [string, string[]][] }) {
    return (
        <>
            <SiteHeader />
            <main className="mx-auto max-w-3xl px-4 py-12">
                <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
                <p className="text-quiet">Last updated {updated}</p>
                {sections.map(([heading, paragraphs]) => (
                    <section key={heading} className="mt-8">
                        <h2 className="text-xl font-bold">{heading}</h2>
                        {paragraphs.map((p) => (
                            <p key={p} className="mt-2 text-body">
                                {p}
                            </p>
                        ))}
                    </section>
                ))}
            </main>
            <SiteFooter />
        </>
    );
}
