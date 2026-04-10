import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendTextMessage, markAsRead } from "@/lib/whatsapp";
import { classifyIntent, processIntent } from "@/lib/whatsapp-agent";

const VERIFY_TOKEN = "prorank_webhook_verify_2026";

// ═══════ WEBHOOK VERIFICATION (Meta sends a GET to verify) ═══════
export async function GET(req: NextRequest) {
    const searchParams = req.nextUrl.searchParams;
    const mode = searchParams.get("hub.mode");
    const token = searchParams.get("hub.verify_token");
    const challenge = searchParams.get("hub.challenge");

    if (mode === "subscribe" && token === VERIFY_TOKEN) {
        console.log("[WhatsApp Webhook] Verified successfully");
        return new NextResponse(challenge, { status: 200 });
    }

    return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

// ═══════ MESSAGE HANDLER (Meta sends a POST with incoming messages) ═══════
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();

        // Meta sends different event types — we only care about messages
        const entry = body.entry?.[0];
        const changes = entry?.changes?.[0];
        const value = changes?.value;

        // Status updates (delivered, read) — acknowledge but skip
        if (value?.statuses) {
            return NextResponse.json({ status: "ok" });
        }

        const message = value?.messages?.[0];
        if (!message) {
            return NextResponse.json({ status: "ok" });
        }

        const from = message.from; // Sender's WhatsApp number (e.g., "919876543210")
        const messageId = message.id;
        const messageType = message.type;

        // Mark as read immediately
        await markAsRead(messageId);

        // We only handle text messages for now
        if (messageType !== "text" && messageType !== "interactive") {
            await sendTextMessage(from, "I can only understand text messages right now. Type *help* to see what I can do! 💬");
            return NextResponse.json({ status: "ok" });
        }

        // Extract the actual text
        let userMessage = "";
        if (messageType === "text") {
            userMessage = message.text?.body || "";
        } else if (messageType === "interactive") {
            // Button reply or list selection
            userMessage = message.interactive?.button_reply?.title
                || message.interactive?.list_reply?.title
                || "";
        }

        if (!userMessage.trim()) {
            return NextResponse.json({ status: "ok" });
        }

        console.log(`[WhatsApp] From ${from}: "${userMessage}"`);

        // Look up linked ProRank account
        const waLink = await prisma.whatsAppLink.findUnique({
            where: { waPhone: from },
        });

        if (!waLink) {
            // Not linked — prompt to link account
            await sendTextMessage(
                from,
                `👋 *Welcome to ProRank AI!*\n\nYour WhatsApp number isn't linked to a ProRank account yet.\n\n` +
                `To get started:\n` +
                `1️⃣ Log in to your ProRank dashboard\n` +
                `2️⃣ Go to Settings → WhatsApp\n` +
                `3️⃣ Link this number: *${from}*\n\n` +
                `Or reply with your ProRank phone number to auto-link.`
            );

            // Try auto-linking: check if this WhatsApp number matches a registered phone
            const cleanPhone = from.replace(/^91/, ""); // Remove country code
            const existingUser = await prisma.user.findUnique({
                where: { phone: cleanPhone },
            });

            if (existingUser) {
                // Auto-link!
                await prisma.whatsAppLink.create({
                    data: {
                        userId: existingUser.id,
                        waPhone: from,
                        verified: true,
                    },
                });

                await sendTextMessage(
                    from,
                    `✅ *Auto-linked!* Found your ProRank account (${existingUser.businessName || cleanPhone}).\n\nYou're all set! Type *help* to see what I can do.`
                );
            }

            return NextResponse.json({ status: "ok" });
        }

        // User is linked — classify intent and process
        const classified = await classifyIntent(userMessage);
        console.log(`[WhatsApp] Intent: ${classified.intent} (${(classified.confidence * 100).toFixed(0)}%)`);

        const response = await processIntent(waLink.userId, classified.intent, classified.params);

        // Send response (split if too long — WhatsApp limit is 4096 chars)
        if (response.length > 4000) {
            // Simple chunking by splitting at newlines near the limit
            let remaining = response;
            while (remaining.length > 0) {
                const chunk = remaining.slice(0, 4000);
                remaining = remaining.slice(4000);
                await sendTextMessage(from, chunk);
            }
        } else {
            await sendTextMessage(from, response);
        }

        return NextResponse.json({ status: "ok" });
    } catch (error: any) {
        console.error("[WhatsApp Webhook] Error:", error?.message || error);
        // Always return 200 to Meta — otherwise they'll retry and create duplicates
        return NextResponse.json({ status: "error handled" });
    }
}
