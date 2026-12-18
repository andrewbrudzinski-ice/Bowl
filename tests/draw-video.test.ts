import { describe, expect, it } from "vitest";
import { ROLL, TAIL, buildRolls, frameAt } from "../src/domain/reveal";
import { VIDEO, VIDEO_HOLD, animationEnd, frameCount, frameTime, pickVideoMime, progressPercent, revealTimes, videoDuration, videoExtension, videoFilename } from "../src/domain/reveal-video";

const rolls = buildRolls([
  { a: "Alex & Sam", b: "Jordan & Taylor", extra: false },
  { a: "Casey & Riley", b: "Jamie & Morgan", extra: false },
  { a: "Quinn & Avery", b: "Casey & Riley", extra: true },
]);

describe("draw video timeline", () => {
  it("is as long as the reveal plus a hold on the finished list", () => {
    expect(animationEnd(rolls)).toBe(5 * ROLL + TAIL);
    expect(videoDuration(rolls)).toBeCloseTo(5 * ROLL + TAIL + VIDEO_HOLD);
  });
  it("has a frame for every 1/fps second, starting at zero", () => {
    expect(frameTime(0)).toBe(0);
    expect(frameTime(VIDEO.fps)).toBe(1);
    expect(frameCount(rolls)).toBe(Math.ceil(videoDuration(rolls) * VIDEO.fps));
    expect(frameCount(rolls, 10)).toBe(Math.ceil(videoDuration(rolls) * 10));
  });
  it("reveals each roll in order and ends with everyone revealed and the picture still", () => {
    const times = revealTimes(rolls);
    expect(times).toHaveLength(5);
    times.forEach((t, k) => expect(frameAt(rolls, t + 0.1).revealed).toBe(k + 1));
    const last = frameCount(rolls) - 1;
    const f = frameAt(rolls, frameTime(last));
    expect(f.done).toBe(true);
    expect(f.revealed).toBe(5);
    expect(frameAt(rolls, frameTime(last))).toEqual(frameAt(rolls, animationEnd(rolls) + 0.5));
  });
  it("is deterministic frame to frame", () => {
    expect(frameAt(rolls, 4.321)).toEqual(frameAt(rolls, 4.321));
  });
  it("handles a draw with no rolls", () => {
    expect(frameCount([])).toBeGreaterThan(0);
  });
});

describe("video format", () => {
  const only = (...ok: string[]) => (t: string) => ok.includes(t);
  it("prefers mp4 over webm", () => {
    expect(pickVideoMime(only("video/webm", "video/mp4"))).toBe("video/mp4");
    expect(pickVideoMime(only("video/mp4;codecs=avc1", "video/webm;codecs=vp9"))).toBe("video/mp4;codecs=avc1");
    expect(pickVideoMime(() => true)).toBe("video/mp4;codecs=avc1.640028");
  });
  it("falls back to webm, vp9 first", () => {
    expect(pickVideoMime(only("video/webm", "video/webm;codecs=vp8", "video/webm;codecs=vp9"))).toBe("video/webm;codecs=vp9");
    expect(pickVideoMime(only("video/webm"))).toBe("video/webm");
  });
  it("returns null when nothing is supported or there is no recorder", () => {
    expect(pickVideoMime(() => false)).toBeNull();
    expect(pickVideoMime(null)).toBeNull();
    expect(pickVideoMime(undefined)).toBeNull();
    expect(pickVideoMime(() => { throw new Error("nope"); })).toBeNull();
  });
  it("names the extension from the type", () => {
    expect(videoExtension("video/mp4;codecs=avc1")).toBe("mp4");
    expect(videoExtension("video/webm;codecs=vp9")).toBe("webm");
  });
});

describe("video filename", () => {
  it("is '<league>-week-N-draw.<ext>'", () => {
    expect(videoFilename("Thursday Night Partners", 3, "video/mp4")).toBe("thursday-night-partners-week-3-draw.mp4");
    expect(videoFilename("Pins & Needles!", 12, "video/webm;codecs=vp9")).toBe("pins-needles-week-12-draw.webm");
  });
  it("strips accents and handles names with nothing usable", () => {
    expect(videoFilename("Café Strike", 1, "video/mp4")).toBe("cafe-strike-week-1-draw.mp4");
    expect(videoFilename("★★★", 2, "video/mp4")).toBe("week-2-draw.mp4");
  });
  it("keeps long names short", () => {
    expect(videoFilename("a".repeat(100), 1, "video/mp4").length).toBeLessThanOrEqual(40 + "-week-1-draw.mp4".length);
  });
});

describe("progress", () => {
  it("is a clamped whole percent", () => {
    expect(progressPercent(0, 10)).toBe(0);
    expect(progressPercent(5.5, 10)).toBe(55);
    expect(progressPercent(20, 10)).toBe(100);
    expect(progressPercent(-1, 10)).toBe(0);
  });
});
