import http from "http";

/**
 * Stand-ins for the outside services: SMS, AI, payments, Google and WhatsApp.
 * Everything the app sends is kept, so a test can look at it.
 */
export interface Sent {
    method: string;
    path: string;
    headers: http.IncomingHttpHeaders;
    body: string;
}

const pixel = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const review = (id: string, starRating: string, comment: string, name: string) => ({
    name: `accounts/1/locations/2/reviews/${id}`,
    reviewer: { displayName: name },
    starRating,
    comment,
    createTime: "2026-12-01T10:00:00Z",
});

function answer(path: string, body: string): [number, unknown] {
    if (path.startsWith("/sms/")) return [200, { return: true }];
    if (path.startsWith("/groq/")) {
        const prompt: string = JSON.parse(body).messages[1].content;
        if (prompt.includes("BREAK-AI")) return [500, {}];
        const caption = prompt.includes("INVENT-PRICE")
            ? "Fresh stock has arrived, now at only ₹777 a kilo. Come and see us today."
            : "Fresh stock has arrived at our shop in the market. Come by and have a look today.";
        const json = prompt.includes('{"caption"')
            ? { caption, hashtags: ["#CrawfordMarket", "Dry Fruits"] }
            : prompt.includes('{"reply"')
              ? { reply: "Thank you for visiting us and for writing this." }
              : prompt.includes('{"description"')
                ? { description: "We sell good things for every home, right inside the market." }
                : { answer: "Mondays are slow in the whole market." };
        return [200, { choices: [{ message: { content: JSON.stringify(json) } }] }];
    }
    if (path.startsWith("/gemini/")) {
        return [200, { candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: pixel } }] } }] }];
    }
    if (path === "/razorpay/orders") return [200, { id: `order_${Math.random().toString(36).slice(2)}` }];
    if (path === "/places/places:searchText") {
        return [
            200,
            {
                places: [
                    { id: "place-rival-0001", displayName: { text: "Rival Store" }, formattedAddress: "Mumbai", rating: 4.6, userRatingCount: 210 },
                    { id: "place-mine-00001", displayName: { text: "My Store" }, formattedAddress: "Mumbai", rating: 4.1, userRatingCount: 12 },
                ],
            },
        ];
    }
    if (path.startsWith("/places/places/")) {
        return [200, { id: path.split("/").pop(), displayName: { text: "My Store" }, formattedAddress: "Mumbai", rating: 4.1, userRatingCount: 12 }];
    }
    if (path === "/google/token") return [200, { access_token: "google-access", refresh_token: "google-refresh", expires_in: 3600 }];
    if (path.startsWith("/google/accounts?")) return [200, { accounts: [{ name: "accounts/1" }] }];
    if (path.startsWith("/google/accounts/1/locations?")) {
        return [200, { locations: [{ name: "locations/2", title: "My Store", metadata: { newReviewUri: "https://search.google.com/local/writereview?placeid=x" } }] }];
    }
    if (path.includes("/reviews?")) {
        return [200, { reviews: [review("happy", "FIVE", "Lovely almonds", "Asha"), review("upset", "TWO", "Waited too long", "Ravi")] }];
    }
    if (path.endsWith("/reply")) return [200, {}];
    if (path.endsWith("/localPosts")) return [200, { name: "accounts/1/locations/2/localPosts/9" }];
    if (path.startsWith("/graph/")) return [200, { id: "wa-1" }];
    return [404, { error: `No stand-in for ${path}` }];
}

export function startServices(port: number) {
    const sent: Sent[] = [];
    const server = http.createServer((req, res) => {
        let body = "";
        req.on("data", (chunk) => (body += chunk));
        req.on("end", () => {
            const path = req.url || "/";
            const reply = (status: number, data: unknown) => {
                res.writeHead(status, { "Content-Type": "application/json" });
                res.end(JSON.stringify(data));
            };
            if (path === "/sent") return reply(200, sent);
            sent.push({ method: req.method || "", path, headers: req.headers, body });
            const [status, data] = answer(path, body);
            reply(status, data);
        });
    });
    return new Promise<http.Server>((resolve) => server.listen(port, () => resolve(server)));
}
