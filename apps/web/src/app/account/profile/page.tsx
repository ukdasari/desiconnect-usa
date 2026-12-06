import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountNav } from "@/components/account-nav";
import { DeleteAccount, DeleteAiHistory, PasswordForm, ProfileForm } from "@/components/profile-forms";
import { PageHeader } from "@/components/ui";
import { AUTH_MODE } from "@/lib/oidc";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "Profile & security" };

export default async function ProfilePage() {
  const me = await getMe();
  if (!me) redirect("/login?next=/account/profile");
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
            </section>
          ) : null}
          <section id="privacy" aria-labelledby="privacy-h" className="rounded-3xl border border-line bg-surface p-6">
            <h2 id="privacy-h" className="text-xl font-bold">Privacy</h2>
            <p className="mt-2 text-sm text-ink-2">Your contact details are shared only with providers you send a request or application to. Desi AI conversations are saved to your account until you delete them.</p>
            <div className="mt-4"><DeleteAiHistory /></div>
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
