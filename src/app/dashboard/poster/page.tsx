import type { Metadata } from "next";
import QRCode from "qrcode";
import { requireShop } from "@/lib/dashboard";
import { appUrl } from "@/lib/env";
import { reviewLink } from "@/lib/shops";
import { SIGN_COLORS, type SignColor } from "@/lib/categories";
import { LinkButton, Note, PageTitle } from "@/components/ui";
import { PrintButton } from "./print";

export const metadata: Metadata = { title: "QR poster" };

export default async function PosterPage() {
    const { shop } = await requireShop();
    const link = `${appUrl()}/r/${shop.code}`;
    const qr = await QRCode.toString(link, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
    const color = SIGN_COLORS[shop.signColor as SignColor] || SIGN_COLORS.green;
    return (
        <>
            <div className="no-print">
                <PageTitle title="QR poster for your counter" action={<PrintButton />}>
                    Print it on A5 paper and keep it where customers pay. Ask every customer, not only the happy ones. Google does not allow choosing
                    who you ask.
                </PageTitle>
                {!reviewLink(shop) && (
                    <Note tone="warn" className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <span>Link your Google listing first. Until then the code only opens a private message form.</span>
                        <LinkButton href="/dashboard/google" look="plain">
                            Link Google
                        </LinkButton>
                    </Note>
                )}
                {shop.status !== "LIVE" && (
                    <Note tone="warn" className="mb-5">
                        The code starts working when your shop is live in the market.
                    </Note>
                )}
            </div>
            <div className="poster mx-auto flex aspect-[148/210] w-full max-w-md flex-col items-center justify-between border border-line bg-white p-[7%] text-center">
                <div className="signboard w-full px-5 py-5" style={{ "--sign": color } as React.CSSProperties}>
                    <p className="font-sign text-3xl leading-tight">{shop.name}</p>
                    {shop.localName && <p className="font-sign text-xl leading-tight">{shop.localName}</p>}
                </div>
                <div>
                    <p className="text-2xl font-bold leading-tight">Tell us how we did</p>
                    <p lang="hi" className="text-xl leading-snug">
                        अपना अनुभव बताइए
                    </p>
                </div>
                <div className="w-[52%]" role="img" aria-label={`QR code for ${link}`} dangerouslySetInnerHTML={{ __html: qr }} />
                <div>
                    <p>Scan with your phone camera to review us on Google or send the shop a private note.</p>
                    <p lang="hi">फ़ोन के कैमरे से स्कैन करें</p>
                </div>
                <p className="text-sm text-quiet">{link.replace(/^https?:\/\//, "")}</p>
            </div>
        </>
    );
}
