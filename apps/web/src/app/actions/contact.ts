"use server";

import { api } from "@/lib/api";
import { fromError, formValues, str, type ActionState } from "@/lib/action-state";

export async function sendContactMessage(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const res = await api<{ reference: string }>("/contact", {
      method: "POST",
      body: {
        name: str(fd, "name") ?? "",
        email: str(fd, "email") ?? "",
        phone: str(fd, "phone") ?? "",
        topic: str(fd, "topic") ?? "",
        message: str(fd, "message") ?? "",
        website: str(fd, "website"),
      },
    });
    return { ok: true, message: `Thanks! Your message is on its way. Your reference is ${res.data.reference}; we've emailed you a copy and usually reply within 2 business days.` };
  } catch (err) {
    return fromError(err, formValues(fd));
  }
}

export async function setContactStatus(fd: FormData) {
  const id = str(fd, "id");
  const status = str(fd, "status");
  if (!id || (status !== "NEW" && status !== "RESOLVED")) return;
  await api(`/admin/contact-messages/${id}`, { method: "PATCH", body: { status } });
  const { revalidatePath } = await import("next/cache");
  revalidatePath("/admin/messages");
}
