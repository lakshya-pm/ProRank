/** Calls our own API and always resolves, so forms only have to look at `success`. */
export type ApiResult<T = Record<string, never>> = ({ success: true } & T) | { success: false; error: string };

export async function api<T = Record<string, never>>(
    path: string,
    { method = "POST", body }: { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown } = {},
): Promise<ApiResult<T>> {
    try {
        const isForm = body instanceof FormData;
        const res = await fetch(path, {
            method,
            ...(body === undefined ? {} : { body: isForm ? body : JSON.stringify(body) }),
            ...(isForm || body === undefined ? {} : { headers: { "Content-Type": "application/json" } }),
        });
        const data = await res.json();
        if (res.status === 401 && location.pathname.startsWith("/dashboard")) location.href = "/login";
        return data;
    } catch {
        return { success: false, error: "No connection. Please check your internet and try again." };
    }
}
