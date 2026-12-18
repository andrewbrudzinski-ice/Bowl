import { PIN_PATH } from "./brand";
import { CENTER, LANE, VIEW, boardAt, frameAt, laneHalf, type RevealRoll } from "@/domain/reveal";
import { VIDEO, pickVideoMime, videoDuration } from "@/domain/reveal-video";

/**
 * Draws the draw reveal onto a canvas, frame by frame, and records it with MediaRecorder: the same lane, ball, pins and name cards as
 * the on-screen reveal (both come from domain/reveal.ts), laid out portrait for phones. Nothing here touches the DOM's reveal, so
 * what is recorded is exactly what frameAt() says, not a screenshot.
 */

const FONT = "'Helvetica Neue', Arial, system-ui, sans-serif";
const GOLD = "#e8c264";
const CREAM = "#f3efe6";
const MUTED = "#cbc5b8";
const SCENE_SCALE = 1.55;
const SCENE = { x: (VIDEO.w - VIEW.w * SCENE_SCALE) / 2, y: 104, w: VIEW.w * SCENE_SCALE, h: VIEW.h * SCENE_SCALE };
const pinPath = typeof Path2D !== "undefined" ? new Path2D(PIN_PATH) : null;

type Ctx = CanvasRenderingContext2D;

const font = (size: number, weight = 700) => `${weight} ${size}px ${FONT}`;

/** Shrinks the text until it fits `max` wide (down to `min` px). */
function fit(ctx: Ctx, text: string, size: number, max: number, weight = 700, min = 18): number {
  let s = size;
  ctx.font = font(s, weight);
  while (s > min && ctx.measureText(text).width > max) {
    s -= 1;
    ctx.font = font(s, weight);
  }
  return s;
}

function wrap(ctx: Ctx, text: string, max: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && ctx.measureText(next).width > max) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function laneQuad(ctx: Ctx, factor: number) {
  const e = (side: -1 | 1, y: number) => CENTER + side * laneHalf(y) * factor;
  ctx.beginPath();
  ctx.moveTo(e(-1, LANE.topY), LANE.topY);
  ctx.lineTo(e(1, LANE.topY), LANE.topY);
  ctx.lineTo(e(1, LANE.bottomY), LANE.bottomY);
  ctx.lineTo(e(-1, LANE.bottomY), LANE.bottomY);
  ctx.closePath();
}

function drawLane(ctx: Ctx) {
  ctx.fillStyle = "#141416";
  ctx.fillRect(0, 0, VIEW.w, LANE.topY);
  ctx.fillStyle = "#1a1a1c";
  laneQuad(ctx, 1.34);
  ctx.fill();
  const wood = ctx.createLinearGradient(0, LANE.topY, 0, LANE.bottomY);
  wood.addColorStop(0, "#8f6a35");
  wood.addColorStop(0.45, "#c19a5b");
  wood.addColorStop(1, "#d6b377");
  ctx.fillStyle = wood;
  laneQuad(ctx, 1);
  ctx.fill();
  ctx.strokeStyle = "rgba(91,58,18,0.22)";
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 8; i++) {
    const f = -1 + ((i + 1) * 2) / 9;
    ctx.beginPath();
    ctx.moveTo(CENTER + f * LANE.topHalf, LANE.topY);
    ctx.lineTo(CENTER + f * LANE.bottomHalf, LANE.bottomY);
    ctx.stroke();
  }
  const sheen = ctx.createLinearGradient(0, LANE.topY, 0, LANE.bottomY);
  sheen.addColorStop(0, "rgba(255,255,255,0)");
  sheen.addColorStop(0.6, "rgba(255,255,255,0.1)");
  sheen.addColorStop(1, "rgba(255,255,255,0.02)");
  ctx.fillStyle = sheen;
  laneQuad(ctx, 1);
  ctx.fill();
  ctx.strokeStyle = "rgba(43,26,7,0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(CENTER - LANE.bottomHalf, LANE.bottomY - 4);
  ctx.lineTo(CENTER + LANE.bottomHalf, LANE.bottomY - 4);
  ctx.stroke();
  ctx.fillStyle = "rgba(91,58,18,0.55)";
  for (const k of [-3, -2, -1, 0, 1, 2, 3]) {
    const y = 330 + Math.abs(k) * 12;
    const x = CENTER + k * (laneHalf(y) / 3.6);
    ctx.beginPath();
    ctx.moveTo(x, y - 11);
    ctx.lineTo(x - 4.5, y + 3);
    ctx.lineTo(x + 4.5, y + 3);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPin(ctx: Ctx, p: { x: number; y: number; scale: number; rot: number; opacity: number }) {
  if (!pinPath || p.opacity <= 0) return;
  ctx.save();
  ctx.globalAlpha = p.opacity;
  ctx.translate(p.x, p.y);
  ctx.rotate((p.rot * Math.PI) / 180);
  ctx.scale(p.scale, p.scale);
  ctx.translate(-20, -100);
  ctx.save();
  ctx.clip(pinPath);
  ctx.fillStyle = "#f7f3e9";
  ctx.fillRect(0, 0, 40, 100);
  ctx.fillStyle = "#c8323a";
  ctx.fillRect(0, 27, 40, 3.6);
  ctx.fillRect(0, 33.2, 40, 3.6);
  const shade = ctx.createLinearGradient(0, 0, 40, 0);
  shade.addColorStop(0, "rgba(0,0,0,0.22)");
  shade.addColorStop(0.2, "rgba(0,0,0,0.03)");
  shade.addColorStop(0.34, "rgba(255,255,255,0.45)");
  shade.addColorStop(0.46, "rgba(255,255,255,0.04)");
  shade.addColorStop(0.8, "rgba(0,0,0,0.12)");
  shade.addColorStop(1, "rgba(0,0,0,0.34)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 40, 100);
  ctx.restore();
  ctx.strokeStyle = "rgba(15,23,42,0.28)";
  ctx.lineWidth = 0.9;
  ctx.stroke(pinPath);
  ctx.restore();
}

function drawBall(ctx: Ctx, b: { x: number; y: number; scale: number; spin: number; opacity: number }) {
  if (b.opacity <= 0) return;
  ctx.save();
  ctx.globalAlpha = b.opacity;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 20 * b.scale, 24 * b.scale, 7 * b.scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(b.x, b.y);
  ctx.scale(b.scale, b.scale);
  const g = ctx.createRadialGradient(-6.6, -8.8, 0, -6.6, -8.8, 35.2);
  g.addColorStop(0, "#4a4f6a");
  g.addColorStop(0.55, "#1a1d33");
  g.addColorStop(1, "#07080f");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.rotate(b.spin);
  ctx.fillStyle = "rgba(0,0,0,0.85)";
  for (const [x, y, r] of [[-6, -8, 2.7], [5, -9, 2.7], [0, 4, 3.2]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(220,176,72,0.35)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-16, 8);
  ctx.quadraticCurveTo(0, 20, 16, 8);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath();
  ctx.ellipse(-8, -10, 6, 4, (-30 * Math.PI) / 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The card that names whoever the ball just revealed. */
function drawCard(ctx: Ctx, roll: RevealRoll, opacity: number, lift: number) {
  const w = 600;
  const x = (VIDEO.w - w) / 2;
  const pad = 30;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const headSize = fit(ctx, roll.headline, 58, w - pad * 2, 800, 30);
  ctx.font = font(24, 400);
  const sub = roll.sub ? wrap(ctx, roll.sub, w - pad * 2) : [];
  const h = pad + 22 + 14 + headSize + 8 + (sub.length ? sub.length * 32 + 6 : 0) + pad - 8;
  const y = SCENE.y + SCENE.h * 0.3 + lift * 28;
  const s = 0.94 + 0.06 * (1 - lift);
  ctx.translate(VIDEO.w / 2, y + h / 2);
  ctx.scale(s, s);
  ctx.translate(-VIDEO.w / 2, -(y + h / 2));
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, x, y, w, h, 32);
  ctx.fillStyle = "rgba(11,11,11,0.9)";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "rgba(220,176,72,0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  let ty = y + pad + 20;
  ctx.fillStyle = GOLD;
  ctx.font = font(22, 800);
  ctx.fillText(roll.eyebrow.toUpperCase().split("").join("\u200A"), VIDEO.w / 2, ty);
  ty += 14 + headSize;
  ctx.fillStyle = CREAM;
  ctx.font = font(headSize, 800);
  ctx.fillText(roll.headline, VIDEO.w / 2, ty);
  if (sub.length) {
    ctx.fillStyle = MUTED;
    ctx.font = font(24, 400);
    sub.forEach((line, i) => ctx.fillText(line, VIDEO.w / 2, ty + 14 + 26 + i * 32));
  }
  ctx.restore();
}

/** The running list under the lane, so the finished draw is readable in the last seconds (and in a screenshot of the video). */
function drawBoard(ctx: Ctx, rolls: RevealRoll[], revealed: number) {
  const top = SCENE.y + SCENE.h + 18;
  const left = 40;
  const width = VIDEO.w - 80;
  const full = boardAt(rolls, rolls.length);
  const rows = Math.max(1, full.length);
  const avail = VIDEO.h - 24 - top;
  const gap = 8;
  const rh = Math.min(52, (avail - gap * (rows - 1)) / rows);
  const board = boardAt(rolls, revealed);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  if (!board.length) {
    ctx.fillStyle = MUTED;
    ctx.font = font(26, 500);
    ctx.fillText("Pairings appear here as the ball finds the pins…", left, top + 28);
    return;
  }
  board.forEach((e, i) => {
    const y = top + i * (rh + gap);
    roundRect(ctx, left, y, width, rh, 14);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;
    ctx.stroke();
    const label = e.kind === "match" ? `MATCH ${Number(e.key.slice(1)) + 1}` : e.kind === "extra" ? (e.single ? "ODD BOWLER 1V1" : "EXTRA PAIR") : "SITTING OUT";
    const body = e.kind === "match" ? `${e.a ?? "…"} vs ${e.b ?? "…"}` : e.kind === "extra" ? `${e.a} vs ${e.b}’s scores` : `${e.a}`;
    ctx.font = font(15, 800);
    ctx.fillStyle = GOLD;
    ctx.fillText(label, left + 16, y + rh / 2);
    const lw = ctx.measureText(label).width + 30;
    const size = fit(ctx, body, 26, width - lw - 16, 700, 16);
    ctx.font = font(size, 700);
    ctx.fillStyle = CREAM;
    ctx.fillText(body, left + lw, y + rh / 2 + 1);
  });
}

/** Draws the picture `time` seconds into the draw. Pure with respect to its inputs: the same time always looks the same. */
export function renderDrawFrame(ctx: Ctx, rolls: RevealRoll[], time: number, meta: { league: string; week: number }): void {
  const f = frameAt(rolls, time);
  ctx.save();
  ctx.fillStyle = "#0b0b0b";
  ctx.fillRect(0, 0, VIDEO.w, VIDEO.h);

  // Header
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = GOLD;
  ctx.font = font(22, 800);
  ctx.fillText(`WEEK ${meta.week}`, 40, 46);
  ctx.fillStyle = CREAM;
  const lsize = fit(ctx, meta.league, 38, VIDEO.w - 80, 800, 22);
  ctx.font = font(lsize, 800);
  ctx.fillText(meta.league, 40, 88);

  // The lane, clipped to its frame.
  ctx.save();
  roundRect(ctx, SCENE.x, SCENE.y, SCENE.w, SCENE.h, 28);
  ctx.clip();
  ctx.translate(SCENE.x, SCENE.y);
  ctx.scale(SCENE_SCALE, SCENE_SCALE);
  ctx.translate(f.shake * Math.sin(time * 90) * 3, f.shake * Math.cos(time * 77) * 2);
  drawLane(ctx);
  f.pins.forEach((p) => drawPin(ctx, p));
  drawBall(ctx, f.ball);
  if (f.flash > 0) {
    const g = ctx.createRadialGradient(CENTER, 108, 0, CENTER, 108, 90);
    g.addColorStop(0, "rgba(255,246,214,0.95)");
    g.addColorStop(1, "rgba(220,176,72,0)");
    ctx.globalAlpha = f.flash;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.1)";
  ctx.lineWidth = 2;
  roundRect(ctx, SCENE.x, SCENE.y, SCENE.w, SCENE.h, 28);
  ctx.stroke();

  if (f.card && rolls[f.card.roll]) drawCard(ctx, rolls[f.card.roll], f.card.opacity, f.card.lift);
  drawBoard(ctx, rolls, f.revealed);
  ctx.restore();
}

/** Why a video can't be made here, or null when it can. */
export function videoUnsupportedReason(): string | null {
  if (typeof window === "undefined") return null;
  if (typeof MediaRecorder === "undefined" || typeof HTMLCanvasElement === "undefined" || typeof HTMLCanvasElement.prototype.captureStream !== "function") {
    return "This browser can't save the draw as a video. Try Chrome, Edge or a recent Safari, or screen-record the draw instead.";
  }
  if (!pickVideoMime(MediaRecorder.isTypeSupported?.bind(MediaRecorder))) return "This browser can't record a video format we can use. Try Chrome, Edge or a recent Safari, or screen-record the draw instead.";
  return null;
}

export interface RecordedDraw {
  blob: Blob;
  mime: string;
}

/**
 * Plays the draw onto an off-screen canvas in real time and records it. Takes as long as the draw itself (about 15 to 25 seconds),
 * since a recorder records the clock; keep the tab visible while it runs. `onProgress` gets 0–1.
 */
export function recordDraw(opts: { rolls: RevealRoll[]; league: string; week: number; onProgress?: (p: number) => void; signal?: AbortSignal }): Promise<RecordedDraw> {
  return new Promise((resolve, reject) => {
    const reason = videoUnsupportedReason();
    if (reason) return reject(new Error(reason));
    const mime = pickVideoMime(MediaRecorder.isTypeSupported.bind(MediaRecorder))!;
    const canvas = document.createElement("canvas");
    canvas.width = VIDEO.w;
    canvas.height = VIDEO.h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return reject(new Error("This browser can't draw the video."));
    const duration = videoDuration(opts.rolls);
    const meta = { league: opts.league, week: opts.week };
    renderDrawFrame(ctx, opts.rolls, 0, meta);
    const stream = canvas.captureStream(VIDEO.fps);
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
    } catch (e) {
      return reject(new Error(`Couldn't start the recorder${e instanceof Error ? `: ${e.message}` : ""}.`));
    }
    const chunks: Blob[] = [];
    let raf = 0;
    let timer = 0;
    let finished = false;
    const done = (err?: Error) => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      clearInterval(timer);
      stream.getTracks().forEach((t) => t.stop());
      if (err) reject(err);
    };
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size) chunks.push(e.data);
    };
    rec.onerror = () => done(new Error("The recorder stopped unexpectedly. Please try again."));
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: mime.split(";")[0] });
      done();
      if (blob.size === 0) reject(new Error("The video came out empty. Please try again."));
      else resolve({ blob, mime });
    };
    opts.signal?.addEventListener("abort", () => {
      done(new Error("Cancelled."));
      if (rec.state !== "inactive") rec.stop();
    });
    const start = performance.now();
    // The picture moves with the wall clock, so the recording is as long as the draw however fast the device draws.
    const tick = () => {
      if (finished) return;
      const t = (performance.now() - start) / 1000;
      renderDrawFrame(ctx, opts.rolls, t, meta);
      opts.onProgress?.(Math.min(1, t / duration));
      if (t >= duration) {
        if (rec.state !== "inactive") rec.stop();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    rec.start(500);
    raf = requestAnimationFrame(tick);
    // requestAnimationFrame pauses in a hidden tab; a slow timer keeps the clip going (at a lower frame rate) rather than stalling.
    timer = window.setInterval(() => {
      if (document.hidden && !finished) {
        cancelAnimationFrame(raf);
        tick();
      }
    }, 100);
  });
}
