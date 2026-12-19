import { afterEach, describe, expect, it, vi } from "vitest";
import { limit } from "@/server/ratelimit";

describe("rate limit", () => {
  afterEach(() => vi.useRealTimers());

  it("allows up to the maximum, then refuses with a clear message", () => {
    for (let i = 0; i < 3; i++) limit("t:a", 3, 60_000);
    expect(() => limit("t:a", 3, 60_000, "Slow down.")).toThrowError("Slow down.");
  });

  it("counts each key on its own", () => {
    for (let i = 0; i < 3; i++) limit("t:b", 3, 60_000);
    expect(() => limit("t:c", 3, 60_000)).not.toThrow();
  });

  it("lets people back in once the window has passed", () => {
    vi.useFakeTimers();
    for (let i = 0; i < 2; i++) limit("t:d", 2, 1000);
    expect(() => limit("t:d", 2, 1000)).toThrow();
    vi.advanceTimersByTime(1001);
    expect(() => limit("t:d", 2, 1000)).not.toThrow();
  });
});
