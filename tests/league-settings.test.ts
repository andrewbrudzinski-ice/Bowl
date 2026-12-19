import { describe, expect, it } from "vitest";
import { isStartTime, leagueSettings, searchable, showTime } from "@/domain/league-settings";

const lg = (visibility: "private" | "unlisted" | "public", settings?: { startTime?: string | null; searchListing?: boolean }) => ({ visibility, settings });

describe("league settings", () => {
  it("defaults to no start time and no search listing, for leagues saved before the settings existed", () => {
    expect(leagueSettings({})).toEqual({ startTime: null, searchListing: false });
    expect(leagueSettings({ settings: { startTime: "garbage" } }).startTime).toBeNull();
  });

  it("accepts 24-hour times only", () => {
    expect(["00:00", "19:00", "23:59"].every(isStartTime)).toBe(true);
    expect(["24:00", "7:00", "19:60", "", "7pm"].some(isStartTime)).toBe(false);
  });

  it("lets search engines list a league only when it is public and opted in", () => {
    expect(searchable(lg("public", { searchListing: true }))).toBe(true);
    expect(searchable(lg("public"))).toBe(false);
    expect(searchable(lg("unlisted", { searchListing: true }))).toBe(false);
    expect(searchable(lg("private", { searchListing: true }))).toBe(false);
  });

  it("shows times the way people say them", () => {
    expect([showTime("19:00"), showTime("07:05"), showTime("00:30"), showTime("12:00")]).toEqual(["7:00 PM", "7:05 AM", "12:30 AM", "12:00 PM"]);
  });
});
