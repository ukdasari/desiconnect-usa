import { createHmac, timingSafeEqual } from "node:crypto";

/** Minimal Stripe REST client: only what Checkout needs, no SDK. */
export async function createCheckoutSession(secretKey: string, input: {
  amountCents: number;
  quantity?: number;
  name: string;
  description?: string;
  successUrl: string;
  cancelUrl: string;
  email: string;
  paymentId: string;
}): Promise<{ id: string; url: string }> {
  const form = new URLSearchParams({
    mode: "payment",
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    customer_email: input.email,
    client_reference_id: input.paymentId,
    "metadata[paymentId]": input.paymentId,
    "payment_intent_data[metadata][paymentId]": input.paymentId,
    "line_items[0][quantity]": String(input.quantity ?? 1),
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": String(input.amountCents),
    "line_items[0][price_data][product_data][name]": input.name.slice(0, 250),
    expires_at: String(Math.floor(Date.now() / 1000) + 60 * 60),
  });
  if (input.description) form.set("line_items[0][price_data][product_data][description]", input.description.slice(0, 500));
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { authorization: `Bearer ${secretKey}`, "content-type": "application/x-www-form-urlencoded", "idempotency-key": input.paymentId },
    body: form,
    signal: AbortSignal.timeout(15_000),
  });
  const body = (await res.json()) as { id?: string; url?: string; error?: { message?: string } };
  if (!res.ok || !body.id || !body.url) throw new Error(`Stripe checkout failed (${res.status}): ${body.error?.message ?? "unknown"}`);
  return { id: body.id, url: body.url };
}

/**
 * Verifies a Stripe-Signature header ("t=...,v1=...") against the raw request body, with a 5-minute tolerance.
 * See https://docs.stripe.com/webhooks#verify-manually
 */
export function verifyStripeSignature(rawBody: Buffer, header: string | undefined, secret: string, toleranceSec = 300): boolean {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=") as [string, string]).filter((kv) => kv.length === 2));
  const t = Number(parts.t);
  const signatures = header.split(",").filter((kv) => kv.startsWith("v1=")).map((kv) => kv.slice(3));
  if (!t || !signatures.length || Math.abs(Date.now() / 1000 - t) > toleranceSec) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${rawBody.toString("utf8")}`).digest("hex");
  return signatures.some((sig) => sig.length === expected.length && timingSafeEqual(Buffer.from(sig), Buffer.from(expected)));
}

/** Builds a valid signature header (tests and local tools). */
export function signStripePayload(payload: string, secret: string, t = Math.floor(Date.now() / 1000)): string {
  return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex")}`;
}
