import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, supportEmail } from "@/components/legal-page";

export const metadata: Metadata = { title: "Copyright (DMCA) policy" };

export default function DmcaPage() {
  const email = supportEmail();
  return (
    <LegalPage title="Copyright (DMCA) policy">
      <p>
        1StopDesi respects copyright. Businesses and members post their own photos, logos and text, and we remove material that someone posted without
        the right to do so. We follow the notice-and-takedown process of the U.S. Digital Millennium Copyright Act (17 U.S.C. &sect; 512).
      </p>

      <h2>Designated agent</h2>
      <p>
        Send copyright notices to our designated agent: 1StopDesi, Attn: Copyright Agent, <a href={`mailto:${email}`}>{email}</a>, or use the{" "}
        <Link href="/contact?topic=copyright">contact form</Link> and choose &ldquo;Copyright (DMCA) notice&rdquo;.
      </p>

      <h2>What a notice must include</h2>
      <ul>
        <li>Your physical or electronic signature, as the copyright owner or someone authorized to act for them.</li>
        <li>The work you say is being infringed (for example, the original photo or its link).</li>
        <li>The link to each page on 1StopDesi where the material appears, so we can find it.</li>
        <li>Your name, address, phone number and email address.</li>
        <li>A statement that you believe in good faith that the use isn&apos;t authorized by the owner, its agent or the law.</li>
        <li>A statement, under penalty of perjury, that the information in your notice is accurate and that you are the owner or authorized to act for the owner.</li>
      </ul>
      <p>We remove or disable the material promptly once we receive a complete notice, and we tell the person who posted it.</p>

      <h2>Counter-notice</h2>
      <p>
        If your material was removed and you believe that was a mistake or misidentification, you can send a counter-notice to the same address with:
        your signature; the material that was removed and where it appeared; a statement under penalty of perjury that you believe in good faith it was
        removed by mistake or misidentification; and your name, address and phone number, with your consent to the jurisdiction of the federal court
        for your district (or, outside the U.S., any district where 1StopDesi may be found) and to accept service from the person who sent the notice.
        Unless they tell us within 10 to 14 business days that they&apos;ve filed a court action, we may restore the material.
      </p>

      <h2>Repeat infringers</h2>
      <p>We close the accounts of members and businesses who repeatedly post material they don&apos;t have the rights to.</p>

      <h2>Not a copyright matter?</h2>
      <p>
        To fix or remove a business listing, use <Link href="/business-removal">Correct or remove a listing</Link>. To report a fake listing, scam
        or harmful content, use Report on that page.
      </p>
    </LegalPage>
  );
}
