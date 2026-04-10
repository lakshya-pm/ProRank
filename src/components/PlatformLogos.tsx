"use client";

import React from "react";
import { cn } from "@/lib/utils";

// ═══════ GOOGLE "G" LOGO ═══════
export function GoogleLogo({ className }: { className?: string }) {
    return (
        <svg className={cn("w-5 h-5", className)} viewBox="0 0 24 24" fill="none">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
        </svg>
    );
}

// ═══════ FACEBOOK "f" LOGO ═══════
export function FacebookLogo({ className }: { className?: string }) {
    return (
        <svg className={cn("w-5 h-5", className)} viewBox="0 0 24 24" fill="none">
            <path d="M24 12c0-6.627-5.373-12-12-12S0 5.373 0 12c0 5.99 4.388 10.954 10.125 11.854V15.47H7.078V12h3.047V9.356c0-3.007 1.792-4.668 4.533-4.668 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.875V12h3.328l-.532 3.47h-2.796v8.385C19.612 22.954 24 17.99 24 12z" fill="#1877F2" />
            <path d="M16.671 15.47L17.203 12h-3.328V9.75c0-.949.465-1.875 1.956-1.875h1.513V4.922s-1.374-.235-2.686-.235c-2.741 0-4.533 1.66-4.533 4.668V12H7.078v3.47h3.047v8.385a12.09 12.09 0 0 0 3.75 0V15.47h2.796z" fill="#FFFFFF" />
        </svg>
    );
}

// ═══════ INSTAGRAM GRADIENT LOGO ═══════
export function InstagramLogo({ className }: { className?: string }) {
    return (
        <svg className={cn("w-5 h-5", className)} viewBox="0 0 24 24" fill="none">
            <defs>
                <radialGradient id="ig-gradient" cx="30%" cy="107%" r="150%">
                    <stop offset="0%" stopColor="#fdf497" />
                    <stop offset="5%" stopColor="#fdf497" />
                    <stop offset="45%" stopColor="#fd5949" />
                    <stop offset="60%" stopColor="#d6249f" />
                    <stop offset="90%" stopColor="#285AEB" />
                </radialGradient>
            </defs>
            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" fill="url(#ig-gradient)" />
        </svg>
    );
}

// ═══════ PLATFORM LOGO BY TYPE ═══════
export function PlatformLogo({
    type,
    className,
    size = "md",
}: {
    type: "GOOGLE" | "FACEBOOK" | "INSTAGRAM" | string;
    className?: string;
    size?: "sm" | "md" | "lg";
}) {
    const sizeMap = {
        sm: "w-4 h-4",
        md: "w-5 h-5",
        lg: "w-6 h-6",
    };

    const sizeClass = sizeMap[size];

    switch (type.toUpperCase()) {
        case "GOOGLE":
            return <GoogleLogo className={cn(sizeClass, className)} />;
        case "FACEBOOK":
            return <FacebookLogo className={cn(sizeClass, className)} />;
        case "INSTAGRAM":
            return <InstagramLogo className={cn(sizeClass, className)} />;
        default:
            return <span className={cn("text-xs font-bold", className)}>?</span>;
    }
}

// ═══════ PLATFORM ICON WITH BACKGROUND ═══════
export function PlatformIconBadge({
    type,
    size = "md",
    className,
}: {
    type: "GOOGLE" | "FACEBOOK" | "INSTAGRAM" | string;
    size?: "sm" | "md" | "lg";
    className?: string;
}) {
    const bgMap: Record<string, string> = {
        GOOGLE: "bg-white border border-gray-200",
        FACEBOOK: "bg-[#1877F2]",
        INSTAGRAM: "bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]",
    };

    const containerSizeMap = {
        sm: "w-8 h-8",
        md: "w-10 h-10",
        lg: "w-12 h-12",
    };

    const logoSizeMap = {
        sm: "sm" as const,
        md: "md" as const,
        lg: "lg" as const,
    };

    const bg = bgMap[type.toUpperCase()] || "bg-gray-500";

    return (
        <div className={cn(
            "rounded-lg flex items-center justify-center",
            containerSizeMap[size],
            bg,
            className
        )}>
            {type.toUpperCase() === "GOOGLE" ? (
                <PlatformLogo type={type} size={logoSizeMap[size]} />
            ) : type.toUpperCase() === "FACEBOOK" ? (
                <FacebookLogo className={cn(
                    size === "sm" ? "w-4 h-4" : size === "lg" ? "w-6 h-6" : "w-5 h-5",
                )} />
            ) : (
                <svg className={cn(
                    size === "sm" ? "w-4 h-4" : size === "lg" ? "w-6 h-6" : "w-5 h-5",
                    "text-white"
                )} viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
                </svg>
            )}
        </div>
    );
}
