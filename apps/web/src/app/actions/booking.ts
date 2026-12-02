"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { WEEKDAYS } from "@desiconnect/contracts";
import { api } from "@/lib/api";
import { fromError, formValues, str, type ActionState } from "@/lib/action-state";
import { getToken } from "@/lib/session";

export async function saveBookingSettings(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const hours = Object.fromEntries(
    WEEKDAYS.map((d) => [d, fd.get(`${d}-on`) === "on" ? { open: str(fd, `${d}-open`) ?? "", close: str(fd, `${d}-close`) ?? "" } : null]),
  );
  try {
    await api("/provider/booking", { method: "PUT", body: { bookingEnabled: fd.get("bookingEnabled") === "on", slotMinutes: Number(str(fd, "slotMinutes") ?? 30), hours } });
  } catch (err) {
    return fromError(err, formValues(fd));
  }
  revalidatePath("/provider/booking");
  return { ok: true, message: fd.get("bookingEnabled") === "on" ? "Saved. Customers can now book times on your listings." : "Saved. Online booking is off." };
}

export async function bookAppointment(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const back = str(fd, "back") ?? "/";
  if (!(await getToken())) redirect(`/login?next=${encodeURIComponent(back)}`);
  if (!str(fd, "startsAt")) return { ok: false, message: "Pick a time first.", fieldErrors: { startsAt: ["Pick a time"] } };
  try {
    await api("/appointments", { method: "POST", body: { listingId: str(fd, "listingId"), startsAt: str(fd, "startsAt"), notes: str(fd, "notes") ?? "", phone: str(fd, "phone") ?? "" } });
  } catch (err) {
    return fromError(err, formValues(fd));
  }
  revalidatePath(back);
  revalidatePath("/account");
  return { ok: true, message: "Booking requested. The business will confirm it, and we'll email you when they do." };
}

export async function setAppointmentStatus(fd: FormData) {
  const id = str(fd, "id");
  const status = str(fd, "status");
  if (!id || !status) return;
  await api(`/appointments/${id}`, { method: "PATCH", body: { status } });
  revalidatePath("/provider/appointments");
  revalidatePath("/account");
}
