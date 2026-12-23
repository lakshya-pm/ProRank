import type { CSSProperties } from "react";
import { SIGN_COLORS, type SignColor } from "@/lib/categories";

/** The business name on its colour. Used on the QR poster and the page behind it. */
export function Signboard({ name, line, color, as: Tag = "p" }: { name: string; line?: string | null; color: string; as?: "h1" | "p" }) {
    return (
        <div className="signboard w-full px-5 py-6 text-center" style={{ "--sign": SIGN_COLORS[color as SignColor] || SIGN_COLORS.green } as CSSProperties}>
            <Tag className="break-words text-3xl leading-tight text-balance">{name}</Tag>
            {line && <p className="mt-1 text-base font-medium tracking-normal opacity-90">{line}</p>}
        </div>
    );
}
