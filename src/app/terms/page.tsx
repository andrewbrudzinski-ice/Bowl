import { Contact, LegalPage } from "@/components/legal-page";

export const metadata = { title: "Terms", description: "The ground rules for using Sweeper." };

export default function Terms() {
  return (
    <LegalPage title="Terms of use" updated="December 2026">
      <p>By creating an account or using Sweeper you agree to these simple terms.</p>
      <h2>Using the site</h2>
      <ul>
        <li>Give accurate information and keep your password to yourself. You are responsible for what happens under your account.</li>
        <li>Use Sweeper for bowling leagues and their members. Don&apos;t try to break it, overload it, or get into leagues or accounts that aren&apos;t yours.</li>
        <li>Don&apos;t post anything unlawful, abusive or misleading, and only add other people&apos;s names and scores where you have the standing to (for example, as their league&apos;s organizer).</li>
      </ul>
      <h2>Leagues and commissioners</h2>
      <p>Commissioners run their leagues: they decide the rules, enter and correct scores, and manage members. Sweeper calculates standings from what is entered, so a result is only as accurate as the scores behind it. Disputes about a league&apos;s results are settled by that league, not by Sweeper.</p>
      <h2>Your content</h2>
      <p>You keep ownership of what you add. You allow Sweeper to store and display it to the people your league chooses, so the site can work.</p>
      <h2>No guarantees</h2>
      <p>Sweeper is provided as is, free of charge unless stated otherwise. We try to keep it running and your data safe, but we can&apos;t promise it will always be available or error-free, and we&apos;re not liable for lost data or missed games. Commissioners can download a full backup of their league at any time and are encouraged to.</p>
      <h2>Ending things</h2>
      <p>You can stop using the site whenever you like. We may suspend accounts that break these terms. See the <a href="/privacy">privacy page</a> for what happens to your data.</p>
      <h2>Changes and contact</h2>
      <p>We may update these terms; the date above will change when we do. Questions: <Contact />.</p>
    </LegalPage>
  );
}
