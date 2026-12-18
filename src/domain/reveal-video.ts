import { ROLL, T_HIT, TAIL, totalTime, type RevealRoll } from "./reveal";

/**
 * The downloadable video of the draw: the same reveal as on screen, drawn onto a portrait canvas and recorded in the browser.
 * The pure parts live here (the timeline, the format choice, the filename) so they can be tested; the drawing is in
 * lib/draw-video.ts.
 */

/** 9:16, which fills a phone screen and plays well in a group text. */
export const VIDEO = { w: 720, h: 1280, fps: 30 };
/** Extra time held on the finished list after the last roll, so it can be read before the clip ends. */
export const VIDEO_HOLD = 2.6;

/** How long the video runs. */
export const videoDuration = (rolls: RevealRoll[]) => totalTime(rolls) + VIDEO_HOLD;

/** The clock time shown by frame `index` of a video at `fps`. */
export const frameTime = (index: number, fps = VIDEO.fps) => index / fps;

/** How many frames the video has. */
export const frameCount = (rolls: RevealRoll[], fps = VIDEO.fps) => Math.ceil(videoDuration(rolls) * fps);

/** When each roll's reveal card appears, in video seconds (for chapter-style checks and tests). */
export const revealTimes = (rolls: RevealRoll[]) => rolls.map((_, k) => k * ROLL + T_HIT);

/** The reveal's own length, without the hold. Past this the picture stops changing. */
export const animationEnd = (rolls: RevealRoll[]) => rolls.length * ROLL + TAIL;

/** Formats to try, best first. MP4 plays in iMessage, Messages and most group texts; WebM is the fallback where MP4 can't be recorded. */
export const VIDEO_MIME_CANDIDATES = [
  "video/mp4;codecs=avc1.640028",
  "video/mp4;codecs=avc1.42E01E",
  "video/mp4;codecs=avc1",
  "video/mp4",
  "video/webm;codecs=vp9",
  "video/webm;codecs=vp8",
  "video/webm",
] as const;

/** The best format this browser can record, or null when it can't record video at all. */
export function pickVideoMime(isSupported: ((type: string) => boolean) | null | undefined): string | null {
  if (!isSupported) return null;
  for (const type of VIDEO_MIME_CANDIDATES) {
    try {
      if (isSupported(type)) return type;
    } catch {
      /* keep trying */
    }
  }
  return null;
}

/** "mp4" or "webm" for a recorder mime type. */
export const videoExtension = (mime: string) => (/^video\/mp4/i.test(mime) ? "mp4" : "webm");

/** "Thursday Night Partners", 3 -> "thursday-night-partners-week-3-draw.mp4" */
export function videoFilename(league: string, week: number, mime: string): string {
  const slug = league
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return `${slug ? `${slug}-` : ""}week-${week}-draw.${videoExtension(mime)}`;
}

/** Whole-number percent done, for the progress label. */
export const progressPercent = (elapsed: number, duration: number) => Math.min(100, Math.max(0, Math.floor((elapsed / Math.max(duration, 0.001)) * 100)));
