"use client";

import { useActionState } from "react";
import { saveWhatsapp } from "@/app/actions/whatsapp";
import { initialState } from "@/lib/action-state-client";
import { FormMessage, SubmitButton } from "./forms";
import { Checkbox, Field, Input } from "./ui";

export function WhatsappSettingsForm({ current, businessPhone }: { current: string | null; businessPhone: string | null }) {
  const [state, action] = useActionState(saveWhatsapp, initialState);
  const value = state.values?.whatsapp ?? current ?? businessPhone ?? "";
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <Checkbox
        name="enabled"
        defaultChecked={state.values ? state.values.enabled === "on" : !!current}
        label={<span className="font-semibold">Show a &ldquo;Chat on WhatsApp&rdquo; button on my listings</span>}
      />
      <Field label="WhatsApp number" htmlFor="wa-number" hint="Include the country code if it isn't a US number, for example +91 98765 43210." error={state.fieldErrors?.whatsapp}>
        <Input id="wa-number" name="whatsapp" type="tel" defaultValue={value} className="max-w-xs" />
      </Field>
      <SubmitButton pendingText="Saving…">Save</SubmitButton>
    </form>
  );
}
