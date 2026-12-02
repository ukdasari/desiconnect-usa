import type { Metadata } from "next";
import Link from "next/link";
import { verifyEmailLink } from "@/app/actions/auth";
import { Alert } from "@/components/ui";
import { SubmitButton } from "@/components/forms";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

/**
 * Landing page for emailed sign-in links. The link is only used when the person presses Continue, so mail
 * scanners that open links in advance can't use it up.
 */
export default async function EmailLinkPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <div className="container-page max-w-md py-16">
      <div className="space-y-5 rounded-3xl border border-line bg-surface p-6 text-center md:p-8">
        {typeof token === "string" && token.length >= 20 ? (
          <>
            <h1 className="text-3xl font-bold md:text-4xl">Continue to 1StopDesi</h1>
            <p className="text-ink-2">Press the button to finish signing in on this device.</p>
            <form action={verifyEmailLink}>
              <input type="hidden" name="token" value={token} />
              <SubmitButton pendingText="Signing you in…" className="w-full">Continue</SubmitButton>
            </form>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-bold md:text-4xl">This link isn&rsquo;t complete</h1>
            <Alert tone="warning">Open the link straight from the email, or ask for a new one.</Alert>
            <Link href="/login#email-link" className="font-semibold underline">Get a new sign-in link</Link>
          </>
        )}
      </div>
    </div>
  );
}
