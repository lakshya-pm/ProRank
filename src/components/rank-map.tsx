import { cn } from "@/lib/utils";

/** Green, amber and red always come with the number, so colour is never the only sign. */
const tone = (cell: number | null) =>
    cell === null ? "bg-[#4b5563] text-white" : cell <= 3 ? "bg-[#047857] text-white" : cell <= 10 ? "bg-[#f2b134] text-[#2b1d00]" : "bg-[#c2352b] text-white";

export const metres = (m: number) => (m >= 1000 ? `${m / 1000} km` : `${m} m`);

interface Props {
    cells: (number | null)[];
    /** Metres from the business to each side. */
    radius: number;
    dark?: boolean;
    small?: boolean;
}

/** Where a business shows up when people search from each of these places. The business is in the middle. */
export function RankMap({ cells, radius, dark, small }: Props) {
    const size = Math.sqrt(cells.length);
    const middle = (cells.length - 1) / 2;
    const say = (cell: number | null) => (cell === null ? "not in the first 20" : `position ${cell}`);
    return (
        <figure className="rank-map w-full">
            <div className={cn("relative overflow-hidden rounded-xl border", dark ? "border-night-line bg-night-soft" : "border-line bg-[#eef3f0]", small ? "p-3" : "p-4 sm:p-6")}>
                {/* Streets are left out on purpose: this is a grid of distances, not a street map. */}
                <svg aria-hidden className={cn("absolute inset-0 size-full", dark ? "text-night-line" : "text-[#d5dfd9]")} viewBox="0 0 100 100" preserveAspectRatio="none">
                    {[16, 31, 46].map((r) => (
                        <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                    ))}
                </svg>
                <ol className="relative grid gap-2 sm:gap-3" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
                    {cells.map((cell, i) => (
                        <li key={i} className="grid place-items-center">
                            <span
                                className={cn(
                                    "grid aspect-square w-full max-w-14 place-items-center rounded-full font-bold tabular-nums",
                                    small ? "text-sm" : "text-base sm:text-lg",
                                    tone(cell),
                                    i === middle && (dark ? "ring-3 ring-white" : "ring-3 ring-ink"),
                                )}
                            >
                                <span aria-hidden>{cell ?? "20+"}</span>
                                <span className="sr-only">
                                    {i === middle ? "At the business: " : `Row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}: `}
                                    {say(cell)}
                                </span>
                            </span>
                        </li>
                    ))}
                </ol>
            </div>
            <figcaption className={cn("mt-2 flex flex-wrap justify-between gap-x-4 text-sm", dark ? "text-fog" : "text-quiet")}>
                <span>North is up. The ring marks the business.</span>
                <span>{metres(radius)} to each side</span>
            </figcaption>
        </figure>
    );
}

export function RankLegend({ dark }: { dark?: boolean }) {
    const items: [number | null, string][] = [
        [1, "Top 3"],
        [4, "4 to 10"],
        [11, "11 to 20"],
        [null, "Not in the first 20"],
    ];
    return (
        <ul className={cn("flex flex-wrap gap-x-4 gap-y-1 text-sm", dark ? "text-fog" : "text-body")}>
            {items.map(([cell, label]) => (
                <li key={label} className="flex items-center gap-1.5">
                    <span aria-hidden className={cn("size-3 rounded-full", tone(cell))} /> {label}
                </li>
            ))}
        </ul>
    );
}
