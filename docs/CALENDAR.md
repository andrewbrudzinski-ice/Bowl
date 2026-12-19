# Calendar subscription

Every league's schedule is available as a calendar feed, so members can add bowling nights to their phone's calendar and see moved or postponed weeks update on their own.

- **Where:** Schedule → *Add the schedule to your calendar* → **Subscribe** (opens Apple/Google/Outlook calendar via a `webcal:` link) or **Copy link** for apps that ask for an address. The feed is `/l/<league>/calendar.ics` (add `?season=<slug>` for another season).
- **What it contains:** one all-day event per week of the season, playoffs included, named "<League>: Week N". A postponed week is marked "(postponed)" and tentative. Apps refresh a subscribed feed about every few hours. With a **usual start time** set (Settings → General) events are timed (three hours, shown at that clock time wherever the viewer is); without one they are all-day.
- **Privacy:** public leagues need nothing. Any other league's link carries a key (`?k=…`) that is derived from `SESSION_SECRET` and the league id, so nothing is stored, and the link is only shown to people who can already see the league. Anyone who has the link can read the schedule (dates, no scores), so treat it like a private link. Changing `SESSION_SECRET` invalidates every key (and signs everyone out).
- **Code:** `src/domain/ics.ts` (RFC 5545 writer), `src/server/calendar-key.ts`, `src/app/l/[slug]/calendar.ics/route.ts`, `src/components/calendar-link.tsx`. Tests: `tests/ics.test.ts`; the browser smoke test fetches a real feed.
