import { Contact, LegalPage } from "@/components/legal-page";

export const metadata = { title: "Privacy", description: "What Sweeper stores about you and what it does with it." };

export default function Privacy() {
  return (
    <LegalPage title="Privacy" updated="December 2026">
      <p>Sweeper is a website for running bowling leagues. This page says, in plain words, what it stores about you and why.</p>
      <h2>What we store</h2>
      <ul>
        <li><b>Your account:</b> your name, your email address, and a scrambled (hashed) version of your password. We never store the password itself.</li>
        <li><b>League information:</b> bowler names, team and partner pairings, scores, averages, handicaps, schedules, standings, announcements and the league&apos;s change history. Commissioners and league members add this, not us.</li>
        <li><b>Your settings:</b> notification choices, theme, and which leagues you belong to.</li>
        <li><b>Basic server logs:</b> technical events such as errors. They do not include your password or the contents of your league.</li>
      </ul>
      <h2>Who can see it</h2>
      <p>Each league decides who sees it: <b>private</b> leagues are visible only to people invited to them, and <b>public</b> leagues can be viewed by anyone with the link, including names, scores and standings. Commissioners can see their members&apos; names and emails. Search engines are asked not to list league pages.</p>
      <h2>Cookies</h2>
      <p>One cookie keeps you signed in, and one remembers light or dark mode. We do not use advertising or tracking cookies and we do not run analytics.</p>
      <h2>Services that help run the site</h2>
      <ul>
        <li>A hosting provider and a database provider store and serve the site&apos;s data.</li>
        <li>An email service sends password-reset and notification emails, if the site has email turned on.</li>
      </ul>
      <p>They handle data only to provide the service. We do not sell your information or share it for advertising.</p>
      <h2>Keeping and deleting your data</h2>
      <p>League history is kept so seasons and records stay accurate. You can change your name and email in your account settings. To have your account removed or your personal details erased from a league, contact <Contact />. We&apos;ll respond within a reasonable time. A league&apos;s past scores may be kept under a neutral name so standings stay correct.</p>
      <h2>Children</h2>
      <p>Sweeper is meant for league members, and for young bowlers only through a parent or league organizer. Please do not create an account for a child without a parent&apos;s permission.</p>
      <h2>Changes and questions</h2>
      <p>If this page changes in an important way, the date above changes. Questions: <Contact />.</p>
    </LegalPage>
  );
}
