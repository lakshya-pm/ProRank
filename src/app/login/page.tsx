"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
    Mail,
    Phone,
    Shield,
    TrendingUp,
    Loader2,
    ArrowLeft,
    CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";

type AuthMode = "email" | "phone";
type Step = "input" | "otp";

export default function LoginPage() {
    const [mode, setMode] = useState<AuthMode>("email");
    const [step, setStep] = useState<Step>("input");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [countryCode] = useState("91");
    const [otp, setOtp] = useState(["", "", "", ""]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [countdown, setCountdown] = useState(0);

    const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
    const router = useRouter();

    // Countdown timer for resend
    useEffect(() => {
        if (countdown > 0) {
            const t = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(t);
        }
    }, [countdown]);

    const identifier = mode === "email" ? email : phone;
    const displayIdentifier = mode === "email"
        ? `${email.slice(0, 3)}•••@${email.split("@")[1] || ""}`
        : `+${countryCode} ${phone.slice(0, 5)}•••••`;

    // Validate input
    const isInputValid = mode === "email"
        ? email.includes("@") && email.includes(".")
        : phone.length >= 10;

    // Send OTP
    const handleSendOTP = async () => {
        if (!isInputValid) {
            setError(mode === "email" ? "Enter a valid email address" : "Enter a valid 10-digit number");
            return;
        }
        setLoading(true);
        setError("");
        try {
            const endpoint = mode === "email" ? "/api/auth/send-email-otp" : "/api/auth/send-otp";
            const body = mode === "email"
                ? { email: email.trim().toLowerCase() }
                : { phone: phone.replace(/\D/g, ""), countryCode };

            const res = await fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            const data = await res.json();
            if (data.success) {
                setStep("otp");
                setCountdown(30);
                setTimeout(() => otpRefs.current[0]?.focus(), 200);
            } else {
                setError(data.error || "Failed to send OTP");
            }
        } catch {
            setError("Network error. Try again.");
        } finally {
            setLoading(false);
        }
    };

    // Verify OTP
    const handleVerifyOTP = async () => {
        const code = otp.join("");
        if (code.length !== 4) {
            setError("Enter the complete 4-digit code");
            return;
        }
        setLoading(true);
        setError("");
        try {
            const body = mode === "email"
                ? { email: email.trim().toLowerCase(), otp: code }
                : { phone: phone.replace(/\D/g, ""), countryCode, otp: code };

            const res = await fetch("/api/auth/verify-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            const data = await res.json();
            if (data.success) {
                router.push("/dashboard");
            } else {
                setError(data.error || "Invalid OTP");
                setLoading(false);
            }
        } catch {
            setError("Network error. Try again.");
            setLoading(false);
        }
    };

    const handleResend = () => {
        setOtp(["", "", "", ""]);
        setError("");
        handleSendOTP();
    };

    const handleOtpChange = (index: number, value: string) => {
        if (!/^\d*$/.test(value)) return;
        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);

        if (value && index < 3) {
            otpRefs.current[index + 1]?.focus();
        }

        // Auto-submit on last digit
        if (index === 3 && value) {
            const code = newOtp.join("");
            if (code.length === 4) {
                // Use ref-based approach to avoid stale closure
                setTimeout(() => {
                    const btn = document.getElementById("verify-btn");
                    btn?.click();
                }, 150);
            }
        }
    };

    const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            otpRefs.current[index - 1]?.focus();
        }
        if (e.key === "Enter") {
            e.preventDefault();
            handleVerifyOTP();
        }
    };

    const handleOtpPaste = (e: React.ClipboardEvent) => {
        e.preventDefault();
        const paste = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4);
        if (paste.length === 4) {
            setOtp(paste.split(""));
            otpRefs.current[3]?.focus();
        }
    };

    const switchMode = (newMode: AuthMode) => {
        setMode(newMode);
        setStep("input");
        setOtp(["", "", "", ""]);
        setError("");
    };

    return (
        <div className="min-h-screen bg-surface-dark flex">

            {/* Left Panel - Branding */}
            <div className="hidden lg:flex flex-col justify-center flex-1 px-16 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-brand/10 via-transparent to-accent/5" />
                <div className="absolute top-20 -left-20 w-72 h-72 bg-brand/10 rounded-full blur-3xl" />
                <div className="absolute bottom-20 -right-20 w-72 h-72 bg-accent/10 rounded-full blur-3xl" />

                <div className="relative z-10">
                    <Link href="/" className="flex items-center gap-3 mb-12">
                        <div className="w-12 h-12 rounded-xl bg-emerald-600 flex items-center justify-center">
                            <TrendingUp className="w-7 h-7 text-white" />
                        </div>
                        <span className="text-2xl font-bold text-text-primary tracking-tight">Pro<span className="text-brand">Rank</span><span className="text-text-muted font-semibold">.in</span></span>
                    </Link>

                    <h1 className="text-4xl xl:text-5xl font-bold text-text-primary leading-tight mb-4">
                        Rank Higher.
                        <br />
                        <span className="gradient-text">Do Nothing.</span>
                    </h1>
                    <p className="text-text-secondary text-lg max-w-md leading-relaxed mb-10">
                        AI generates posts, replies to reviews, and grows your business — while you sleep.
                    </p>

                    <div className="flex gap-6">
                        {[
                            { value: "500", label: "Free Coins" },
                            { value: "3", label: "Platforms" },
                            { value: "2min", label: "Setup" },
                        ].map((s) => (
                            <div key={s.label} className="text-center">
                                <div className="text-2xl font-bold text-brand">{s.value}</div>
                                <div className="text-xs text-text-muted">{s.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right Panel - Auth */}
            <div className="flex-1 flex items-center justify-center p-6">
                <div className="w-full max-w-md">
                    {/* Mobile logo */}
                    <Link href="/" className="flex items-center gap-2 mb-8 lg:hidden">
                        <div className="w-9 h-9 rounded-lg bg-emerald-600 flex items-center justify-center">
                            <TrendingUp className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xl font-bold text-text-primary tracking-tight">Pro<span className="text-brand">Rank</span><span className="text-text-muted font-semibold">.in</span></span>
                    </Link>

                    <div className="glass rounded-2xl p-8 border border-border-subtle">
                        {step === "input" ? (
                            <>
                                <div className="text-center mb-6">
                                    <div className="w-14 h-14 rounded-2xl bg-brand/10 border border-brand/20 flex items-center justify-center mx-auto mb-4">
                                        {mode === "email" ? (
                                            <Mail className="w-7 h-7 text-brand-light" />
                                        ) : (
                                            <Phone className="w-7 h-7 text-brand-light" />
                                        )}
                                    </div>
                                    <h2 className="text-xl font-bold text-text-primary">Welcome back</h2>
                                    <p className="text-sm text-text-secondary mt-1">
                                        Sign in with your {mode === "email" ? "email" : "phone number"}
                                    </p>
                                </div>

                                {/* Mode Tabs */}
                                <div className="flex gap-1 bg-surface-elevated rounded-xl p-1 mb-5">
                                    <button
                                        onClick={() => switchMode("email")}
                                        className={cn(
                                            "flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all",
                                            mode === "email"
                                                ? "bg-brand text-white shadow-sm"
                                                : "text-text-muted hover:text-text-primary"
                                        )}
                                    >
                                        <Mail className="w-4 h-4" />
                                        Email
                                    </button>
                                    <button
                                        onClick={() => switchMode("phone")}
                                        className={cn(
                                            "flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all",
                                            mode === "phone"
                                                ? "bg-brand text-white shadow-sm"
                                                : "text-text-muted hover:text-text-primary"
                                        )}
                                    >
                                        <Phone className="w-4 h-4" />
                                        Phone
                                    </button>
                                </div>

                                <div className="space-y-4">
                                    {mode === "email" ? (
                                        <div>
                                            <label className="text-sm font-medium text-text-secondary block mb-2">Email Address</label>
                                            <input
                                                type="email"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                onKeyDown={(e) => e.key === "Enter" && handleSendOTP()}
                                                placeholder="you@example.com"
                                                className="w-full bg-surface-elevated border border-border-default rounded-xl px-4 py-3 text-text-primary placeholder:text-text-muted focus:border-brand focus:ring-1 focus:ring-brand/30 outline-none transition-all"
                                                autoFocus
                                            />
                                        </div>
                                    ) : (
                                        <div>
                                            <label className="text-sm font-medium text-text-secondary block mb-2">Phone Number</label>
                                            <div className="flex gap-2">
                                                <div className="flex items-center gap-1 bg-surface-elevated border border-border-default rounded-xl px-3 text-text-secondary text-sm">
                                                    +{countryCode}
                                                </div>
                                                <input
                                                    type="tel"
                                                    value={phone}
                                                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                                                    onKeyDown={(e) => e.key === "Enter" && handleSendOTP()}
                                                    placeholder="Enter 10-digit number"
                                                    className="flex-1 bg-surface-elevated border border-border-default rounded-xl px-4 py-3 text-text-primary placeholder:text-text-muted focus:border-brand focus:ring-1 focus:ring-brand/30 outline-none transition-all text-lg tracking-wider"
                                                    autoFocus
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {error && (
                                        <p className="text-danger text-sm text-center">{error}</p>
                                    )}

                                    <button
                                        onClick={handleSendOTP}
                                        disabled={loading || !isInputValid}
                                        className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-deep disabled:opacity-50 text-white font-semibold py-3.5 rounded-xl transition-all"
                                    >
                                        {loading ? (
                                            <><Loader2 className="w-5 h-5 animate-spin" /> Sending...</>
                                        ) : (
                                            "Send OTP"
                                        )}
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="text-center mb-6">
                                    <div className="w-14 h-14 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center mx-auto mb-4">
                                        <Shield className="w-7 h-7 text-accent-light" />
                                    </div>
                                    <h2 className="text-xl font-bold text-text-primary">Verify OTP</h2>
                                    <p className="text-sm text-text-secondary mt-1">
                                        Code sent to {displayIdentifier}
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex justify-center gap-3" onPaste={handleOtpPaste}>
                                        {otp.map((digit, i) => (
                                            <input
                                                key={i}
                                                ref={(el) => { otpRefs.current[i] = el; }}
                                                type="text"
                                                inputMode="numeric"
                                                maxLength={1}
                                                value={digit}
                                                onChange={(e) => handleOtpChange(i, e.target.value)}
                                                onKeyDown={(e) => handleOtpKeyDown(i, e)}
                                                className={cn(
                                                    "w-14 h-14 text-center text-2xl font-bold rounded-xl border-2 transition-all outline-none",
                                                    "bg-surface-elevated text-text-primary",
                                                    digit ? "border-brand" : "border-border-default",
                                                    "focus:border-brand focus:ring-2 focus:ring-brand/20"
                                                )}
                                            />
                                        ))}
                                    </div>

                                    {error && (
                                        <p className="text-danger text-sm text-center">{error}</p>
                                    )}

                                    <button
                                        id="verify-btn"
                                        onClick={handleVerifyOTP}
                                        disabled={loading || otp.join("").length !== 4}
                                        className="w-full flex items-center justify-center gap-2 bg-accent hover:bg-emerald-600 disabled:opacity-50 text-white font-semibold py-3.5 rounded-xl transition-all"
                                    >
                                        {loading ? (
                                            <><Loader2 className="w-5 h-5 animate-spin" /> Verifying...</>
                                        ) : (
                                            <><CheckCircle2 className="w-5 h-5" /> Verify & Login</>
                                        )}
                                    </button>

                                    <div className="flex items-center justify-between text-sm">
                                        <button
                                            onClick={() => {
                                                setStep("input");
                                                setOtp(["", "", "", ""]);
                                                setError("");
                                            }}
                                            className="text-text-muted hover:text-text-primary transition-colors flex items-center gap-1"
                                        >
                                            <ArrowLeft className="w-3 h-3" />
                                            Change {mode === "email" ? "Email" : "Number"}
                                        </button>
                                        {countdown > 0 ? (
                                            <span className="text-text-muted">Resend in {countdown}s</span>
                                        ) : (
                                            <button
                                                onClick={handleResend}
                                                className="text-brand hover:text-brand-light transition-colors font-medium"
                                            >
                                                Resend OTP
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    <p className="text-text-muted text-xs text-center mt-6">
                        By signing in, you agree to our Terms of Service
                    </p>
                </div>
            </div>
        </div>
    );
}
