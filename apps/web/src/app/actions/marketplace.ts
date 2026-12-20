"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { fromError, formValues, str, type ActionState } from "@/lib/action-state";
import { getToken } from "@/lib/session";

const FIELDS = ["title", "description", "category", "condition", "price", "market", "area"] as const;
const on = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";

async function signedIn(back: string) {
  if (!(await getToken())) redirect(`/login?next=${encodeURIComponent(back)}`);
}

export async function savePost(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "id");
  await signedIn(id ? `/marketplace/${id}/edit` : "/marketplace/new");
  const form = new FormData();
  for (const k of FIELDS) form.set(k, str(fd, k) ?? "");
  form.set("free", on(fd, "free") ? "true" : "false");
  form.set("negotiable", on(fd, "negotiable") ? "true" : "false");
  form.set("pickupOnly", on(fd, "delivers") ? "false" : "true");
  const remove = fd.getAll("removePhotoIds").filter((v): v is string => typeof v === "string");
  if (remove.length) form.set("removePhotoIds", remove.join(","));
  for (const f of fd.getAll("photos")) if (f instanceof File && f.size) form.append("photos", f, f.name);
  let postId: string;
  try {
    const res = await api<{ id: string }>(id ? `/marketplace/posts/${id}` : "/marketplace/posts", { method: id ? "PATCH" : "POST", formData: form });
    postId = res.data.id;
  } catch (err) {
    return fromError(err, formValues(fd));
  }
  revalidatePath("/marketplace");
  revalidatePath("/account/marketplace");
  redirect(`/marketplace/${postId}?${id ? "saved" : "posted"}=1`);
}

export async function setPostStatus(fd: FormData) {
  const id = str(fd, "id");
  const status = str(fd, "status");
  if (!id) return;
  if (status === "DELETE") await api(`/marketplace/posts/${id}`, { method: "DELETE" }).catch(() => undefined);
  else if (status === "SOLD" || status === "ACTIVE") await api(`/marketplace/posts/${id}/status`, { method: "PUT", body: { status } }).catch(() => undefined);
  revalidatePath("/marketplace");
  revalidatePath("/account/marketplace");
  revalidatePath(`/marketplace/${id}`);
  if (status === "DELETE") redirect("/account/marketplace?deleted=1");
}

export async function contactSeller(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const postId = str(fd, "postId") ?? "";
  await signedIn(`/marketplace/${postId}`);
  let threadId: string;
  try {
    threadId = (await api<{ threadId: string }>(`/marketplace/posts/${postId}/messages`, { method: "POST", body: { body: str(fd, "body") ?? "" } })).data.threadId;
  } catch (err) {
    return fromError(err, formValues(fd));
  }
  redirect(`/account/messages/${threadId}`);
}

export async function replyInThread(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "threadId") ?? "";
  try {
    await api(`/me/marketplace/threads/${id}/messages`, { method: "POST", body: { body: str(fd, "body") ?? "" } });
  } catch (err) {
    if (err instanceof ApiError) return fromError(err, formValues(fd));
    throw err;
  }
  revalidatePath(`/account/messages/${id}`);
  return { ok: true, message: "" };
}
