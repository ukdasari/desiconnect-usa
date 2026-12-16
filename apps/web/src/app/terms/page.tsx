import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, supportEmail } from "@/components/legal-page";

export const metadata: Metadata = { title: "Terms of service" };

export default function TermsPage() {
  const email = supportEmail();
  return (
    <LegalPage title="Terms of service">
      <p>By creating an account or using 1StopDesi, you agree to these terms. If you don&apos;t agree, please don&apos;t use 1StopDesi.</p>

      <h2>What 1StopDesi is</h2>
      <p>
        1StopDesi is a directory and marketplace that connects people with businesses, events, jobs and housing. We aren&apos;t a party to
        anything you arrange with a provider, employer or landlord, and we don&apos;t guarantee them. &ldquo;Verified&rdquo; means we reviewed the
        documents a business gave us. It isn&apos;t an endorsement.
      </p>
      <p>1StopDesi doesn&apos;t give legal, immigration, tax, insurance or medical advice. Desi AI answers are general information and can be wrong, so check anything important with a qualified professional.</p>

      <h2>Your account</h2>
      <ul>
        <li>You must be at least 18 years old.</li>
        <li>Give accurate information, keep your sign-in secure, and tell us if you think someone else has used your account.</li>
        <li>If you sign in with Google, Facebook or X, that service&apos;s terms also apply to your use of it.</li>
      </ul>

      <h2>What you post</h2>
      <ul>
        <li>You&apos;re responsible for listings, reviews, messages and files you post, and you must have the right to post them.</li>
        <li>No false, misleading, discriminatory, hateful, sexual, illegal or spam content, and no listings for businesses you don&apos;t run.</li>
        <li>
          Housing and job listings must follow fair housing and equal employment laws: they can&apos;t limit who may apply by race, religion, national
          origin, caste, sex, disability, family status, age, or citizenship or visa status. We block listings with wording like this.
        </li>
        <li>Reviews must describe your own real experience. Fake, paid-for or undisclosed insider reviews aren&apos;t allowed. See our <Link href="/community-guidelines">community guidelines</Link>.</li>
        <li>
          You let us display, store and moderate what you post so 1StopDesi can work. We may remove content or suspend accounts that break these
          terms.
        </li>
      </ul>

      <h2>Businesses</h2>
      <p>
        Businesses must hold the licenses their work requires and keep their listings accurate. Claims of directory listings are checked before
        approval. A business can lose its listings for misrepresenting itself.
      </p>
      <ul>
        <li>Only licensed attorneys may list under Immigration and Lawyers. Their bar admission is checked before their listings go live.</li>
        <li>Visa and passport services may help with paperwork but may not give immigration legal advice.</li>
        <li>Businesses may not offer anything in exchange for reviews, or review themselves or competitors.</li>
        <li>
          Some listings were added from public information. A business can claim, correct or remove its listing at any time:{" "}
          <Link href="/business-removal">correct or remove a listing</Link>.
        </li>
      </ul>

      <h2>Safety</h2>
      <p>
        1StopDesi doesn&apos;t run background checks on nannies, tutors, coaches or other providers, and doesn&apos;t inspect daycares or programs. You&apos;re
        responsible for checking references and licenses before you hire anyone.
      </p>

      <h2>Copyright</h2>
      <p>Post only photos and text you have the right to use. We respond to copyright notices under our <Link href="/dmca">copyright (DMCA) policy</Link> and close the accounts of repeat infringers.</p>

      <h2>Mobile apps</h2>
      <p>
        If you use our iPhone or Android app, Apple&apos;s or Google&apos;s app store terms also apply. We may use the age range your app store shares with us
        to confirm you&apos;re old enough to use 1StopDesi.
      </p>

      <h2>Limits on liability</h2>
      <p>
        1StopDesi is provided &ldquo;as is&rdquo;. To the extent the law allows, we aren&apos;t liable for indirect or consequential losses, or for
        what providers, employers, landlords or other members do.
      </p>

      <h2>Ending your account</h2>
      <p>You can delete your account at any time (see <Link href="/data-deletion">how to delete your data</Link>). We may close accounts that break these terms.</p>

      <h2>Changes and contact</h2>
      <p>
        We may update these terms and will post changes here. These terms are governed by the laws of the State of Texas. Questions:{" "}
        <a href={`mailto:${email}`}>{email}</a>.
      </p>
    </LegalPage>
  );
}
