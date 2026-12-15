"use client";

import { useActionState, useEffect, useRef } from "react";
import { formatPrice, PRICE_UNIT_LABEL, PRICE_UNITS, type InquiryDto, type PriceUnit } from "@desiconnect/contracts";
import { sendInquiryMessage } from "@/app/actions/engagement";
import { initialState } from "@/lib/action-state-client";
import { relativeTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import { FormMessage, SubmitButton } from "./forms";
import { Field, Input, Select, Textarea } from "./ui";

/** The conversation on a request: the business's first reply, then every follow-up, as chat bubbles. */
export function InquiryThread({ inquiry, viewer }: { inquiry: InquiryDto; viewer: "customer" | "provider" }) {
  const items = [
    ...(inquiry.providerResponse ? [{ id: "first", fromProvider: true, body: inquiry.providerResponse, createdAt: inquiry.respondedAt ?? inquiry.createdAt, amountCents: null, priceUnit: null }] : []),
    ...inquiry.messages,
  ];
  if (!items.length) return null;
  return (
    <ol className="mt-3 space-y-2" aria-label="Messages">
      {items.map((m) => {
        const mine = (viewer === "provider") === m.fromProvider;
        return (
          <li key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
            <div className={cn("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm", mine ? "rounded-br-md bg-peacock text-white" : "rounded-bl-md bg-leaf-soft text-ink")}>
              <p className={cn("text-xs font-semibold", mine ? "text-white/80" : "text-ink-2")}>
                {mine ? "You" : m.fromProvider ? "Business" : "Customer"} · {relativeTime(m.createdAt)}
              </p>
              {m.amountCents !== null ? (
                <p className={cn("mt-1 font-display text-xl font-bold", mine ? "text-white" : "text-peacock-2")}>
                  Price: {formatPrice(m.amountCents, m.priceUnit as PriceUnit)}
                </p>
              ) : null}
              <p className="mt-0.5 whitespace-pre-line">{m.body}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function InquiryMessageForm({ inquiryId, placeholder, allowPrice = false }: { inquiryId: string; placeholder?: string; allowPrice?: boolean }) {
  const [state, action] = useActionState(sendInquiryMessage, initialState);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="mt-3 space-y-2">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <label htmlFor={`msg-${inquiryId}`} className="sr-only">Write a message</label>
      <Textarea id={`msg-${inquiryId}`} name="body" rows={2} maxLength={2000} required placeholder={placeholder ?? "Write a message…"} defaultValue={state.ok ? "" : state.values?.body} />
      {allowPrice ? (
        <div className="grid grid-cols-2 gap-2">
          <Field label="Price in $ (optional)" htmlFor={`amt-${inquiryId}`} error={state.fieldErrors?.amount}>
            <Input id={`amt-${inquiryId}`} name="amount" type="number" inputMode="decimal" min="0" step="0.01" placeholder="450" defaultValue={state.ok ? "" : state.values?.amount} />
          </Field>
          <Field label="Charged" htmlFor={`unit-${inquiryId}`}>
            <Select id={`unit-${inquiryId}`} name="priceUnit" defaultValue={state.values?.priceUnit ?? "TOTAL"}>
              {PRICE_UNITS.map((u) => <option key={u} value={u}>{PRICE_UNIT_LABEL[u]}</option>)}
            </Select>
          </Field>
        </div>
      ) : null}
      <p className="text-xs text-ink-2">Phone numbers and emails are hidden automatically. Replies go through 1StopDesi.</p>
      <FormMessage state={state} />
      <SubmitButton variant="secondary" pendingText="Sending…">{allowPrice ? "Send" : "Send message"}</SubmitButton>
    </form>
  );
}
