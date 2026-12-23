"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import type { EventType } from "@/lib/shops";

export function track(shop: string, type: EventType) {
    const body = new Blob([JSON.stringify({ shop, type })], { type: "application/json" });
    navigator.sendBeacon("/api/track", body);
}

export function TrackView({ shop, type }: { shop: string; type: EventType }) {
    const sent = useRef(false);
    useEffect(() => {
        if (sent.current) return;
        sent.current = true;
        track(shop, type);
    }, [shop, type]);
    return null;
}

export function TrackLink({ shop, type, ...props }: ComponentProps<"a"> & { shop: string; type: EventType }) {
    return <a {...props} onClick={() => track(shop, type)} />;
}
