import type { MetadataRoute } from "next";

/**
 * Crawlers may read the site's public pages and league pages (each league page says noindex unless its owner opted in, see
 * app/l/[slug]/layout.tsx; the page must be crawlable for that tag to be seen). Admin, account and private-link routes are closed.
 */
export default function robots(): MetadataRoute.Robots {
  const base = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/l/*/admin", "/l/*/enter", "/l/*/sheet/pdf", "/l/*/calendar.ics", "/leagues/", "/account", "/api/", "/invite/", "/reset/", "/notifications", "/offline"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
