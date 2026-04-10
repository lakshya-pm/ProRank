"use client";

import { useState, useEffect } from "react";
import Script from "next/script";
import {
    Wallet,
    Coins,
    Plus,
    ArrowUpRight,
    ArrowDownLeft,
    Clock,
    CreditCard,
    Sparkles,
    X,
    Loader2,
    ShoppingCart,
    CheckCircle2,
} from "lucide-react";
import { cn, formatCoins } from "@/lib/utils";

declare global {
    interface Window {
        Razorpay: any;
    }
}

const coinPacks = [
    { id: "starter", coins: 500, price: 199, perCoin: "₹0.40", popular: false },
    { id: "value", coins: 1500, price: 499, perCoin: "₹0.33", popular: true },
    { id: "pro", coins: 5000, price: 1499, perCoin: "₹0.30", popular: false },
    { id: "mega", coins: 15000, price: 3999, perCoin: "₹0.27", popular: false },
];

interface Transaction {
    id: string;
    type: string;
    description: string;
    coins: number;
    date: string;
}

export default function WalletPage() {
    const [balance, setBalance] = useState(0);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [showBuyModal, setShowBuyModal] = useState(false);
    const [selectedPack, setSelectedPack] = useState<string | null>(null);
    const [buying, setBuying] = useState(false);
    const [buySuccess, setBuySuccess] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchWallet();
    }, []);

    const fetchWallet = async () => {
        try {
            const res = await fetch("/api/wallet");
            const data = await res.json();
            if (data.success) {
                setBalance(data.balance);
                setTransactions(data.transactions || []);
            }
        } catch { /* */ } finally { setLoading(false); }
    };

    const handleBuyCoins = async () => {
        if (!selectedPack) return;
        setBuying(true);

        try {
            // Step 1: Create Razorpay order on our backend
            const orderRes = await fetch("/api/wallet/buy-coins", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ pack: selectedPack }),
            });
            const orderData = await orderRes.json();

            if (!orderData.success) {
                alert(orderData.error || "Failed to create order");
                setBuying(false);
                return;
            }

            // Step 2: Open Razorpay Checkout
            const options = {
                key: orderData.keyId,
                amount: orderData.amount * 100,
                currency: "INR",
                name: "ProRank",
                description: `${orderData.coins} Coins`,
                order_id: orderData.orderId,
                handler: async function (response: any) {
                    // Step 3: Verify payment on our backend
                    try {
                        const verifyRes = await fetch("/api/wallet/verify", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                                orderId: response.razorpay_order_id,
                                paymentId: response.razorpay_payment_id,
                                signature: response.razorpay_signature,
                                coins: orderData.coins,
                            }),
                        });
                        const verifyData = await verifyRes.json();
                        if (verifyData.success) {
                            setBalance(verifyData.newBalance);
                            setBuySuccess(true);
                            fetchWallet(); // Refresh transactions
                            setTimeout(() => {
                                setBuySuccess(false);
                                setShowBuyModal(false);
                            }, 2000);
                        } else {
                            alert("Payment verification failed. Contact support.");
                        }
                    } catch {
                        alert("Network error during verification. Contact support.");
                    }
                    setBuying(false);
                },
                modal: {
                    ondismiss: () => setBuying(false),
                },
                prefill: {},
                theme: { color: "#2563eb" },
            };

            const rzp = new window.Razorpay(options);
            rzp.open();
        } catch {
            alert("Failed to initiate payment");
            setBuying(false);
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Load Razorpay Checkout.js */}
            <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-text-primary">Wallet</h2>
                    <p className="text-text-secondary text-sm">Manage your coins and transactions</p>
                </div>
                <button
                    onClick={() => setShowBuyModal(true)}
                    className="flex items-center gap-2 bg-accent hover:bg-emerald-600 text-white font-semibold px-5 py-2.5 rounded-xl transition-all"
                >
                    <Plus className="w-4 h-4" />
                    Buy Coins
                </button>
            </div>

            {/* ═══════ BALANCE CARD ═══════ */}
            <div className="glow-card glass rounded-2xl p-8">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                    <div>
                        <p className="text-text-muted text-sm mb-1">Current Balance</p>
                        <div className="flex items-center gap-3">
                            <Coins className="w-10 h-10 text-accent" />
                            <span className="text-5xl font-bold text-text-primary font-mono">{formatCoins(balance)}</span>
                            <span className="text-text-muted text-lg">coins</span>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-center">
                        <div className="glass rounded-xl px-6 py-3">
                            <div className="text-lg font-bold text-accent-light font-mono">80</div>
                            <div className="text-[10px] text-text-muted">Generate Post</div>
                        </div>
                        <div className="glass rounded-xl px-6 py-3">
                            <div className="text-lg font-bold text-brand-light font-mono">20</div>
                            <div className="text-[10px] text-text-muted">Publish Post</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ═══════ TRANSACTION HISTORY ═══════ */}
            <div className="glass rounded-xl p-6">
                <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-text-muted" />
                    Transaction History
                </h3>
                {loading ? (
                    <div className="flex justify-center py-8">
                        <Loader2 className="w-6 h-6 text-brand animate-spin" />
                    </div>
                ) : transactions.length === 0 ? (
                    <p className="text-text-muted text-sm text-center py-8">No transactions yet. Buy some coins to get started!</p>
                ) : (
                    <div className="space-y-2">
                        {transactions.map((tx) => (
                            <div key={tx.id} className="flex items-center justify-between bg-surface-dark/50 rounded-lg px-4 py-3">
                                <div className="flex items-center gap-3">
                                    <div className={cn(
                                        "w-8 h-8 rounded-lg flex items-center justify-center",
                                        tx.coins > 0 ? "bg-accent/15 text-accent-light" : "bg-brand/15 text-brand-light"
                                    )}>
                                        {tx.coins > 0 ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-text-primary">{tx.description}</p>
                                        <p className="text-xs text-text-muted">{new Date(tx.date).toLocaleDateString()}</p>
                                    </div>
                                </div>
                                <span className={cn("font-semibold font-mono text-sm", tx.coins > 0 ? "text-accent-light" : "text-text-secondary")}>
                                    {tx.coins > 0 ? "+" : ""}{tx.coins}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* ═══════ BUY COINS MODAL ═══════ */}
            {showBuyModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => !buying && setShowBuyModal(false)} />
                    <div className="relative glass-elevated rounded-2xl w-full max-w-lg p-6 space-y-6">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-text-primary flex items-center gap-2">
                                <ShoppingCart className="w-5 h-5" /> Buy Coins
                            </h3>
                            <button onClick={() => !buying && setShowBuyModal(false)} className="p-2 rounded-lg hover:bg-surface-hover text-text-muted">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {buySuccess ? (
                            <div className="text-center py-8">
                                <CheckCircle2 className="w-16 h-16 text-accent mx-auto mb-4" />
                                <h4 className="text-xl font-bold text-text-primary">Payment Successful!</h4>
                                <p className="text-text-secondary mt-1">Coins added to your wallet</p>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-2 gap-3">
                                    {coinPacks.map((pack) => (
                                        <button
                                            key={pack.id}
                                            onClick={() => setSelectedPack(pack.id)}
                                            className={cn(
                                                "relative p-4 rounded-xl border-2 transition-all text-left",
                                                selectedPack === pack.id
                                                    ? "border-brand bg-brand/10"
                                                    : "border-border-default bg-surface-card hover:border-border-default/80"
                                            )}
                                        >
                                            {pack.popular && (
                                                <span className="absolute -top-2.5 right-3 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent text-gray-900">Popular</span>
                                            )}
                                            <div className="flex items-center gap-2 mb-2">
                                                <Coins className="w-5 h-5 text-accent" />
                                                <span className="text-lg font-bold text-text-primary font-mono">{formatCoins(pack.coins)}</span>
                                            </div>
                                            <div className="text-xl font-bold text-text-primary">₹{pack.price}</div>
                                            <div className="text-xs text-text-muted">{pack.perCoin} per coin</div>
                                        </button>
                                    ))}
                                </div>

                                <button
                                    onClick={handleBuyCoins}
                                    disabled={!selectedPack || buying}
                                    className="w-full flex items-center justify-center gap-2 bg-accent hover:bg-emerald-600 disabled:opacity-50 text-white font-semibold py-3.5 rounded-xl transition-all"
                                >
                                    {buying ? (
                                        <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</>
                                    ) : (
                                        <><CreditCard className="w-4 h-4" /> Pay with Razorpay</>
                                    )}
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
