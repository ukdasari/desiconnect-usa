"use client";

import { useActionState } from "react";
import { LANGUAGES, US_STATES, type MeDto } from "@desiconnect/contracts";
import { changePassword, deleteAccount, deleteAiHistory, signOutOtherDevices, updateProfile } from "@/app/actions/profile";
import { initialState } from "@/lib/action-state-client";
import { FormMessage, SubmitButton } from "./forms";
import { Checkbox, Field, Input, Select } from "./ui";

export function ProfileForm({ me }: { me: MeDto }) {
  const [state, action] = useActionState(updateProfile, initialState);
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="p-name" error={state.fieldErrors?.name}>
          <Input id="p-name" name="name" defaultValue={me.name ?? ""} autoComplete="name" />
        </Field>
        <Field label="Mobile phone" htmlFor="p-phone" hint="US numbers, e.g. (214) 555-0123." error={state.fieldErrors?.phone}>
          <Input id="p-phone" name="phone" type="tel" defaultValue={state.values?.phone ?? me.phone ?? ""} autoComplete="tel" />
        </Field>
        <Field label="City" htmlFor="p-city" hint="Used as your default search location." error={state.fieldErrors?.city}>
          <Input id="p-city" name="city" defaultValue={me.city ?? ""} autoComplete="address-level2" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="State" htmlFor="p-state">
            <Select id="p-state" name="state" defaultValue={me.state ?? ""}>
              <option value="">Select</option>
              {US_STATES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
            </Select>
          </Field>
          <Field label="ZIP" htmlFor="p-zip" error={state.fieldErrors?.zipCode}>
            <Input id="p-zip" name="zipCode" inputMode="numeric" maxLength={5} defaultValue={me.zipCode ?? ""} autoComplete="postal-code" />
          </Field>
        </div>
      </div>
      <fieldset>
        <legend className="text-sm font-semibold">Languages you&rsquo;re comfortable with</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {LANGUAGES.map((l) => (
            <label key={l} className="cursor-pointer rounded-full border border-line px-3 py-1.5 text-sm has-[:checked]:border-peacock-2 has-[:checked]:bg-peacock-soft">
              <input type="checkbox" name="preferredLanguages" value={l} defaultChecked={me.preferredLanguages.includes(l)} className="sr-only" />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="rounded-2xl border border-line p-4">
        <legend className="px-1 text-sm font-semibold">Text messages</legend>
        <Checkbox
          name="smsOptIn"
          defaultChecked={me.smsOptIn}
          label={
            <>
              <span className="font-semibold">Text me confirmations and updates</span>
              <span className="block text-ink-2">
                Replies to your requests, RSVP confirmations and application updates, sent to the mobile number above. A few messages a
                month at most. Message and data rates may apply. Reply STOP to unsubscribe or HELP for help. Alerts about new listings
                stay email-only.
              </span>
            </>
          }
        />
      </fieldset>
      <SubmitButton pendingText="Saving…">Save profile</SubmitButton>
    </form>
  );
}

/** Set a first password (accounts made by email link or Google/Facebook/X) or change it. */
export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, action] = useActionState(changePassword, initialState);
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      {hasPassword ? (
        <Field
          label="Current password"
          htmlFor="pw-current"
          hint="Forgot it? Sign out, choose “Email me a sign-in link”, then come back here within 15 minutes and leave this empty."
          error={state.fieldErrors?.currentPassword}
        >
          <Input id="pw-current" name="currentPassword" type="password" autoComplete="current-password" />
        </Field>
      ) : (
        <p className="text-sm text-ink-2">You sign in with an email link or a social account. Add a password if you&rsquo;d also like to sign in with one.</p>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={hasPassword ? "New password" : "Password"} htmlFor="pw-new" hint="At least 8 characters. Avoid common passwords like password123." error={state.fieldErrors?.newPassword}>
          <Input id="pw-new" name="newPassword" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
        <Field label="Type it again" htmlFor="pw-confirm" error={state.fieldErrors?.confirmPassword}>
          <Input id="pw-confirm" name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
      </div>
      <SubmitButton variant="secondary" pendingText="Saving…">{hasPassword ? "Change password" : "Set password"}</SubmitButton>
    </form>
  );
}

/** Ends every session except this browser's: lost phone, shared computer, or a password you think leaked. */
export function SignOutEverywhere() {
  const [state, action] = useActionState(signOutOtherDevices, initialState);
  return (
    <form action={action} className="space-y-3">
      <FormMessage state={state} />
      <p className="text-sm text-ink-2">Signed in on a shared computer or lost a phone? This signs you out everywhere except here.</p>
      <SubmitButton variant="secondary" pendingText="Signing out…">Sign out of all other devices</SubmitButton>
    </form>
  );
}

export function DeleteAiHistory() {
  const [state, action] = useActionState(deleteAiHistory, initialState);
  return (
    <form action={action} className="space-y-3">
      <FormMessage state={state} />
      <SubmitButton variant="secondary" pendingText="Deleting…">Delete Desi AI history</SubmitButton>
    </form>
  );
}

export function DeleteAccount() {
  const [state, action] = useActionState(deleteAccount, initialState);
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <Field label="Type DELETE to confirm" htmlFor="del-confirm" error={state.fieldErrors?.confirm}>
        <Input id="del-confirm" name="confirm" autoComplete="off" autoCapitalize="characters" spellCheck={false} className="max-w-xs" required pattern="DELETE" />
      </Field>
      <SubmitButton variant="danger" pendingText="Deleting your account…">Delete my account</SubmitButton>
    </form>
  );
}
