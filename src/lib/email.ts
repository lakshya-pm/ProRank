/**
 * Email utility — uses Zoho SMTP to send emails from founder@prorank.in
 */

import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
    host: "smtp.zoho.in",
    port: 465,
    secure: true,
    auth: {
        user: process.env.SMTP_USER || "founder@prorank.in",
        pass: process.env.SMTP_PASS || "",
    },
});

interface EmailOptions {
    to: string;
    subject: string;
    html: string;
    replyTo?: string;
}

export async function sendEmail({ to, subject, html, replyTo }: EmailOptions) {
    try {
        if (!process.env.SMTP_PASS) {
            console.warn("[Email] SMTP_PASS not set — skipping email send");
            return { success: false, error: "SMTP not configured" };
        }

        const info = await transporter.sendMail({
            from: `"ProRank" <${process.env.SMTP_USER || "founder@prorank.in"}>`,
            to,
            subject,
            html,
            ...(replyTo ? { replyTo } : {}),
        });

        console.log(`[Email] Sent: ${subject} → ${to} (${info.messageId})`);
        return { success: true, messageId: info.messageId };
    } catch (error: any) {
        console.error("[Email] Send failed:", error?.message || error);
        return { success: false, error: error?.message };
    }
}

/**
 * Send OTP verification email
 */
export async function sendOtpEmail(email: string, otp: string) {
    const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 0;">
      <div style="background: linear-gradient(135deg, #059669, #10b981); padding: 28px; border-radius: 12px 12px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 24px; font-weight: 700;">Pro<span style="opacity: 0.9;">Rank</span></h1>
        <p style="color: rgba(255,255,255,0.85); margin: 4px 0 0; font-size: 14px;">Your verification code</p>
      </div>
      <div style="background: white; padding: 32px; border-radius: 0 0 12px 12px; border: 1px solid #e2e8f0; border-top: none; text-align: center;">
        <p style="color: #475569; font-size: 15px; margin: 0 0 20px;">Enter this code to sign in to ProRank:</p>
        <div style="background: #f8fafc; border: 2px dashed #059669; border-radius: 12px; padding: 20px; margin: 0 auto; display: inline-block;">
          <span style="font-size: 36px; font-weight: 800; letter-spacing: 12px; color: #059669; font-family: 'Courier New', monospace;">${otp}</span>
        </div>
        <p style="color: #94a3b8; font-size: 13px; margin: 20px 0 0;">This code expires in 10 minutes.<br>If you didn't request this, ignore this email.</p>
      </div>
    </div>`;

    return sendEmail({
        to: email,
        subject: `${otp} — Your ProRank verification code`,
        html,
    });
}

/**
 * Send franchise application notification to founder
 */
export async function notifyFranchiseApplication(data: {
    name: string;
    phone: string;
    email?: string;
    city: string;
    experience?: string;
    investment?: string;
}) {
    const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #f8fafc; border-radius: 12px;">
      <div style="background: linear-gradient(135deg, #059669, #10b981); padding: 20px 24px; border-radius: 8px 8px 0 0;">
        <h2 style="color: white; margin: 0; font-size: 20px;">🚀 New Franchise Application!</h2>
      </div>
      <div style="background: white; padding: 24px; border-radius: 0 0 8px 8px; border: 1px solid #e2e8f0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 8px 0; color: #64748b; width: 140px;">Name</td><td style="padding: 8px 0; font-weight: 600;">${data.name}</td></tr>
          <tr><td style="padding: 8px 0; color: #64748b;">Phone</td><td style="padding: 8px 0; font-weight: 600;">${data.phone}</td></tr>
          ${data.email ? `<tr><td style="padding: 8px 0; color: #64748b;">Email</td><td style="padding: 8px 0;">${data.email}</td></tr>` : ""}
          <tr><td style="padding: 8px 0; color: #64748b;">City</td><td style="padding: 8px 0; font-weight: 600;">${data.city}</td></tr>
          ${data.experience ? `<tr><td style="padding: 8px 0; color: #64748b;">Experience</td><td style="padding: 8px 0;">${data.experience}</td></tr>` : ""}
          ${data.investment ? `<tr><td style="padding: 8px 0; color: #64748b;">Investment Plan</td><td style="padding: 8px 0; font-weight: 600;">${data.investment === "1L_EARLY" ? "₹1 Lakh (Early Bird)" : "₹5 Lakh (Standard)"}</td></tr>` : ""}
        </table>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;">
        <p style="color: #94a3b8; font-size: 13px; margin: 0;">Review this application in your <a href="https://prorank.in/dashboard/admin" style="color: #059669;">Admin Dashboard</a></p>
      </div>
    </div>`;

    return sendEmail({
        to: "founder@prorank.in",
        subject: `🚀 New Franchise Application — ${data.name} (${data.city})`,
        html,
        replyTo: data.email,
    });
}
