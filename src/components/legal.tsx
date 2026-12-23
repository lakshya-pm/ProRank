import { Site } from "./site";

export function Legal({ title, updated, sections }: { title: string; updated: string; sections: [string, string[]][] }) {
    return (
        <Site className="max-w-3xl">
            <h1 className="text-4xl font-extrabold tracking-tight">{title}</h1>
            <p className="mt-2 text-fog">Last updated {updated}</p>
            {sections.map(([heading, paragraphs]) => (
                <section key={heading} className="mt-9">
                    <h2 className="text-xl font-bold">{heading}</h2>
                    {paragraphs.map((p) => (
                        <p key={p} className="mt-2 text-fog">
                            {p}
                        </p>
                    ))}
                </section>
            ))}
        </Site>
    );
}
