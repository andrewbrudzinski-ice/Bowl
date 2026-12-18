import type { MetadataRoute } from "next";

/** Marketing and sign-in pages can be found; league pages (names, scores) and anything private are not for search engines. */
export default function robots(): MetadataRoute.Robots {
  const base = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  return {
    rules: [{ userAgent: "*", allow: ["/", "/login", "/register", "/privacy", "/terms"], disallow: ["/l/", "/leagues/", "/account", "/api/", "/invite/", "/reset/", "/notifications", "/offline"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
