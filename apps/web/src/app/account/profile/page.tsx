import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountNav } from "@/components/account-nav";
import { DeleteAccount, DeleteAiHistory, PasswordForm, SignOutEverywhere, ProfileForm } from "@/components/profile-forms";
import { PageHeader } from "@/components/ui";
import type { BlockedProviderDto } from "@desiconnect/contracts";
import { unblockProvider } from "@/app/actions/profile";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { AUTH_MODE } from "@/lib/oidc";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Profile & security" };

export default async function ProfilePage() {
  const me = await getMe();
  if (!me) redirect("/login?next=/account/profile");
  const blocks = await api<BlockedProviderDto[]>("/me/blocks").then((r) => r.data).catch(() => [] as BlockedProviderDto[]);
  return (
    <div className="container-page py-10">
      <PageHeader title="Profile & security" description={me.email} />
      <AccountNav current="/account/profile" />
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section id="profile" aria-labelledby="profile-h" className="rounded-3xl border border-line bg-surface p-6">
          <h2 id="profile-h" className="text-xl font-bold">Profile</h2>
          <p className="mt-1 text-sm text-ink-2">Your phone and location are shared only with providers you send a request to.</p>
          <div className="mt-4"><ProfileForm me={me} /></div>
        </section>
        <div className="space-y-6">
          {AUTH_MODE === "local" ? (
            <section id="password" aria-labelledby="password-h" className="rounded-3xl border border-line bg-surface p-6">
              <h2 id="password-h" className="text-xl font-bold">Password</h2>
              <div className="mt-4"><PasswordForm hasPassword={me.hasPassword} /></div>
              <div className="mt-6 border-t border-line pt-5"><SignOutEverywhere /></div>
            </section>
          ) : null}
          <section id="privacy" aria-labelledby="privacy-h" className="rounded-3xl border border-line bg-surface p-6">
            <h2 id="privacy-h" className="text-xl font-bold">Privacy</h2>
            <p className="mt-2 text-sm text-ink-2">Your contact details are shared only with providers you send a request or application to. Desi AI conversations are saved to your account until you delete them.</p>
            <div className="mt-4"><DeleteAiHistory /></div>
          </section>
          <section id="blocked" aria-labelledby="blocked-h" className="rounded-3xl border border-line bg-surface p-6">
            <h2 id="blocked-h" className="text-xl font-bold">Blocked businesses and listings</h2>
            {blocks.length ? (
              <ul className="mt-3 divide-y divide-line">
                {blocks.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-semibold">{b.businessName}</p>
                      <p className="text-sm text-ink-2">{b.kind === "listing" ? "Listing" : "Business"} · blocked {formatDate(b.blockedAt)}</p>
                    </div>
                    <form action={unblockProvider}>
                      <input type="hidden" name="id" value={b.id} />
                      <button className="text-sm font-semibold underline">Unblock</button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-ink-2">None. To block a business, open one of its listings and choose Block this business. Blocked businesses don&rsquo;t appear in your results and can&rsquo;t message you.</p>
            )}
          </section>
          <section id="delete-account" aria-labelledby="delete-h" className="rounded-3xl border border-kumkum/40 bg-surface p-6">
            <h2 id="delete-h" className="text-xl font-bold">Delete your account</h2>
            <p className="mt-2 text-sm text-ink-2">
              This permanently deletes your profile, requests, job applications and resumes, RSVPs, saved listings, notifications and
              Desi AI history, and signs you out. If you run a business here, its profile and listings are taken down. This can&apos;t be undone.
            </p>
            <div className="mt-4"><DeleteAccount /></div>
          </section>
        </div>
      </div>
    </div>
  );
}
