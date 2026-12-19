"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clearSession, setSession } from "@/lib/session";
import { api } from "@/lib/api";
import { fromError, formValues, list, str, type ActionState } from "@/lib/action-state";

export async function updateProfile(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await api("/me", {
      method: "PATCH",
      body: {
        name: str(fd, "name"),
        phone: str(fd, "phone") ?? "",
        city: str(fd, "city") ?? "",
        state: str(fd, "state"),
        zipCode: str(fd, "zipCode") ?? "",
        preferredLanguages: list(fd, "preferredLanguages"),
        smsOptIn: fd.get("smsOptIn") === "on",
      },
    });
  } catch (err) {
    return fromError(err, formValues(fd));
  }
  revalidatePath("/account", "layout");
  return { ok: true, message: fd.get("smsOptIn") === "on" ? "Profile saved. We'll text you confirmations and updates." : "Profile saved." };
}

export async function changePassword(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const newPassword = typeof fd.get("newPassword") === "string" ? (fd.get("newPassword") as string) : "";
  if (newPassword !== fd.get("confirmPassword")) {
    return { ok: false, message: "The two new passwords don't match.", fieldErrors: { confirmPassword: ["Doesn't match"] } };
  }
  try {
    const res = await api<{ token?: string; expiresAt?: string }>("/me/password", { method: "POST", body: { currentPassword: fd.get("currentPassword") ?? "", newPassword } });
    // Changing the password signs out every other device; keep this browser signed in with the new session.
    if (res.data.token && res.data.expiresAt) await setSession(res.data.token, res.data.expiresAt);
  } catch (err) {
    return fromError(err);
  }
  revalidatePath("/account", "layout");
  return { ok: true, message: "Password saved. You've been signed out on your other devices." };
}

export async function signOutOtherDevices(_prev: ActionState): Promise<ActionState> {
  try {
    const res = await api<{ token: string; expiresAt: string }>("/me/sessions/revoke", { method: "POST" });
    await setSession(res.data.token, res.data.expiresAt);
  } catch (err) {
    return fromError(err);
  }
  return { ok: true, message: "Done. You're signed out on every other phone and computer." };
}

export async function deleteAiHistory(_prev: ActionState): Promise<ActionState> {
  try {
    const res = await api<{ deletedConversations: number }>("/me/ai-history", { method: "DELETE" });
    return { ok: true, message: `Deleted ${res.data.deletedConversations} conversation(s).` };
  } catch (err) {
    return fromError(err);
  }
}

export async function markNotificationsRead() {
  await api("/me/notifications/read-all", { method: "POST" });
  revalidatePath("/account");
}

/** Deletes the account (the API removes personal data), then signs out on this device. */
export async function deleteAccount(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    await api("/me", { method: "DELETE", body: { confirm: str(fd, "confirm") ?? "" } });
  } catch (err) {
    return fromError(err, formValues(fd));
  }
  await clearSession();
  redirect("/goodbye");
}

/** Block a business: hides its listings from this member and stops its messages. */
export async function blockProvider(fd: FormData) {
  const listingId = str(fd, "listingId");
  const providerId = str(fd, "providerId");
  if (!listingId && !providerId) return;
  await api("/me/blocks", { method: "POST", body: listingId ? { listingId } : { providerId } });
  revalidatePath("/", "layout");
  redirect("/account/profile?blocked=1#blocked");
}

export async function unblockProvider(fd: FormData) {
  const id = str(fd, "id");
  if (!id) return;
  await api(`/me/blocks/${encodeURIComponent(id)}`, { method: "DELETE" });
  revalidatePath("/", "layout");
  const back = str(fd, "back");
  if (back?.startsWith("/listings/")) redirect(back);
}
