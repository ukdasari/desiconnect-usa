"use client";

import { useActionState } from "react";
import { CONTACT_TOPICS } from "@desiconnect/contracts";
import { sendContactMessage } from "@/app/actions/contact";
import { initialState } from "@/lib/action-state-client";
import { FormMessage, SubmitButton } from "./forms";
import { Field, Input, Select, Textarea } from "./ui";

export function ContactForm({ defaults, topic, message }: { defaults?: { name?: string | null; email?: string | null; phone?: string | null }; topic?: string; message?: string }) {
  const [state, action] = useActionState(sendContactMessage, initialState);
  if (state.ok) return <FormMessage state={state} />;
  const v = state.values ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Your name" htmlFor="c-name" required error={state.fieldErrors?.name}>
          <Input id="c-name" name="name" autoComplete="name" required minLength={2} defaultValue={v.name ?? defaults?.name ?? ""} aria-invalid={state.fieldErrors?.name ? true : undefined} />
        </Field>
        <Field label="Email" htmlFor="c-email" required error={state.fieldErrors?.email}>
          <Input id="c-email" name="email" type="email" autoComplete="email" required defaultValue={v.email ?? defaults?.email ?? ""} aria-invalid={state.fieldErrors?.email ? true : undefined} />
        </Field>
        <Field label="Phone (optional)" htmlFor="c-phone" error={state.fieldErrors?.phone}>
          <Input id="c-phone" name="phone" type="tel" autoComplete="tel" defaultValue={v.phone ?? defaults?.phone ?? ""} />
        </Field>
        <Field label="What's it about?" htmlFor="c-topic" required error={state.fieldErrors?.topic}>
          <Select id="c-topic" name="topic" required defaultValue={v.topic ?? (topic && topic in CONTACT_TOPICS ? topic : "")}>
            <option value="" disabled>Choose a topic</option>
            {Object.entries(CONTACT_TOPICS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Message" htmlFor="c-message" required hint="10 to 2,000 characters." error={state.fieldErrors?.message}>
        <Textarea id="c-message" name="message" required minLength={10} maxLength={2000} rows={6} defaultValue={v.message ?? message ?? ""} aria-invalid={state.fieldErrors?.message ? true : undefined} />
      </Field>
      {/* Honeypot for bots: hidden from people and screen readers. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
        <label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <p className="text-xs text-ink-2">We use your details only to reply to this message.</p>
      <SubmitButton pendingText="Sending…">Send message</SubmitButton>
    </form>
  );
}
