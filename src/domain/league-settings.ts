import type { League } from "./types";

/** Per-league options that are not scoring rules. Stored with the league (no schema change); missing means the default. */
export interface LeagueSettings {
  /** Usual start of a bowling night, "HH:MM" (24 hour), or null when not set. Used for calendar events. */
  startTime: string | null;
  /** The commissioner allows search engines to list this league's pages (only ever honoured for a public league). */
  searchListing: boolean;
}

export const DEFAULT_LEAGUE_SETTINGS: LeagueSettings = { startTime: null, searchListing: false };

export const isStartTime = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

export function leagueSettings(league: Pick<League, "settings">): LeagueSettings {
  const s = league.settings;
  return { startTime: s?.startTime && isStartTime(s.startTime) ? s.startTime : null, searchListing: s?.searchListing === true };
}

/** Search engines may list a league only when it is public and its owner opted in. */
export const searchable = (league: Pick<League, "visibility" | "settings">) => league.visibility === "public" && leagueSettings(league).searchListing;

/** "19:00" -> "7:00 PM" */
export function showTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
