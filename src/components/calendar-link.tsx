"use client";
import { CalendarPlus } from "lucide-react";
import { useEffect, useState } from "react";

/** Subscribe to the schedule in a phone's calendar app: opens the webcal link, or copies the address for apps that ask for a URL. */
export function CalendarLink({ href }: { href: string }) {
  const [copied, setCopied] = useState(false);
  // The full address needs the browser's origin, so it is filled in after the first render (server and browser then agree).
  const [full, setFull] = useState(href);
  useEffect(() => setFull(new URL(href, window.location.origin).toString()), [href]);
  const webcal = full.replace(/^https?:/, "webcal:");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this calendar address:", full);
    }
  };
  return (
    <div className="card mb-6 flex flex-wrap items-center gap-3 px-5 py-3">
      <CalendarPlus size={18} className="text-faint" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-[14px]"><b>Add the schedule to your calendar.</b> <span className="muted">Bowling nights stay up to date on your phone, including moved or postponed weeks.</span></p>
      <a className="btn btn-sm btn-primary" href={webcal}>Subscribe</a>
      <button type="button" className="btn btn-sm" onClick={copy}>{copied ? "Copied" : "Copy link"}</button>
      <span className="sr-only" aria-live="polite">{copied ? "Calendar link copied" : ""}</span>
    </div>
  );
}
