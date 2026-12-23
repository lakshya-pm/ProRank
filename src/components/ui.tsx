import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const styles = {
    primary: "bg-brand text-white hover:bg-brand-dark",
    plain: "border border-line bg-paper text-ink hover:bg-ground",
    quiet: "text-brand hover:bg-brand-soft",
    danger: "border border-bad/40 bg-paper text-bad hover:bg-bad-soft",
};
const base =
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold leading-tight transition-colors disabled:cursor-not-allowed disabled:opacity-55";

type Look = { look?: keyof typeof styles };

export function Button({ look = "primary", className, ...props }: ComponentProps<"button"> & Look) {
    return <button type="button" {...props} className={cn(base, styles[look], className)} />;
}

export function LinkButton({ look = "primary", className, ...props }: ComponentProps<typeof Link> & Look) {
    return <Link {...props} className={cn(base, styles[look], className)} />;
}

export function Card({ className, ...props }: ComponentProps<"section">) {
    return <section {...props} className={cn("rounded-xl border border-line bg-paper p-5", className)} />;
}

export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
    return (
        <label className={cn("block", className)}>
            <span className="mb-1 block font-semibold">{label}</span>
            {children}
            {hint && <span className="mt-1 block text-sm text-quiet">{hint}</span>}
        </label>
    );
}

export const inputClass =
    "w-full min-h-11 rounded-md border border-[#bcc7c1] bg-paper px-3 py-2 text-ink placeholder:text-[#7d8983] disabled:bg-ground";

export function Note({ tone = "info", children, className }: { tone?: "info" | "warn" | "bad"; children: ReactNode; className?: string }) {
    const tones = { info: "bg-brand-soft text-brand-dark", warn: "bg-warn-soft text-warn", bad: "bg-bad-soft text-bad" };
    return (
        <div role={tone === "bad" ? "alert" : undefined} className={cn("rounded-md px-4 py-3", tones[tone], className)}>
            {children}
        </div>
    );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
    return (
        <Card className="py-10 text-center">
            <h2 className="text-lg font-bold">{title}</h2>
            {children && <div className="mx-auto mt-1 max-w-md text-body">{children}</div>}
        </Card>
    );
}

export function PageTitle({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
    return (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
                <h1 className="text-2xl font-extrabold leading-tight tracking-tight">{title}</h1>
                {children && <p className="mt-1 max-w-2xl text-body">{children}</p>}
            </div>
            {action}
        </div>
    );
}
