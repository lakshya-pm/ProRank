"use client";

import { Button } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
    return (
        <main className="mx-auto max-w-xl px-4 py-20 text-center">
            <h1 className="text-3xl font-bold">Something went wrong</h1>
            <p className="mt-2 text-body">It is a problem on our side. Please try again.</p>
            <Button onClick={reset} className="mt-6">
                Try again
            </Button>
        </main>
    );
}
