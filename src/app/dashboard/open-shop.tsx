"use client";

import { Button } from "@/components/ui";
import { chooseShop } from "./shell";

export function OpenShop({ id }: { id: string }) {
    return (
        <Button
            look="plain"
            onClick={() => {
                chooseShop(id);
                location.href = "/dashboard";
            }}
        >
            Open
        </Button>
    );
}
