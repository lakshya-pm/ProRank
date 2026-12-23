import Link from "next/link";
import { cta, Site } from "@/components/site";

export default function NotFound() {
    return (
        <Site className="max-w-xl py-24 text-center">
            <h1 className="text-4xl font-black tracking-tight">This page is not here</h1>
            <p className="mt-3 text-fog">The link may be old or mistyped.</p>
            <Link href="/" className={`${cta.primary} mt-7`}>
                Go to the home page
            </Link>
        </Site>
    );
}
