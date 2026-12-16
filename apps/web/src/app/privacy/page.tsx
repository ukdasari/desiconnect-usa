import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, supportEmail } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  const email = supportEmail();
  return (
    <LegalPage title="Privacy policy">
      <p>
        1StopDesi (&ldquo;1StopDesi&rdquo;, &ldquo;we&rdquo;) runs a community directory and marketplace for Indians and South Asians in
        the United States. This policy explains what we collect, why, and the choices you have.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Account details:</strong> your name and email address, and optionally your phone number, city, state and ZIP code.</li>
        <li>
          <strong>Sign-in:</strong> if you register with a password, we store only a one-way hash of it. If you continue with Google, Facebook or X,
          we receive your name, email address and an account ID from that service. We don&apos;t receive your password there, and we don&apos;t
          post anything on your behalf.
        </li>
        <li><strong>What you do on 1StopDesi:</strong> requests you send to providers, job applications and the resumes you upload, event RSVPs, saved listings, alerts, reviews, reports and Desi AI conversations.</li>
        <li><strong>Businesses:</strong> business profile details, listings, and license or credential documents you upload for verification.</li>
        <li><strong>Technical data:</strong> IP address and basic request logs, used for security, rate limiting and fixing problems. We count page views, contact taps and shares on each listing, without linking them to you, so businesses can see how their listing is doing. If site analytics is switched on, it measures visits in aggregate.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To run your account and the features you use, such as delivering your request to a provider or your application to an employer.</li>
        <li>To send the notifications and alerts you choose (in the app, by email or by phone notification).</li>
        <li>To keep 1StopDesi safe: moderating listings and reviews, verifying businesses, and preventing abuse.</li>
      </ul>
      <p>
        We don&apos;t sell your personal information, including sensitive information such as your precise location, and we don&apos;t use it for
        third-party advertising or share it with data brokers.
      </p>
      <ul>
        <li><strong>Location:</strong> if you allow it, we use your device&apos;s location only to show what&apos;s near you. We don&apos;t store a history of where you&apos;ve been.</li>
        <li><strong>Text messages:</strong> we text you only if you turn on text alerts or ask for a code. Message and data rates may apply. Reply STOP to stop or HELP for help at any time.</li>
        <li><strong>Desi AI:</strong> your questions are sent to an AI model provider to answer them and aren&apos;t used to train its models.</li>
      </ul>

      <h2>When we share it</h2>
      <ul>
        <li><strong>With a provider or employer, only when you contact them.</strong> Your contact details go to them only when you send a request, apply or RSVP.</li>
        <li><strong>With service providers that run 1StopDesi for us:</strong> cloud hosting and storage (Google Cloud), email delivery, phone notifications and, if you use Desi AI, an AI model provider. They may use the data only to provide their service to us.</li>
        <li><strong>When the law requires it,</strong> or to protect people from harm.</li>
      </ul>

      <h2>Your choices</h2>
      <ul>
        <li>Edit your details on your <Link href="/account/profile">Profile &amp; security page</Link>.</li>
        <li>Turn alert emails and phone notifications on or off on the <Link href="/account/alerts">Alerts page</Link>. Every alert email has an unsubscribe link.</li>
        <li>Delete your Desi AI history from your account page.</li>
        <li>Delete your account at any time. See <Link href="/data-deletion">how to delete your data</Link>.</li>
      </ul>

      <h2>Keeping it safe</h2>
      <p>
        Data is stored in the United States on Google Cloud, encrypted in transit and at rest. Uploaded documents are kept in private storage that
        only 1StopDesi can access. Backups are kept for 14 days.
      </p>

      <h2>Children</h2>
      <p>
        1StopDesi is for adults (18 and over). We don&apos;t knowingly collect information from children under 13, and we delete it if we learn we
        have. Parents can contact us to have a child&apos;s information removed.
      </p>

      <h2>Your rights</h2>
      <p>
        Depending on where you live (for example Texas, New Jersey or California), you can ask to see, correct, download or delete your personal
        information, and to opt out of any sale or targeted advertising (we do neither). Email us and we&apos;ll respond within 45 days. If we turn down a
        request, you can appeal by replying to our answer.
      </p>

      <h2>Changes and contact</h2>
      <p>
        We&apos;ll post any changes here and update the date above. Questions or requests: <a href={`mailto:${email}`}>{email}</a>.
      </p>
    </LegalPage>
  );
}
