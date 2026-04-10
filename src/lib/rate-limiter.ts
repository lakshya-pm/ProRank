/**
 * GBP Rate Limiter (Bug 3 Fix)
 * 
 * Google Business Profile API enforces a hard 10 edits/minute/location limit.
 * This module implements:
 * - Token bucket rate limiting: 8 requests/minute per locationId (safe margin)
 * - Serialized execution queue per location
 * - Exponential backoff on 429/quota errors
 * 
 * Usage:
 *   import { gbpRateLimiter } from "./rate-limiter";
 *   const result = await gbpRateLimiter.execute(locationId, async () => {
 *     return await someGbpApiCall();
 *   });
 */

interface TokenBucket {
    tokens: number;
    lastRefill: number;
}

interface QueueItem {
    fn: () => Promise<any>;
    resolve: (value: any) => void;
    reject: (error: any) => void;
}

class GBPRateLimiter {
    private buckets: Map<string, TokenBucket> = new Map();
    private queues: Map<string, QueueItem[]> = new Map();
    private processing: Set<string> = new Set();

    // Config: 8 requests per 60 seconds per location (GBP limit is 10, we use 8 for safety)
    private readonly maxTokens = 8;
    private readonly refillIntervalMs = 60_000; // 1 minute
    private readonly maxBackoffMs = 60_000;     // 60 seconds max backoff
    private readonly initialBackoffMs = 5_000;  // 5 seconds initial backoff

    /**
     * Execute a function with rate limiting for a specific location.
     * Calls are serialized per locationId and throttled to 8/minute.
     */
    async execute<T>(locationId: string, fn: () => Promise<T>): Promise<T> {
        return new Promise<T>((resolve, reject) => {
            // Get or create queue for this location
            if (!this.queues.has(locationId)) {
                this.queues.set(locationId, []);
            }

            this.queues.get(locationId)!.push({
                fn,
                resolve,
                reject,
            });

            // Start processing if not already running
            this.processQueue(locationId);
        });
    }

    private async processQueue(locationId: string): Promise<void> {
        // Prevent concurrent processing of the same queue
        if (this.processing.has(locationId)) return;
        this.processing.add(locationId);

        const queue = this.queues.get(locationId);
        if (!queue) {
            this.processing.delete(locationId);
            return;
        }

        while (queue.length > 0) {
            const item = queue[0];

            // Wait for a token to become available
            await this.waitForToken(locationId);

            try {
                const result = await item.fn();

                // Check if the result indicates a quota error (for GBP API responses)
                if (this.isQuotaError(result)) {
                    console.warn(`[RateLimiter] Quota error detected for location ${locationId}. Applying backoff.`);
                    await this.applyBackoff(locationId);
                    // Don't remove from queue — retry
                    continue;
                }

                item.resolve(result);
                queue.shift(); // Remove completed item
            } catch (error: any) {
                const status = error?.status || error?.statusCode;
                if (status === 429) {
                    console.warn(`[RateLimiter] HTTP 429 for location ${locationId}. Applying backoff.`);
                    await this.applyBackoff(locationId);
                    // Don't remove from queue — retry
                    continue;
                }

                item.reject(error);
                queue.shift(); // Remove failed item
            }
        }

        this.processing.delete(locationId);
    }

    private async waitForToken(locationId: string): Promise<void> {
        // Get or create bucket
        if (!this.buckets.has(locationId)) {
            this.buckets.set(locationId, {
                tokens: this.maxTokens,
                lastRefill: Date.now(),
            });
        }

        const bucket = this.buckets.get(locationId)!;

        // Refill tokens based on elapsed time
        const now = Date.now();
        const elapsed = now - bucket.lastRefill;
        if (elapsed >= this.refillIntervalMs) {
            const refills = Math.floor(elapsed / this.refillIntervalMs);
            bucket.tokens = Math.min(this.maxTokens, bucket.tokens + refills * this.maxTokens);
            bucket.lastRefill = now;
        }

        // If no tokens available, wait until next refill
        if (bucket.tokens <= 0) {
            const waitMs = this.refillIntervalMs - (Date.now() - bucket.lastRefill);
            console.log(`[RateLimiter] No tokens for ${locationId}. Waiting ${Math.ceil(waitMs / 1000)}s...`);
            await new Promise(r => setTimeout(r, Math.max(waitMs, 1000)));
            // Refill after waiting
            bucket.tokens = this.maxTokens;
            bucket.lastRefill = Date.now();
        }

        // Consume a token
        bucket.tokens--;
    }

    private async applyBackoff(locationId: string): Promise<void> {
        // Drain the bucket to prevent immediate retries
        const bucket = this.buckets.get(locationId);
        if (bucket) {
            bucket.tokens = 0;
        }

        // Exponential backoff: 5s → 10s → 20s → 40s → 60s
        const backoffMs = Math.min(
            this.initialBackoffMs * Math.pow(2, Math.random() * 3), // Add jitter
            this.maxBackoffMs
        );

        console.log(`[RateLimiter] Backing off for ${Math.ceil(backoffMs / 1000)}s on location ${locationId}`);
        await new Promise(r => setTimeout(r, backoffMs));
    }

    private isQuotaError(result: any): boolean {
        if (!result || typeof result !== "object") return false;

        // Check for GBP API-style quota errors embedded in response
        if (result.success === false && result.error) {
            const error = String(result.error).toLowerCase();
            return error.includes("quota") || error.includes("rate limit") || error.includes("429");
        }

        return false;
    }
}

// Singleton instance
export const gbpRateLimiter = new GBPRateLimiter();
