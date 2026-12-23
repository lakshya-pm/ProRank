import crypto from "crypto";
import { jwtSecret } from "./env";

const PREFIX = "enc:v1:";

function key(): Buffer {
    const source = process.env.TOKEN_ENCRYPTION_KEY || jwtSecret();
    return Buffer.from(crypto.hkdfSync("sha256", source, "prorank", "platform-tokens", 32));
}

/** Encrypts an access token before it is stored. */
export function encryptSecret(plain: string): string {
    if (!plain) return plain;
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
    const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
    return PREFIX + Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}

/** Reads a stored token. Tokens saved before encryption was added are returned as they are. */
export function decryptSecret(stored: string | null | undefined): string {
    if (!stored) return "";
    if (!stored.startsWith(PREFIX)) return stored;
    try {
        const raw = Buffer.from(stored.slice(PREFIX.length), "base64");
        const decipher = crypto.createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
        decipher.setAuthTag(raw.subarray(12, 28));
        return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
    } catch {
        // The key changed. The owner has to connect the account again.
        return "";
    }
}

export function hmac(secret: string, value: string): string {
    return crypto.createHmac("sha256", secret).update(value).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
    const x = Buffer.from(a);
    const y = Buffer.from(b);
    return x.length === y.length && crypto.timingSafeEqual(x, y);
}
