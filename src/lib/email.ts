import nodemailer, { type Transporter } from "nodemailer";
import { appUrl, configured } from "./env";

const sender = () => process.env.SMTP_USER || "founder@prorank.in";

let transporter: Transporter | undefined;
function transport() {
    const port = Number(process.env.SMTP_PORT || 465);
    transporter ??= nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.zoho.in",
        port,
        secure: port === 465,
        auth: { user: sender(), pass: process.env.SMTP_PASS },
    });
    return transporter;
}

export const escapeHtml = (text: string) =>
    text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const button = (path: string, label: string) =>
    `<p><a href="${appUrl()}${path}" style="background:#047857;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">${label}</a></p>`;

const page = (title: string, body: string) => `
<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;color:#1b2420;border:1px solid #dfe5e1;border-radius:8px;overflow:hidden">
  <div style="background:#047857;color:#fff;padding:16px 24px;font-size:18px;font-weight:bold">ProRank</div>
  <div style="padding:24px;font-size:15px;line-height:1.6"><h1 style="font-size:20px;margin:0 0 12px">${title}</h1>${body}</div>
</div>`;

export async function sendEmail(message: { to: string; subject: string; html: string; replyTo?: string }): Promise<boolean> {
    if (!configured.email()) return false;
    try {
        await transport().sendMail({ from: `"ProRank" <${sender()}>`, ...message });
        return true;
    } catch (error) {
        console.error("[email] failed:", error);
        return false;
    }
}

export const sendOtpEmail = (to: string, otp: string) =>
    sendEmail({
        to,
        subject: `${otp} is your ProRank code`,
        html: page(
            "Your login code",
            `<p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:8px 0">${otp}</p>
             <p>It works for 10 minutes. If you did not ask for it, you can ignore this email.</p>`,
        ),
    });

export const sendPartnerApplication = (a: { name: string; phone: string; city: string; email?: string; about?: string }) =>
    sendEmail({
        to: process.env.PARTNER_INBOX || sender(),
        subject: `Partner application: ${a.name.replace(/[\r\n]/g, " ")}`,
        replyTo: a.email,
        html: page(
            "New partner application",
            [["Name", a.name], ["Phone", a.phone], ["City", a.city], ["Email", a.email || "-"], ["About", a.about || "-"]]
                .map(([k, v]) => `<p style="margin:4px 0"><b>${k}:</b> ${escapeHtml(v)}</p>`)
                .join("") + `<p><a href="${appUrl()}/dashboard/admin">Open the admin page</a></p>`,
        ),
    });

export const sendHandoffEmail = (to: string, shop: string, m: { customer: string; text: string; reason: string; isLead: boolean }) =>
    sendEmail({
        to,
        subject: `${m.isLead ? "Someone wants to buy" : "A customer is waiting"}: ${shop.replace(/[\r\n]/g, " ")}`,
        html: page(
            m.isLead ? "Someone wants to buy" : "A customer needs you",
            `<p><b>${escapeHtml(m.customer)}</b> wrote on WhatsApp:</p>
             <p style="border-left:3px solid #10b981;padding-left:12px">${escapeHtml(m.text.slice(0, 600))}</p>
             <p>${escapeHtml(m.reason)}</p>${button("/dashboard/whatsapp", "Reply now")}`,
        ),
    });

export interface WeeklyReport {
    searches: { term: string; top3: number; places: number; average: number; change: string | null }[];
    rating: number | null;
    reviews: number | null;
    unanswered: number;
    waiting: number;
    drafts: number;
    next: string[];
}

export const sendWeeklyReport = (to: string, shop: string, r: WeeklyReport) =>
    sendEmail({
        to,
        subject: `${shop.replace(/[\r\n]/g, " ")}: your week on Google`,
        html: page(
            `This week at ${escapeHtml(shop)}`,
            [
                ...r.searches.map(
                    (s) => `<p><b>${escapeHtml(s.term)}</b><br>In the top 3 at ${s.top3} of ${s.places} places, average position ${s.average}.${s.change ? ` ${s.change}.` : ""}</p>`,
                ),
                r.reviews === null ? "" : `<p>Google rating <b>${r.rating ?? "none yet"}</b> from <b>${r.reviews}</b> reviews.</p>`,
                `<p>${[
                    r.unanswered && `${r.unanswered} reviews without a reply`,
                    r.waiting && `${r.waiting} WhatsApp chats waiting for you`,
                    r.drafts && `${r.drafts} drafts to check`,
                ]
                    .filter(Boolean)
                    .join("<br>")}</p>`,
                r.next.length ? `<p><b>Next:</b><br>${r.next.map(escapeHtml).join("<br>")}</p>` : "",
                button("/dashboard", "Open ProRank"),
            ].join(""),
        ),
    });
