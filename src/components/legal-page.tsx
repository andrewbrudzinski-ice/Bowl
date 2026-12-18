import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand";

/** Shared frame for the plain-language policy pages. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <main id="main" className="mx-auto w-full max-w-[720px] px-5 py-10">
      <Link href="/" aria-label="Sweeper home"><Wordmark className="text-lg" size={32} /></Link>
      <h1 className="h-page mb-1 mt-8">{title}</h1>
      <p className="muted mb-8 text-[13px]">Last updated {updated}</p>
      <div className="grid gap-5 text-[15px] leading-relaxed [&_h2]:mt-4 [&_h2]:text-[17px] [&_h2]:font-semibold [&_ul]:grid [&_ul]:gap-1.5 [&_ul]:pl-5 [&_ul]:list-disc [&_a]:text-[var(--accent-text)] [&_a]:underline">{children}</div>
      <p className="muted mt-10 text-[13px]"><Link href="/privacy" className="underline">Privacy</Link> · <Link href="/terms" className="underline">Terms</Link> · <Link href="/" className="underline">Home</Link></p>
    </main>
  );
}

export const contactEmail = () => process.env.CONTACT_EMAIL || null;

export function Contact() {
  const c = contactEmail();
  return c ? <a href={`mailto:${c}`}>{c}</a> : <>the person who runs this site (the contact is on the page where you found the link)</>;
}
