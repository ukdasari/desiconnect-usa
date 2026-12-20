"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { fromError, formValues, str, type ActionState } from "@/lib/action-state";
import { getToken } from "@/lib/session";
import { safeNext } from "@/lib/safe-next";

const on = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";

export async function saveRentalSettings(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await api("/provider/rentals/settings", {
      method: "PUT",
      body: {
        rentalsEnabled: on(fd, "rentalsEnabled"),
        pickup: on(fd, "pickup"),
        delivery: on(fd, "delivery"),
        deliveryFee: str(fd, "deliveryFee") ?? "",
        minimumOrder: str(fd, "minimumOrder") ?? "",
        leadDays: Number(str(fd, "leadDays") ?? 2),
        pickupArea: str(fd, "pickupArea") ?? "",
        notes: str(fd, "notes") ?? "",
      },
    });
  } catch (err) {
    return fromError(err, formValues(fd));
  }
  revalidatePath("/provider/rentals");
  revalidatePath("/rentals");
  return { ok: true, message: on(fd, "rentalsEnabled") ? "Saved. Your shop is open." : "Saved. Your shop is closed to customers." };
}

export async function saveRentalItem(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  const form = new FormData();
  for (const k of ["name", "description", "category", "pricePerDay", "deposit", "quantity"]) form.set(k, str(fd, k) ?? "");
  form.set("active", on(fd, "active") ? "true" : "false");
  const photo = fd.get("photo");
  if (photo instanceof File && photo.size) form.set("photo", photo, photo.name);
  try {
    await api(id ? `/provider/rentals/items/${id}` : "/provider/rentals/items", { method: id ? "PATCH" : "POST", formData: form });
  } catch (err) {
    return fromError(err, formValues(fd));
  }
  revalidatePath("/provider/rentals");
  return { ok: true, message: id ? "Item saved." : "Item added. Add another, or build a package below." };
}

export async function deleteRentalItem(fd: FormData) {
  const id = str(fd, "id");
  if (id) await api(`/provider/rentals/items/${id}`, { method: "DELETE" }).catch(() => undefined);
  revalidatePath("/provider/rentals");
}

export async function saveRentalPackage(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  const items = [...fd.entries()]
    .filter(([k, v]) => k.startsWith("qty-") && typeof v === "string" && Number(v) > 0)
    .map(([k, v]) => ({ itemId: k.slice(4), quantity: Number(v) }));
  try {
    await api(id ? `/provider/rentals/packages/${id}` : "/provider/rentals/packages", {
      method: id ? "PUT" : "POST",
      body: { name: str(fd, "name") ?? "", description: str(fd, "description") ?? "", pricePerDay: str(fd, "pricePerDay") ?? "", items, active: id ? on(fd, "active") : true },
    });
  } catch (err) {
    return fromError(err, formValues(fd));
  }
  revalidatePath("/provider/rentals");
  return { ok: true, message: id ? "Package saved." : "Package added." };
}

export async function deleteRentalPackage(fd: FormData) {
  const id = str(fd, "id");
  if (id) await api(`/provider/rentals/packages/${id}`, { method: "DELETE" }).catch(() => undefined);
  revalidatePath("/provider/rentals");
}

export async function sendRentalRequest(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const back = safeNext(str(fd, "back"), "/rentals");
  if (!(await getToken())) redirect(`/login?next=${encodeURIComponent(back)}`);
  const lines = [...fd.entries()]
    .filter(([k, v]) => /^(item|pkg)-/.test(k) && typeof v === "string" && Number(v) > 0)
    .map(([k, v]) => (k.startsWith("item-") ? { itemId: k.slice(5), quantity: Number(v) } : { packageId: k.slice(4), quantity: Number(v) }));
  if (!lines.length) return { ok: false, message: "Add at least one item or package.", values: formValues(fd) };
  try {
    await api("/rentals/requests", {
      method: "POST",
      body: {
        providerId: str(fd, "providerId"),
        startDate: str(fd, "startDate") ?? "",
        endDate: str(fd, "endDate") ?? str(fd, "startDate") ?? "",
        fulfillment: str(fd, "fulfillment") ?? "PICKUP",
        address: str(fd, "address") ?? "",
        eventType: str(fd, "eventType") ?? "",
        notes: str(fd, "notes") ?? "",
        phone: str(fd, "phone") ?? "",
        lines,
      },
    });
  } catch (err) {
    return fromError(err, formValues(fd));
  }
  revalidatePath("/account/rentals");
  redirect("/account/rentals?sent=1");
}

export async function setRentalStatus(fd: FormData) {
  const id = str(fd, "id");
  const status = str(fd, "status");
  const back = safeNext(str(fd, "back"), "/account/rentals").split("?")[0]!;
  if (!id || !status) return;
  let error: string | null = null;
  try {
    await api(`/rental-requests/${id}`, { method: "PATCH", body: { status, note: str(fd, "note") ?? "" } });
  } catch (err) {
    error = err instanceof ApiError ? err.message : "Something went wrong. Try again.";
  }
  revalidatePath("/provider/rentals/requests");
  revalidatePath("/account/rentals");
  redirect(error ? `${back}?error=${encodeURIComponent(error)}` : `${back}?done=${status.toLowerCase()}`);
}
