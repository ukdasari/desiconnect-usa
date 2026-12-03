"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { CheckoutDto } from "@desiconnect/contracts";
import { api, ApiError } from "@/lib/api";
import { fromError, formValues, str, type ActionState } from "@/lib/action-state";
import { getToken } from "@/lib/session";

/** Starts a checkout and sends the person to Stripe (or the test checkout in development). */
async function go(path: string, body: unknown, back: string): Promise<ActionState> {
  if (!(await getToken())) redirect(`/login?next=${encodeURIComponent(back)}`);
  let url: string;
  try {
    url = (await api<CheckoutDto>(path, { method: "POST", body })).data.url;
  } catch (err) {
    return err instanceof ApiError ? fromError(err) : { ok: false, message: "We couldn't start the payment. Please try again." };
  }
  redirect(url);
}

export async function featureListing(_prev: ActionState, fd: FormData) {
  return go("/payments/featured", { listingId: str(fd, "listingId"), days: Number(str(fd, "days") ?? 30) }, `/provider/listings/${str(fd, "listingId")}`);
}

export async function buyTickets(_prev: ActionState, fd: FormData) {
  return go("/payments/tickets", { listingId: str(fd, "listingId"), quantity: Number(str(fd, "quantity") ?? 1) }, str(fd, "back") ?? "/events");
}

export async function payPartnerAd(fd: FormData) {
  await go(`/partner-ads/${str(fd, "id")}/checkout`, {}, "/provider/partner");
}

export async function createPartnerAd(_prev: ActionState, fd: FormData): Promise<ActionState> {
  if (!(await getToken())) redirect("/login?next=/provider/partner");
  let id: string;
  try {
    const form = new FormData();
    for (const k of ["name", "url", "tileColor", "months", "market"]) form.set(k, str(fd, k) ?? "");
    const logo = fd.get("logo");
    if (logo instanceof File && logo.size) form.set("logo", logo, logo.name);
    id = (await api<{ id: string }>("/partner-ads", { method: "POST", formData: form })).data.id;
  } catch (err) {
    return fromError(err, formValues(fd));
  }
  return go(`/partner-ads/${id}/checkout`, {}, "/provider/partner");
}

export async function finishTestCheckout(fd: FormData) {
  const id = str(fd, "payment");
  const result = str(fd, "result") === "paid" ? "paid" : "cancelled";
  await api(`/payments/${id}/test-complete`, { method: "POST", body: { result } });
  revalidatePath("/", "layout");
  redirect(`/checkout/done?payment=${id}`);
}

export async function reviewPartnerAd(fd: FormData) {
  await api(`/admin/partner-ads/${str(fd, "id")}`, { method: "PATCH", body: { decision: str(fd, "decision"), note: str(fd, "note") ?? "" } });
  revalidatePath("/admin/partners");
  revalidatePath("/", "layout");
}
