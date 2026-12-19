import { describe, expect, it } from "vitest";
import { buildCalendar, fold } from "@/domain/ics";
import { calendarKey, validCalendarKey } from "@/server/calendar-key";

const now = new Date("2026-01-01T12:00:00Z");

describe("calendar feed", () => {
  it("writes all-day events that end the next day, with escaped text and CRLF lines", () => {
    const ics = buildCalendar("Thursday, Partners", [{ uid: "w1@sweeper", date: "2026-12-31", summary: "Thursday; Week 1", description: "a,b\nc" }], now);
    expect(ics).toContain("BEGIN:VCALENDAR\r\n");
    expect(ics).toContain("X-WR-CALNAME:Thursday\\, Partners\r\n");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261231\r\n");
    expect(ics).toContain("DTEND;VALUE=DATE:20270101\r\n");
    expect(ics).toContain("SUMMARY:Thursday\\; Week 1\r\n");
    expect(ics).toContain("DESCRIPTION:a\\,b\\nc\r\n");
    expect(ics).toContain("DTSTAMP:20260101T120000Z\r\n");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  it("writes a timed event (floating local time, three hours) when a start time is set, rolling past midnight if needed", () => {
    const ics = buildCalendar("L", [{ uid: "a", date: "2026-03-05", time: "19:00", summary: "x" }, { uid: "b", date: "2026-03-05", time: "22:30", summary: "y" }], now);
    expect(ics).toContain("DTSTART:20260305T190000\r\n");
    expect(ics).toContain("DTEND:20260305T220000\r\n");
    expect(ics).toContain("DTSTART:20260305T223000\r\n");
    expect(ics).toContain("DTEND:20260306T013000\r\n");
    expect(ics).not.toContain("VALUE=DATE");
  });

  it("marks a postponed week tentative", () => {
    expect(buildCalendar("L", [{ uid: "a", date: "2026-02-03", summary: "x", postponed: true }], now)).toContain("STATUS:TENTATIVE");
  });

  it("folds long lines at 75 octets without splitting a character", () => {
    const line = "DESCRIPTION:" + "é".repeat(80);
    for (const part of fold(line).split("\r\n")) expect(Buffer.byteLength(part)).toBeLessThanOrEqual(75);
    expect(fold(line).replace(/\r\n /g, "")).toBe(line);
  });

  it("derives a stable key per league and rejects a wrong one", () => {
    expect(calendarKey("lg1")).toBe(calendarKey("lg1"));
    expect(calendarKey("lg1")).not.toBe(calendarKey("lg2"));
    expect(validCalendarKey("lg1", calendarKey("lg1"))).toBe(true);
    expect(validCalendarKey("lg1", calendarKey("lg2"))).toBe(false);
    expect(validCalendarKey("lg1", null)).toBe(false);
  });
});
