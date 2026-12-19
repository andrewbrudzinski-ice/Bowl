import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, normalizeConfig } from "@/domain/config";
import { leagueSettings, searchable } from "@/domain/league-settings";
import { createLeague, updateGeneral, updateVisibility } from "@/server/services/leagues";
import { mkStore, mkUser } from "./world";

async function setup() {
  const store = await mkStore();
  const owner = await mkUser(store, "owner");
  const { leagueId } = await createLeague(store, owner, { name: "Thursday Night", visibility: "private", season: { name: "2026", year: 2026, startDate: "2026-01-06", regularWeeks: 4 }, config: normalizeConfig(DEFAULT_CONFIG) });
  const league = () => store.read((db) => structuredClone(db.leagues.find((l) => l.id === leagueId)!));
  const awards = async () => (await league()).awards;
  return { store, owner, leagueId, league, awards };
}
const general = (startTime?: string) => ({ name: "Thursday Night", description: "", logoText: "TN", accent: "#336699", startTime });

describe("league settings", () => {
  it("saves a start time, keeps it through other edits, and clears it", async () => {
    const w = await setup();
    expect(leagueSettings(await w.league()).startTime).toBeNull();
    await updateGeneral(w.store, w.owner, w.leagueId, general("19:00"));
    expect(leagueSettings(await w.league()).startTime).toBe("19:00");
    await updateGeneral(w.store, w.owner, w.leagueId, { ...general(undefined), description: "Weekly" });
    expect(leagueSettings(await w.league()).startTime).toBe("19:00");
    await updateGeneral(w.store, w.owner, w.leagueId, general(""));
    expect(leagueSettings(await w.league()).startTime).toBeNull();
  });

  it("refuses a start time that isn't a time", async () => {
    const w = await setup();
    await expect(updateGeneral(w.store, w.owner, w.leagueId, general("7pm"))).rejects.toThrow(/start time/i);
  });

  it("lists a league in search only when it is public and opted in, and turns listing off when it stops being public", async () => {
    const w = await setup();
    await updateVisibility(w.store, w.owner, w.leagueId, "private", true);
    expect(searchable(await w.league())).toBe(false);
    await updateVisibility(w.store, w.owner, w.leagueId, "public", true);
    expect(searchable(await w.league())).toBe(true);
    await updateVisibility(w.store, w.owner, w.leagueId, "public");
    expect(searchable(await w.league())).toBe(true); // not mentioned: stays as it was
    await updateVisibility(w.store, w.owner, w.leagueId, "public", false);
    expect(searchable(await w.league())).toBe(false);
    await updateVisibility(w.store, w.owner, w.leagueId, "public", true);
    await updateVisibility(w.store, w.owner, w.leagueId, "unlisted", true);
    expect(leagueSettings(await w.league()).searchListing).toBe(false);
  });

  it("keeps the settings out of the awards configuration", async () => {
    const w = await setup();
    await updateGeneral(w.store, w.owner, w.leagueId, general("18:30"));
    expect(JSON.stringify(await w.awards())).not.toContain("__settings");
  });
});
