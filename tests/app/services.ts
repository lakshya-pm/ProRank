import http from "http";

/**
 * Stand-ins for the outside services: SMS, AI, payments, Google Maps lookups, Google and WhatsApp.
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

const listing = (rank: number, place_id: string, title: string, rating: number, votes: number) => ({
    type: "maps_search",
    rank_group: rank,
    place_id,
    title,
    address: `${title}, Andheri West, Mumbai`,
    latitude: 19.1364,
    longitude: 72.8296,
    category: "Dentist",
    additional_categories: null,
    rating: { value: rating, votes_count: votes },
    phone: "+91 98000 00001",
    url: null,
    total_photos: 4,
    work_hours: { timetable: {} },
    is_claimed: true,
});

/** Google Maps as seen from one place: "My Store" is first at its door and lower further away. */
function maps(body: string) {
    const [{ keyword, location_coordinate: at }] = JSON.parse(body);
    if (keyword.includes("nothing here")) return { status_code: 40102, status_message: "No Search Results.", result: null };
    if (keyword.includes("broken")) return { status_code: 50000, status_message: "Internal Error.", result: null };
    const [lat, lng] = at ? at.split(",").map(Number) : [19.1364, 72.8296];
    const steps = Math.round((Math.abs(lat - 19.1364) * 111_320 + Math.abs(lng - 72.8296) * 105_170) / 500);
    type Row = [id: string, name: string, rating: number, votes: number];
    const rivals = Array.from({ length: 8 }, (_, i): Row => [`place-rival-${i}`, `Rival ${i + 1}`, 4.5, 200 - i * 10]);
    const order: Row[] = [...rivals.slice(0, steps), ["place-mine-00001", "My Store", 4.1, 12], ...rivals.slice(steps)];
    // An advert, which does not count as a position.
    const items = [{ type: "maps_paid_item", rank_group: 1, title: "Advert" }, ...order.map((o, i) => listing(i + 1, ...o))];
    return { status_code: 20000, result: [{ items }] };
}

function assistantReply(prompt: string) {
    const text = prompt.match(/<customer_text>([^]*?)<\/customer_text>/)?.[1] || "";
    if (text.includes("discount")) return { reply: "I will ask the shop about that. They will reply here.", needs_owner: true, reason: "Asked for a discount" };
    if (text.includes("INVENT-PRICE")) return { reply: "That is ₹123 today.", needs_owner: false };
    if (text.includes("book")) return { reply: "The shop will confirm your time here.", needs_owner: true, reason: "Wants to book", wants_to_buy: true };
    if (text.includes("photo")) return { reply: "Here is a photo.", photos: ["Figs"] };
    return { reply: "Figs are ₹1,400 per kg." };
}

function answer(path: string, body: string): [number, unknown] {
    if (path.startsWith("/sms/")) return [200, { return: true }];
    if (path.startsWith("/groq/")) {
        const prompt: string = JSON.parse(body).messages[1].content;
        if (prompt.includes("BREAK-AI")) return [500, {}];
        const caption = prompt.includes("INVENT-PRICE")
            ? "Fresh stock has arrived, now at only ₹777 a kilo. Come and see us today."
            : "Fresh stock has arrived at our shop. Come by and have a look today.";
        const json = prompt.includes(`"needs_owner"`)
            ? assistantReply(prompt)
            : prompt.includes('{"terms"')
              ? { terms: ["Dentist Near Me", "root canal andheri"] }
              : prompt.includes('{"caption"')
            ? { caption, hashtags: ["#Andheri", "Dry Fruits"] }
            : prompt.includes('{"reply"')
              ? { reply: "Thank you for visiting us and for writing this." }
              : prompt.includes('{"description"')
                ? { description: "We sell good things for every home, right here in the area, from morning to evening." }
                : { answer: "Mondays are slow everywhere." };
        return [200, { choices: [{ message: { content: JSON.stringify(json) } }] }];
    }
    if (path.startsWith("/gemini/")) {
        return [200, { candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: pixel } }] } }] }];
    }
    if (path === "/razorpay/orders") return [200, { id: `order_${Math.random().toString(36).slice(2)}` }];
    if (path === "/ranks/serp/google/maps/live/advanced") return [200, { status_code: 20000, tasks: [maps(body)] }];
    if (path === "/google/token") return [200, { access_token: "google-access", refresh_token: "google-refresh", expires_in: 3600 }];
    if (path.startsWith("/google/accounts?")) return [200, { accounts: [{ name: "accounts/1" }] }];
    if (path.startsWith("/google/accounts/1/locations?")) {
        return [200, { locations: [{ name: "locations/2", title: "My Store", metadata: { newReviewUri: "https://search.google.com/local/writereview?placeid=x" } }] }];
    }
    if (path.startsWith("/google/locations/2?readMask")) {
        const regularHours = { periods: [{ openDay: "MONDAY", openTime: { hours: 10 }, closeDay: "MONDAY", closeTime: { hours: 20, minutes: 30 } }] };
        return [200, { title: "My Store", profile: { description: "An old description" }, phoneNumbers: { primaryPhone: "098000 00001" }, regularHours }];
    }
    if (path.startsWith("/google/locations/2?updateMask")) return [200, {}];
    if (path.includes("/media?")) return [200, { totalMediaItemCount: 4 }];
    if (path.includes(":fetchMultiDailyMetricsTimeSeries")) {
        const at = new Date(Date.now() - 10 * 86_400_000);
        const date = { year: at.getUTCFullYear(), month: at.getUTCMonth() + 1, day: at.getUTCDate() };
        const series = (dailyMetric: string, value?: string) => ({ dailyMetric, timeSeries: { datedValues: [{ date, ...(value ? { value } : {}) }] } });
        return [200, { multiDailyMetricTimeSeries: [{ dailyMetricTimeSeries: [series("CALL_CLICKS", "37"), series("BUSINESS_IMPRESSIONS_MOBILE_MAPS", "512"), series("WEBSITE_CLICKS")] }] }];
    }
    if (path.includes("/searchkeywords/")) {
        return [200, { searchKeywordsCounts: [{ searchKeyword: "rare search", insightsValue: { threshold: "15" } }, { searchKeyword: "dentist andheri", insightsValue: { value: "340" } }] }];
    }
    if (path.includes("/reviews?")) {
        return [200, { reviews: [review("happy", "FIVE", "Lovely almonds", "Asha"), review("upset", "TWO", "Waited too long", "Ravi")] }];
    }
    if (path.endsWith("/reply")) return [200, {}];
    if (path.endsWith("/localPosts")) return [200, { name: "accounts/1/locations/2/localPosts/9" }];
    if (path.includes("fields=display_phone_number")) return path.includes("/404") ? [400, {}] : [200, { display_phone_number: "+91 98000 00009", verified_name: "My Store" }];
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
