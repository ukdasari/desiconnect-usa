"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, register, requestEmailLink } from "@/app/actions/auth";
import { initialState } from "@/lib/action-state-client";
import { FormMessage, SubmitButton } from "./forms";
import { Checkbox, Field, Input } from "./ui";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(login, initialState);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <FormMessage state={state} />
      <Field label="Email" htmlFor="login-email" error={state.fieldErrors?.email}>
        <Input id="login-email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} />
      </Field>
      <Field label="Password" htmlFor="login-password" error={state.fieldErrors?.password}>
        <Input id="login-password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <SubmitButton pendingText="Signing in…" className="w-full">Sign in</SubmitButton>
      <p className="text-center text-sm text-ink-2">
        Forgot your password? <a href="#email-link" className="font-semibold text-ink underline">Email me a sign-in link</a>
      </p>
      <p className="text-center text-sm text-ink-2">
        New here? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-ink underline">Create an account</Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [state, action] = useActionState(register, initialState);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <FormMessage state={state} />
      <Field label="Your name" htmlFor="reg-name" error={state.fieldErrors?.name}>
        <Input id="reg-name" name="name" autoComplete="name" required minLength={2} defaultValue={state.values?.name} aria-invalid={state.fieldErrors?.name ? true : undefined} />
      </Field>
      <Field label="Email" htmlFor="reg-email" error={state.fieldErrors?.email}>
        <Input id="reg-email" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} aria-invalid={state.fieldErrors?.email ? true : undefined} />
      </Field>
      <Field label="Password" htmlFor="reg-password" hint="At least 8 characters." error={state.fieldErrors?.password}>
        <Input id="reg-password" name="password" type="password" autoComplete="new-password" required minLength={8} aria-invalid={state.fieldErrors?.password ? true : undefined} />
      </Field>
      <Checkbox name="terms" required label="I agree to the Terms of Use and Privacy Policy." />
      <SubmitButton pendingText="Creating account…" className="w-full">Create account</SubmitButton>
      <p className="text-center text-sm text-ink-2">
        Already have an account? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-ink underline">Sign in</Link>
      </p>
    </form>
  );
}

/** Passwordless sign-in. Also the way back in after a forgotten password, and a quick way to create an account. */
export function EmailLinkForm({ next, title = "Sign in with an email link", intro }: { next?: string; title?: string; intro?: string }) {
  const [state, action] = useActionState(requestEmailLink, initialState);
  return (
    <section id="email-link" className="space-y-4">
      <div>
        <h2 id="email-link-h" className="font-display text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-ink-2">{intro ?? "No password needed. We'll email you a link that signs you in, or creates your free account if you're new."}</p>
      </div>
      <FormMessage state={state} />
      {state.ok ? null : (
        <form action={action} className="space-y-4">
          <input type="hidden" name="next" value={next ?? ""} />
          <Field label="Send the link to" htmlFor="link-email" error={state.fieldErrors?.email}>
            <Input id="link-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required defaultValue={state.values?.email} />
          </Field>
          <SubmitButton variant="secondary" pendingText="Sending…" className="w-full">Email me a sign-in link</SubmitButton>
        </form>
      )}
    </section>
  );
}
