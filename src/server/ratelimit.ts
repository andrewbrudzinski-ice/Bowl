import { headers } from "next/headers";
import { AppError } from "./errors";

/**
 * A small sliding-window limiter for the endpoints strangers can hit without an account (sign up, sign in, password reset).
 * It lives in the server's memory, so on a serverless host each warm instance counts separately: that still stops a script
 * hammering one instance, but it is a brake, not a wall. The per-account sign-in lockout (server/auth.ts) is the hard limit.
 */
const hits = new Map<string, number[]>();

export function limit(key: string, max: number, windowMs: number, message = "Too many tries. Please wait a few minutes and try again."): void {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    throw new AppError("rate_limited", message);
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
}

/** The caller's address as the host's proxy reports it (Vercel sets x-forwarded-for), or "unknown". */
export async function clientKey(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
}
