import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { Logo } from "@/components/site";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage() {
    if (await currentUser()) redirect("/dashboard");
    return (
        <main className="mx-auto min-h-screen max-w-md px-4 py-10">
            <div className="mb-8 text-center">
                <Logo />
            </div>
            <LoginForm />
        </main>
    );
}
