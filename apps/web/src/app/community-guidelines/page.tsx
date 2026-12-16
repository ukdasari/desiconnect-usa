import type { Metadata } from "next";
import Link from "next/link";
import { EQUAL_EMPLOYMENT_NOTICE, FAIR_HOUSING_NOTICE } from "@desiconnect/contracts";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Community guidelines",
  description: "What you can post on 1StopDesi, how reviews work, and what “Verified” means.",
};

export default function CommunityGuidelinesPage() {
  return (
    <LegalPage title="Community guidelines">
      <p>
        1StopDesi works when people can trust what they read. These rules apply to every listing, event, job, rental, review and message. Breaking them
        can get content removed or an account closed.
      </p>

      <h2>Housing: fair housing rules</h2>
      <p>{FAIR_HOUSING_NOTICE}</p>
      <p>&ldquo;Vegetarian kitchen&rdquo;, &ldquo;no smoking&rdquo; and &ldquo;Telugu and Hindi spoken&rdquo; are fine. &ldquo;Telugu families only&rdquo; is not.</p>

      <h2>Jobs: equal opportunity</h2>
      <p>{EQUAL_EMPLOYMENT_NOTICE}</p>
      <p>
        &ldquo;Must be authorized to work in the U.S.&rdquo; and &ldquo;Hindi speaking a plus&rdquo; are fine when the job needs them. &ldquo;Indians only&rdquo;,
        &ldquo;H-1B only&rdquo; or &ldquo;female candidates preferred&rdquo; are not.
      </p>

      <h2>Immigration and legal help</h2>
      <p>
        Only licensed attorneys can list under Immigration and Lawyers, and we check each attorney&apos;s bar admission before their listings go live.
        Visa and passport services may help with forms, photos, OCI and courier, but may not give immigration legal advice. Only an attorney or a
        Department of Justice accredited representative may do that.
      </p>

      <h2>Reviews</h2>
      <ul>
        <li>Review only businesses you actually used. One review per person per business.</li>
        <li>Businesses may not write reviews of themselves or competitors, or ask family, friends or staff to, unless the connection is clearly stated.</li>
        <li>Businesses may not offer discounts, gifts or money in exchange for a review, and may not ask only happy customers to review.</li>
        <li>We don&apos;t remove or hide reviews because they&apos;re negative, and businesses can&apos;t pay to remove them. We remove reviews only when they break these rules, such as fake reviews, personal attacks, private information or hate speech.</li>
        <li>We never write reviews ourselves or copy them from other sites.</li>
      </ul>

      <h2>What &ldquo;Verified&rdquo; means</h2>
      <p>
        &ldquo;Verified&rdquo; means our team reviewed the business license, professional license or bar admission the business gave us. It isn&apos;t an
        endorsement or a guarantee of their work. Check licenses yourself with the issuing state for anything important.
      </p>

      <h2>Kids and family</h2>
      <p>
        1StopDesi doesn&apos;t run background checks on nannies, tutors, coaches or daycare staff, and doesn&apos;t inspect programs. Ask for references, check
        state licenses, and consider a background check before anyone cares for your child.
      </p>

      <h2>Not allowed anywhere</h2>
      <ul>
        <li>Fake listings, listings for a business you don&apos;t run, or misleading prices and claims.</li>
        <li>Hate speech, harassment, caste or religious slurs, threats, sexual content, or anything illegal.</li>
        <li>Spam, scams, pyramid schemes, and asking people to pay or share personal information outside 1StopDesi in a suspicious way.</li>
        <li>Photos, logos or text you don&apos;t have the right to use (see our <Link href="/dmca">copyright policy</Link>).</li>
      </ul>

      <h2>Report something</h2>
      <p>
        Use <strong>Report</strong> on any listing or review. To fix or remove a business listing, see{" "}
        <Link href="/business-removal">Correct or remove a listing</Link>. In an emergency, call 911.
      </p>
    </LegalPage>
  );
}
