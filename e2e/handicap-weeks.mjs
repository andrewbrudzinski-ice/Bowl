// Handicap-setting weeks, end to end in a browser: the first week is bowled scratch to set handicaps. Its scores count toward averages
// and handicaps but not toward points or the standings; week 2 then uses the handicaps they set.
// Usage: BASE=http://localhost:3000 node e2e/handicap-weeks.mjs   (registers its own account)
import { chromium } from "playwright";
import fs from "node:fs";
import { createRequire } from "node:module";

const BASE = process.env.BASE ?? "http://localhost:3000";
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const fails = [];
const ok = (c, m) => { console.log(c ? "  ✓" : "  ✗", m); if (!c) fails.push(m); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror at ${new URL(page.url()).pathname}: ${e.message}`));
page.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource.*(404|401|403)/.test(m.text())) errors.push(`console at ${new URL(page.url()).pathname}: ${m.text()}`); });

console.log("\n== set up a league with one handicap-setting week ==");
await page.goto(`${BASE}/register`);
await page.fill("#name", "Handicap Tester");
await page.fill("#email", `hcap${Date.now()}@example.com`);
await page.fill("#password", "correct-horse-battery");
await Promise.all([page.waitForURL(`${BASE}/`), page.click("button[type=submit]")]);
await page.goto(`${BASE}/leagues/new`, { waitUntil: "networkidle" });
await page.fill("#name", "Setting Weeks League");
await page.getByRole("button", { name: "Next" }).click();
await page.getByRole("button", { name: /Rotating partners league/ }).click();
await page.getByRole("button", { name: "Next" }).click(); // scoring
await page.getByRole("button", { name: "Next" }).click(); // handicap
ok((await page.locator("#f-handicapSetting\\.weeks").inputValue()) === "0", "handicap-setting weeks start at none");
await page.fill("#f-handicapSetting\\.weeks", "1");
await page.getByRole("button", { name: "Next" }).click(); // standings
await page.getByRole("button", { name: "Next" }).click(); // review
ok((await page.locator("text=The first 1 week are bowled scratch").count()) > 0, "the review says the first week is bowled scratch");
await Promise.all([page.waitForURL(/\/admin\?welcome=1/, { timeout: 15000 }), page.getByRole("button", { name: "Create league" }).click()]);
const slug = page.url().match(/\/l\/([^/]+)\//)[1];
const L = `${BASE}/l/${slug}`;

console.log("\n== rescheduling a week ==");
await page.goto(`${L}/admin/schedule`, { waitUntil: "networkidle" });
// Every week is its own collapsible card on the schedule page; the Reschedule form lives inside it.
const weekCard = (n) => page.locator("details.card", { has: page.getByText(new RegExp(`^Week ${n} · `)) }).first();
const openReschedule = async (n) => {
  const card = weekCard(n);
  if (!(await card.evaluate((e) => e.open))) await card.locator("summary").first().click();
  const inner = card.locator("details", { hasText: "Reschedule" }).first();
  if (!(await inner.evaluate((e) => e.open))) await inner.locator("summary").first().click();
  return card;
};
ok((await page.getByText("Change a week's date").count()) === 0, "there is no separate global date card any more");
ok((await weekCard(1).evaluate((e) => e.open)) === true && (await weekCard(5).evaluate((e) => e.open)) === false, "the current week is open and the others are collapsed");
// A wrong start date: week 1 is the default scope, and everything moves with it.
let card = await openReschedule(1);
ok((await card.locator('input[value="from"]').count()) === 1 && (await card.locator('input[value="from"]').isChecked()), "'This and every later week' is the default");
await card.locator('input[name="date"]').fill("2026-02-03");
ok((await card.locator("[data-shift-preview]", { hasText: /Week 1 would move from .* to Tue, Feb 3, 2026, and the \d+ weeks after it move with it/ }).count()) === 1, "the preview shows where week 1 and the weeks after it land before anything is saved");
await card.getByRole("button", { name: "Move all weeks" }).click();
await page.waitForSelector("text=/Moved all \\d+ weeks/", { timeout: 10000 });
await page.reload({ waitUntil: "networkidle" });
ok((await page.getByText(/^Week 1 · Tue, Feb 3$/).count()) === 1 && (await page.getByText(/^Week 2 · Tue, Feb 10$/).count()) === 1, "week 1 is on the new date and week 2 is still a week later");
card = await openReschedule(1);
ok((await card.locator("[data-shift-preview]", { hasText: /is on Tue, Feb 3, 2026 now/ }).count()) === 1, "the form now shows week 1 on the new date");
await card.locator('input[name="date"]').fill("2026-02-04");
await card.locator('input[name="date"]').fill("2026-02-03");
await card.getByRole("button", { name: "Move all weeks" }).click();
await page.waitForSelector("text=/already on that date/", { timeout: 10000 });
ok(true, "moving to the date it is already on is refused with a clear message");
// Any other week: it and every week after it move together.
await page.reload({ waitUntil: "networkidle" });
card = await openReschedule(3);
ok((await card.locator('input[name="date"]').inputValue()) === "2026-02-17", "week 3's form shows week 3's own date");
await card.locator('input[name="date"]').fill("2026-02-24");
ok((await card.locator("[data-shift-preview]", { hasText: /Week 3 would move from Tue, Feb 17, 2026 to Tue, Feb 24, 2026, and the \d+ weeks? after it move with it: every one moves 7 days later/ }).count()) === 1, "the preview says week 3 and the weeks after it move a week later");
await card.getByRole("button", { name: "Change date" }).click();
await page.waitForSelector("text=/Week 3 is now on 2026-02-24, and the \\d+ weeks? after it moved 7 days later/", { timeout: 10000 });
await page.reload({ waitUntil: "networkidle" });
ok((await page.getByText(/^Week 2 · Tue, Feb 10$/).count()) === 1 && (await page.getByText(/^Week 3 · Tue, Feb 24$/).count()) === 1 && (await page.getByText(/^Week 4 · Tue, Mar 3$/).count()) === 1, "week 2 stayed put, and week 3 and the weeks after it moved a week later");
// Only one week.
card = await openReschedule(4);
await card.getByLabel("Only this week").check();
await card.locator('input[name="date"]').fill("2026-03-04");
ok((await card.locator("[data-shift-preview]", { hasText: /Week 4 would move from .* to Wed, Mar 4, 2026. The other weeks stay where they are/ }).count()) === 1, "the preview says only week 4 moves");
await card.getByRole("button", { name: "Change date" }).click();
await page.waitForSelector("text=Week 4 is now on 2026-03-04.", { timeout: 10000 });
await page.reload({ waitUntil: "networkidle" });
ok((await page.getByText(/^Week 4 · Wed, Mar 4$/).count()) === 1 && (await page.getByText(/^Week 5 · Tue, Mar 10$/).count()) === 1, "only week 4 moved: week 5 is where it was");
// "Only this week" on week 2 moves just that one.
card = await openReschedule(2);
await card.getByLabel("Only this week").check();
await card.locator('input[name="date"]').fill("2026-02-11");
await card.getByRole("button", { name: "Change date" }).click();
await page.waitForSelector("text=Week 2 is now on 2026-02-11.", { timeout: 10000 });
await page.reload({ waitUntil: "networkidle" });
ok((await page.getByText(/^Week 2 · Wed, Feb 11$/).count()) === 1 && (await page.getByText(/^Week 3 · Tue, Feb 24$/).count()) === 1, "only week 2 moved");
// Status is a plain control in the same place.
card = await openReschedule(2);
await card.locator("#s2").selectOption("postponed");
await card.getByRole("button", { name: "Save status" }).click();
await page.waitForSelector("text=Week 2 updated.", { timeout: 10000 });
await page.reload({ waitUntil: "networkidle" });
ok((await weekCard(2).getByText("POSTPONED", { exact: true }).count()) === 1, "a week can be marked postponed");
card = await openReschedule(2);
await card.locator("#s2").selectOption("scheduled");
await card.getByRole("button", { name: "Save status" }).click();
await page.waitForSelector("text=Week 2 updated.", { timeout: 10000 });

console.log("\n== commissioner navigation ==");
const nav = page.getByRole("navigation", { name: "Commissioner sections" });
ok((await nav.getByRole("link", { name: "Schedule" }).getAttribute("aria-current")) === "page", "the current page is highlighted");
ok((await nav.getByRole("link", { name: "Scores" }).count()) === 1 && (await nav.getByRole("link", { name: "Season" }).isVisible()) === false, "four main tabs; the rest are tucked away until More is opened");
await nav.getByRole("button", { name: "More" }).click();
ok((await nav.getByRole("link", { name: "Change history" }).isVisible()) && (await nav.getByRole("link", { name: "Data" }).isVisible()), "More lists Data and Change history");
await Promise.all([page.waitForURL(/\/admin\/settings/), nav.getByRole("link", { name: "Settings" }).click()]);
ok(/More/.test(await nav.getByRole("button", { name: /More/ }).innerText()) && (await nav.getByRole("button", { name: /More/ }).getAttribute("data-active")) === "true", "More is highlighted when the current page is inside it");

await page.goto(`${L}/admin/roster`, { waitUntil: "networkidle" });
for (const [i, n] of ["Alex Rivera", "Sam Chen", "Jordan Blake", "Taylor Nguyen", "Casey Morgan", "Riley Patel", "Jamie Okafor", "Morgan Reyes"].entries()) {
  await page.fill("#bname", n);
  await page.fill("#bavg", String(150 + i));
  await page.getByRole("button", { name: "Add bowler to this season" }).click();
  await page.waitForSelector(`text=${n}`);
}

const drawWeek = async (week) => {
  await page.goto(`${L}/admin/schedule`, { waitUntil: "networkidle" });
  await page.getByLabel("Week", { exact: true }).selectOption(String(week));
  await page.getByRole("button", { name: `Draw week ${week} partners` }).click();
  const reveal = page.locator("dialog.draw-dialog[open]");
  await reveal.waitFor({ timeout: 10000 });
  await reveal.getByRole("button", { name: /Skip to the end/ }).click();
  await reveal.getByRole("button", { name: "Done" }).click();
};
const bowlWeek = async (week, score) => {
  await page.goto(`${L}/admin/scores?week=${week}`, { waitUntil: "networkidle" });
  const sections = page.locator("section").filter({ has: page.locator("input.score-input") });
  const count = await sections.count();
  for (let s = 0; s < count; s++) {
    const inputs = sections.nth(s).locator("input.score-input:not([disabled])");
    await inputs.first().click();
    for (let i = 0; i < (await inputs.count()); i++) await page.keyboard.type(String(score));
  }
  await page.getByRole("button", { name: /Save all drafts/ }).click();
  await page.waitForSelector("text=saved as draft", { timeout: 10000 });
  await page.reload({ waitUntil: "networkidle" });
  for (let s = 0; s < count; s++) {
    await sections.nth(s).getByRole("button", { name: /Preview & finalize/ }).click();
    await page.waitForSelector("text=Impact on standings", { timeout: 10000 });
    await page.getByRole("button", { name: "Finalize result" }).click();
    await page.waitForSelector("text=Finalized. Standings are updated.", { timeout: 10000 });
    await page.reload({ waitUntil: "networkidle" });
  }
  return count;
};

console.log("\n== week 1: scratch, counts toward averages only ==");
await drawWeek(1);
await page.goto(`${L}/admin/schedule`, { waitUntil: "networkidle" });
ok((await page.locator("text=HANDICAP WEEK").count()) > 0, "the schedule marks week 1 as a handicap week");
await page.goto(`${L}/admin/scores?week=1`, { waitUntil: "networkidle" });
ok((await page.locator("text=Handicap-setting week.").count()) > 0, "score entry explains it's a handicap-setting week");
ok((await page.locator("text=hdcp").count()) === 0, "no handicap is shown or applied in week 1");
const n1 = await bowlWeek(1, 200);
ok(n1 === 2, "both matches of week 1 were entered and finalized");

await page.goto(`${L}/standings`, { waitUntil: "networkidle" });
ok((await page.locator("text=Handicap-setting weeks").count()) > 0 && (await page.locator("text=Standings start after the handicap-setting weeks").count()) > 0, "standings explain that week 1 doesn't count and haven't started");
ok((await page.locator("table.tbl").count()) === 0, "there are no standings rows yet");
await page.goto(`${L}/season/2026/week/1`, { waitUntil: "networkidle" });
ok((await page.locator("text=HANDICAP WEEK").count()) > 0 && (await page.locator("text=Handicap-setting week: these scores count toward averages").count()) > 0, "the week page labels the results as a handicap week");
ok((await page.locator("text=/\\d+ pts?\\b/").count()) === 0 && (await page.locator("text=/^(Won|Lost|Tied)$/").count()) === 0, "no points and no Won/Lost labels appear on the week page");
ok((await page.locator("text=Standings after week 1").count()) === 0, "no 'standings after week 1' card");
const mu1 = await page.locator(`a[href*="/matchup/"]`).first().getAttribute("href");
await page.goto(`${BASE}${mu1}`, { waitUntil: "networkidle" });
ok((await page.locator("div.font-semibold", { hasText: /^Points$/ }).count()) === 0 && (await page.locator("text=/\\d+ pts?\\b/").count()) === 0, "the matchup page shows the scores but no points");
const sc = await page.request.get(`${BASE}${mu1}/scorecard`);
ok(sc.status() === 200 && /image\/png/.test(sc.headers()["content-type"] ?? ""), "the scorecard image still renders for a handicap-week matchup");
await page.goto(`${L}/bowlers`, { waitUntil: "networkidle" });
ok((await page.locator("td", { hasText: /^200\.0$/ }).count()) >= 8, "every bowler has a 200 average from week 1");

console.log("\n== the weekly sheet after a handicap week ==");
await page.goto(`${L}/sheet?week=2`, { waitUntil: "networkidle" });
ok((await page.getByRole("heading", { name: "Week 2 sheet" }).count()) === 1, "the sheet for week 2 opens");
ok((await page.getByText("Handicap week: bowled scratch, no points or winners.").count()) === 1, "last week is labelled a handicap week, with no points or winners");
ok((await page.getByRole("columnheader", { name: "Pts", exact: true }).count()) === 0 && (await page.locator("text=/\\d+ ?W$/").count()) === 0, "the handicap week's results have no points column or winner");
ok((await page.getByText("Standings start after the handicap weeks").count()) === 1, "the sheet explains the standings haven't started");
ok((await page.getByText("Partners and matchups are drawn at the start of the night.").count()) === 1, "this week's matchups say they are drawn on the night");
const avgTable = page.getByRole("table", { name: /average and handicap going into the week/ });
ok((await avgTable.locator("td", { hasText: /^200\.0$/ }).count()) === 8 && (await avgTable.getByRole("columnheader", { name: "Hdcp" }).count()) === 1, "all 8 bowlers list a 200 average and a handicap for week 2");
await page.goto(`${L}/sheet?week=1`, { waitUntil: "networkidle" });
ok((await page.getByText("Handicap week.", { exact: false }).count()) > 0 && (await page.getByRole("columnheader", { name: "Hdcp" }).count()) === 0, "the week 1 sheet says it is a handicap week and lists no handicaps");
ok((await page.getByText("No results yet. This is the first night of the season.").count()) === 1, "the week 1 sheet has no last-week results yet");

console.log("\n== week 2: handicaps from week 1 apply, and points count ==");
await drawWeek(2);
await page.goto(`${L}/admin/scores?week=2`, { waitUntil: "networkidle" });
ok((await page.locator("text=Handicap-setting week.").count()) === 0, "week 2 isn't a handicap-setting week");
ok((await page.locator("text=hdcp").count()) > 0, "week 2 shows handicaps");
await bowlWeek(2, 190);
await page.goto(`${L}/standings`, { waitUntil: "networkidle" });
ok((await page.locator("table.tbl").first().locator("tbody tr").count()) === 8, "standings list the 8 bowlers once a counted week is final");
const points = await Promise.all([...(await page.locator("table.tbl").first().locator("tbody tr").all())].map(async (r) => Number((await r.locator("td").nth(2).innerText()).trim())));
ok(points.every((p) => p >= 0 && p <= 7) && points.some((p) => p > 0), `only week 2's points are there, 7 at most (${points.join(",")})`);
ok((await page.locator("text=Handicap-setting weeks").count()) > 0, "the standings still say week 1 wasn't counted");

console.log("\n== the weekly sheet once points count ==");
await page.goto(`${L}/sheet?week=3`, { waitUntil: "networkidle" });
ok((await page.getByRole("heading", { name: "Week 3 sheet" }).count()) === 1, "the sheet for week 3 opens");
ok((await page.getByRole("columnheader", { name: "Pts", exact: true }).count()) > 0, "last week's results show points");
ok((await page.getByRole("heading", { name: "Standings entering week 3" }).count()) === 1 && (await page.locator("table.tbl").first().locator("tbody tr").count()) === 8, "the standings list all 8 bowlers");
ok((await page.getByText(/This week · Week 3 matchups/).count()) === 1, "this week's matchups section is there");
await page.emulateMedia({ media: "print" });
ok((await page.locator("header.no-print").first().isVisible()) === false && (await page.getByRole("button", { name: /Print or save as PDF/ }).isVisible()) === false, "the site header and print button are hidden when printing");
await page.emulateMedia({ media: "screen" });
await page.goto(`${L}/season/2026/week/2`, { waitUntil: "networkidle" });
ok((await page.getByRole("link", { name: "Week 2 sheet" }).count()) === 1, "the week page links to its sheet");

console.log("\n== the sheet as a PDF (a phone saved to the Home Screen can't print) ==");
const pdf = await page.request.get(`${L}/sheet/pdf?week=3`);
const pdfBody = await pdf.body();
ok(pdf.status() === 200 && /application\/pdf/.test(pdf.headers()["content-type"] ?? "") && pdfBody.subarray(0, 5).toString() === "%PDF-" && pdfBody.length > 3000, "the sheet downloads as a real PDF");
ok(/private/.test(pdf.headers()["cache-control"] ?? "") && /no-store/.test(pdf.headers()["cache-control"] ?? ""), "the PDF is never kept in a shared cache");
ok((await page.request.get(`${L}/sheet/pdf?week=99`)).status() === 200, "an unknown week falls back to the current week instead of failing");
const stranger = await browser.newContext();
const strangerRes = await stranger.request.get(`${L}/sheet/pdf?week=3`, { maxRedirects: 0 });
ok(strangerRes.status() !== 200, `someone who isn't signed in can't get a private league's PDF (${strangerRes.status()})`);
await stranger.close();
await page.goto(`${L}/sheet?week=3`, { waitUntil: "networkidle" });
ok((await page.getByRole("button", { name: "Print", exact: true }).count()) === 1 && (await page.getByRole("link", { name: "Open PDF" }).first().getAttribute("href")) === `/l/${slug}/sheet/pdf?week=3`, "a desktop browser gets Print and an Open PDF link");
// An iPhone Home Screen app: it can share a file but window.print() does nothing, so Print is hidden and Share hands over the PDF.
const phoneApp = await browser.newContext({ viewport: { width: 390, height: 844 }, storageState: await ctx.storageState() });
await phoneApp.addInitScript(() => {
  window.__shared = null;
  Object.defineProperty(navigator, "standalone", { value: true, configurable: true });
  navigator.canShare = (d) => !!d && Array.isArray(d.files) && d.files.length > 0 && d.files.every((f) => f.type === "application/pdf");
  navigator.share = async (d) => { window.__shared = { count: d.files.length, name: d.files[0].name, type: d.files[0].type, size: d.files[0].size, title: d.title }; };
});
const pa = await phoneApp.newPage();
await pa.goto(`${L}/sheet?week=3`, { waitUntil: "networkidle" });
await pa.getByRole("button", { name: "Share or save PDF" }).waitFor({ timeout: 10000 });
ok((await pa.getByRole("button", { name: "Print", exact: true }).count()) === 0, "the Home Screen app doesn't show a Print button that can't work");
await pa.getByRole("button", { name: "Share or save PDF" }).click();
const shared = await pa.evaluate(() => window.__shared);
ok(!!shared && shared.count === 1 && shared.type === "application/pdf" && shared.name === `${slug}-week-3-sheet.pdf` && shared.size > 3000 && /Week 3 sheet/.test(shared.title), `Share hands the PDF to the share sheet (${shared ? shared.name + ", " + shared.size + " bytes" : "nothing shared"})`);
await phoneApp.close();

console.log("\n== accessibility ==");
const problems = [];
let checked = 0;
for (const theme of ["dark", "light"]) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", storageState: await ctx.storageState() });
  if (theme === "light") await c.addInitScript(() => localStorage.setItem("sweeper-theme", "light"));
  const p = await c.newPage();
  for (const u of ["/standings", "/schedule", "/season/2026/week/1", "/timeline", "/admin/scores?week=1", "/sheet?week=2", "/sheet?week=3", "/admin/schedule", "/admin/settings?section=rules"]) {
    await p.goto(`${L}${u}`, { waitUntil: "networkidle" });
    await p.waitForTimeout(200);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (over > 1) problems.push(`${theme} ${u}: sideways scroll of ${over}px`);
    await p.addScriptTag({ content: AXE });
    const res = await p.evaluate(() => window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"] }, resultTypes: ["violations"] }));
    checked++;
    for (const v of res.violations) for (const n of v.nodes.slice(0, 3)) problems.push(`${theme} ${u} — ${v.id} (${v.impact}): ${n.target.join(" ")}`);
  }
  await c.close();
}
ok(problems.length === 0, `no accessibility or overflow problems on ${checked} page checks${problems.length ? ":\n    " + problems.slice(0, 12).join("\n    ") : ""}`);
ok(errors.length === 0, `no console or page errors${errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""}`);
await browser.close();
console.log(fails.length ? `\n${fails.length} FAILURE(S)` : "\nALL OK");
process.exit(fails.length ? 1 : 0);
