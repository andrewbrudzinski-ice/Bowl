import crypto from "node:crypto";

/**
 * Calendar apps subscribe by URL and cannot sign in, so a private league's feed is protected by a key in the link instead. The key is
 * derived from the server secret and the league id (nothing to store), and only people who can already see the league are shown it.
 */
export function calendarKey(leagueId: string): string {
  const secret = process.env.SESSION_SECRET || "dev-only-insecure-secret";
  return crypto.createHmac("sha256", secret).update(`calendar:${leagueId}`).digest("hex").slice(0, 32);
}

export function validCalendarKey(leagueId: string, key: string | null): boolean {
  if (!key) return false;
  const a = Buffer.from(calendarKey(leagueId));
  const b = Buffer.from(key);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
