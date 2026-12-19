/** A calendar feed (iCalendar, RFC 5545) of all-day events. Pure, so it can be tested without a server. */
export interface CalEvent {
  uid: string;
  /** YYYY-MM-DD */
  date: string;
  summary: string;
  /** "HH:MM" start. Floating local time (shows at that clock time wherever the viewer is). Without it the event is all-day. */
  time?: string | null;
  description?: string;
  url?: string;
  /** Shown as a tentative event when a week is postponed. */
  postponed?: boolean;
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Lines are limited to 75 octets; longer ones continue on the next line after a single space. */
export function fold(line: string): string {
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (bytes + n > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = "";
      bytes = 0;
    }
    cur += ch;
    bytes += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}

/** Local date-time `YYYYMMDDTHHMM00`, `minutes` after the given start (may roll into the next day). */
function localStamp(date: string, time: string, minutes = 0): string {
  const [h, m] = time.split(":").map(Number);
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCMinutes(h * 60 + m + minutes);
  return d.toISOString().slice(0, 16).replace(/[-:]/g, "") + "00";
}

const DURATION = 180; // a league night is about three hours

const compact = (iso: string) => iso.replace(/-/g, "");
const nextDay = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

export function buildCalendar(name: string, events: CalEvent[], now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sweeper//League schedule//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${esc(name)}`, "REFRESH-INTERVAL;VALUE=DURATION:PT6H", "X-PUBLISHED-TTL:PT6H"];
  for (const e of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}`,
      `DTSTAMP:${stamp}`,
      ...(e.time ? [`DTSTART:${localStamp(e.date, e.time)}`, `DTEND:${localStamp(e.date, e.time, DURATION)}`] : [`DTSTART;VALUE=DATE:${compact(e.date)}`, `DTEND;VALUE=DATE:${compact(nextDay(e.date))}`]),
      `SUMMARY:${esc(e.summary)}`,
      `STATUS:${e.postponed ? "TENTATIVE" : "CONFIRMED"}`,
      e.time ? "TRANSP:OPAQUE" : "TRANSP:TRANSPARENT",
    );
    if (e.description) lines.push(`DESCRIPTION:${esc(e.description)}`);
    if (e.url) lines.push(`URL:${e.url}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
