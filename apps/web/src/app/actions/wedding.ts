"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";
import { fromError, formValues, type ActionState } from "@/lib/action-state";

export async function saveWeddingServices(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const services = fd.getAll("services").filter((v): v is string => typeof v === "string");
  try {
    await api("/providers/me", { method: "PATCH", body: { services } });
  } catch (err) {
    return fromError(err, formValues(fd));
  }
  revalidatePath("/provider/services");
  revalidatePath("/event-management");
  return { ok: true, message: services.length ? `Saved. Your business now shows under ${services.length} wedding & event categor${services.length === 1 ? "y" : "ies"}.` : "Saved. You're not listed under any wedding services." };
}
