import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export const formatDate = (date: Date | string) =>
    new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

/** Midnight UTC of the current date in India, for daily totals. */
export function indiaDay(at: Date = new Date()): Date {
    const shifted = new Date(at.getTime() + 330 * 60_000);
    return new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()));
}

export function daysAgo(days: number, from: Date = new Date()): Date {
    return new Date(from.getTime() - days * 86_400_000);
}

/** A 10-digit Indian mobile number, or null. Accepts +91, 91 or 0 in front. */
export function indianMobile(input: string): string | null {
    let digits = input.replace(/\D/g, "");
    if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
    if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
    return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export const daysUntil = (date: Date, from: Date = new Date()) => Math.ceil((date.getTime() - from.getTime()) / 86_400_000);
