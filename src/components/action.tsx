"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { Button } from "./ui";

interface Props {
    path: string;
    method?: "POST" | "PATCH" | "DELETE";
    body?: unknown;
    children: ReactNode;
    busy?: string;
    look?: "primary" | "plain" | "quiet" | "danger";
    /** Asks once more before doing it. */
    confirm?: string;
    className?: string;
    disabled?: boolean;
}

/** A button that calls the API, shows any error next to it, and refreshes the page when it worked. */
export function Action({ path, method = "POST", body, children, busy = "Working…", look, confirm, className, disabled }: Props) {
    const router = useRouter();
    const [state, setState] = useState<"idle" | "asking" | "busy">("idle");
    const [error, setError] = useState("");

    const run = async () => {
        setState("busy");
        setError("");
        const result = await api(path, { method, body });
        setState("idle");
        if (result.success) router.refresh();
        else setError(result.error);
    };

    if (state === "asking") {
        return (
            <span className="inline-flex flex-wrap items-center gap-2">
                <span>{confirm}</span>
                <Button look="danger" onClick={run}>
                    Yes
                </Button>
                <Button look="plain" onClick={() => setState("idle")}>
                    No
                </Button>
            </span>
        );
    }
    return (
        <span className="inline-flex flex-col items-start gap-1">
            <Button look={look} className={className} disabled={disabled || state === "busy"} onClick={() => (confirm ? setState("asking") : run())}>
                {state === "busy" ? busy : children}
            </Button>
            {error && (
                <span role="alert" className="text-bad">
                    {error}
                </span>
            )}
        </span>
    );
}
