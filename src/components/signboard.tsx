import type { CSSProperties } from "react";
import { SIGN_COLORS, type SignColor } from "@/lib/categories";
import { cn } from "@/lib/utils";

interface Props {
    name: string;
    localName?: string | null;
    line?: string | null;
    color: string;
    size?: "card" | "page";
    as?: "h1" | "h2" | "h3" | "p";
}

export function Signboard({ name, localName, line, color, size = "card", as: Tag = "h3" }: Props) {
    const sign = SIGN_COLORS[color as SignColor] || SIGN_COLORS.green;
    return (
        <div className={cn("signboard text-center", size === "page" ? "px-6 py-7 sm:py-9" : "px-5 py-5")} style={{ "--sign": sign } as CSSProperties}>
            <Tag className={cn("font-sign leading-tight text-balance break-words", size === "page" ? "text-3xl sm:text-5xl" : "text-2xl")}>{name}</Tag>
            {localName && (
                <p lang="hi" className={cn("font-sign leading-snug", size === "page" ? "mt-1 text-xl sm:text-2xl" : "text-lg")}>
                    {localName}
                </p>
            )}
            {line && <p className={cn("mt-1 text-white/90", size === "page" ? "text-lg" : "text-[15px]")}>{line}</p>}
        </div>
    );
}
