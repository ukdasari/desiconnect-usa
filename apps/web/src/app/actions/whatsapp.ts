"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";
import { fromError, formValues, str, type ActionState } from "@/lib/action-state";

/** Turns the "Chat on WhatsApp" button on (with a number) or off (empty). */
export async function saveWhatsapp(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const on = fd.get("enabled") === "on";
  const number = on ? (str(fd, "whatsapp") ?? "") : "";
  if (on && !number) return { ok: false, message: "Enter your WhatsApp number, or turn the button off.", values: formValues(fd) };
  try {
    await api("/providers/me", { method: "PATCH", body: { whatsapp: number } });
  } catch (err) {
    return fromError(err, formValues(fd));
  }
  revalidatePath("/provider/whatsapp");
  return { ok: true, message: on ? "Saved. Your listings now show a Chat on WhatsApp button." : "Saved. The WhatsApp button is off." };
}
