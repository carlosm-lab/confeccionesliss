import { env } from "@/env";
import { logger } from "@/lib/logger";

const UPSTASH_TIMEOUT_MS = 2000;
const MAX_MEMORY_ENTRIES = 2000;

interface MemoryRateLimitRecord {
  count: number;
  resetAt: number;
}

const memoryStore = new Map<string, MemoryRateLimitRecord>();

export interface CheckIpRateLimitOptions {
  keyPrefix: string;
  ip: string;
  limit: number;
  windowSeconds: number;
}

export interface CheckIpRateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  backend: "upstash" | "memory";
}

interface UpstashPipelineEntry {
  result?: unknown;
  error?: string;
}

function normalizeIp(ip: string): string {
  const cleaned = ip.trim().toLowerCase();
  return cleaned.length > 0 ? cleaned : "unknown-client";
}

function purgeMemoryStore(now: number): void {
  for (const [key, record] of memoryStore.entries()) {
    if (now >= record.resetAt) {
      memoryStore.delete(key);
    }
  }
}

function checkMemoryRateLimit(
  rateKey: string,
  limit: number,
  windowSeconds: number
): CheckIpRateLimitResult {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;

  if (memoryStore.size >= MAX_MEMORY_ENTRIES) {
    purgeMemoryStore(now);
    while (memoryStore.size >= MAX_MEMORY_ENTRIES) {
      const oldestKey = memoryStore.keys().next().value;
      if (oldestKey === undefined) break;
      memoryStore.delete(oldestKey);
    }
  }

  const existing = memoryStore.get(rateKey);

  if (!existing || now >= existing.resetAt) {
    memoryStore.set(rateKey, {
      count: 1,
      resetAt: now + windowMs,
    });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSeconds: windowSeconds,
      backend: "memory",
    };
  }

  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((existing.resetAt - now) / 1000)
  );

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
      backend: "memory",
    };
  }

  existing.count += 1;

  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds,
    backend: "memory",
  };
}

export async function checkIpRateLimit(
  options: CheckIpRateLimitOptions
): Promise<CheckIpRateLimitResult> {
  const limit = Math.max(1, Math.floor(options.limit));
  const windowSeconds = Math.max(1, Math.floor(options.windowSeconds));
  const normalizedIp = normalizeIp(options.ip);
  const rateKey = `${options.keyPrefix}:${normalizedIp}`;

  const upstashUrl = env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, "");
  const upstashToken = env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (upstashUrl && upstashToken) {
    try {
      const pipelineRes = await fetch(`${upstashUrl}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${upstashToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          ["INCR", rateKey],
          ["TTL", rateKey],
        ]),
        signal: AbortSignal.timeout(UPSTASH_TIMEOUT_MS),
      });

      if (!pipelineRes.ok) {
        throw new Error(`Upstash HTTP ${pipelineRes.status}`);
      }

      const pipelineData = (await pipelineRes.json()) as UpstashPipelineEntry[];
      if (!Array.isArray(pipelineData) || pipelineData.length < 2) {
        throw new Error("Invalid Upstash pipeline response");
      }

      if (pipelineData[0]?.error || pipelineData[1]?.error) {
        throw new Error(
          pipelineData[0]?.error ||
            pipelineData[1]?.error ||
            "Upstash command error"
        );
      }

      const count = Number(pipelineData[0]?.result);
      let ttl = Number(pipelineData[1]?.result);

      if (!Number.isFinite(count) || count < 1) {
        throw new Error("Invalid Upstash INCR result");
      }

      if (count === 1 || !Number.isFinite(ttl) || ttl < 0) {
        const expireRes = await fetch(
          `${upstashUrl}/expire/${encodeURIComponent(rateKey)}/${windowSeconds}`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${upstashToken}`,
            },
            signal: AbortSignal.timeout(UPSTASH_TIMEOUT_MS),
          }
        );

        if (!expireRes.ok) {
          throw new Error(`Upstash EXPIRE HTTP ${expireRes.status}`);
        }
        ttl = windowSeconds;
      }

      const allowed = count <= limit;
      const remaining = Math.max(0, limit - count);
      const retryAfterSeconds = Math.max(
        1,
        ttl > 0 ? Math.ceil(ttl) : windowSeconds
      );

      return {
        allowed,
        remaining,
        retryAfterSeconds,
        backend: "upstash",
      };
    } catch (err) {
      logger.warn(
        "[rateLimit] Upstash Redis failed, falling back to memory store:",
        err instanceof Error ? err.message : "unknown_error"
      );
    }
  }

  return checkMemoryRateLimit(rateKey, limit, windowSeconds);
}
