"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { MARKETS, MARKET_CATEGORIES, MARKET_CONDITIONS, MARKET_MAX_PHOTOS, type MarketPostDto } from "@desiconnect/contracts";
import { contactSeller, replyInThread, savePost } from "@/app/actions/marketplace";
import { initialState } from "@/lib/action-state-client";
import { FormMessage, SubmitButton } from "./forms";
import { Checkbox, Field, Input, Select, Textarea } from "./ui";

export function PostForm({ post, market }: { post?: MarketPostDto; market: string }) {
  const [state, action] = useActionState(savePost, initialState);
  const v = state.values;
  const [free, setFree] = useState(v?.free === "on" || post?.free || false);
  const [previews, setPreviews] = useState<string[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const kept = (post?.photoUrls ?? []).filter((u) => !removed.includes(u));
  const room = MARKET_MAX_PHOTOS - kept.length;
  const err = (k: string) => state.fieldErrors?.[k];

  return (
    <form action={action} className="space-y-5">
      {post ? <input type="hidden" name="id" value={post.id} /> : null}
      {removed.map((u) => <input key={u} type="hidden" name="removePhotoIds" value={u.split("/").pop()} />)}
      <FormMessage state={state} />

      <Field label="What are you selling or giving away?" htmlFor="title" required error={err("title")}>
        <Input id="title" name="title" maxLength={80} defaultValue={v?.title ?? post?.title} placeholder="e.g. Grey 3-seater sofa" required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category" htmlFor="category" required>
          <Select id="category" name="category" defaultValue={v?.category ?? post?.category ?? "furniture"}>
            {MARKET_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.icon} {c.name}</option>)}
          </Select>
        </Field>
        <Field label="Condition" htmlFor="condition">
          <Select id="condition" name="condition" defaultValue={v?.condition ?? post?.condition ?? "GOOD"}>
            {MARKET_CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        </Field>
      </div>

      <fieldset className="rounded-2xl border border-line p-4">
        <legend className="px-1 text-sm font-semibold">Price</legend>
        <Checkbox name="free" checked={free} onChange={(e) => setFree(e.currentTarget.checked)} label="Free: I'm giving it away" />
        {!free ? (
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Field label="Price ($)" htmlFor="price" required error={err("price")}>
              <Input id="price" name="price" inputMode="decimal" defaultValue={v?.price ?? (post?.priceCents ? String(post.priceCents / 100) : "")} placeholder="150" />
            </Field>
            <div className="flex items-end pb-2">
              <Checkbox name="negotiable" defaultChecked={v ? v.negotiable === "on" : post?.negotiable} label="Open to offers" />
            </div>
          </div>
        ) : null}
      </fieldset>

      <Field label="Description" htmlFor="description" required hint="Size, age, brand, why you're selling, pickup times." error={err("description")}>
        <Textarea id="description" name="description" rows={5} maxLength={2000} defaultValue={v?.description ?? post?.description} required />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="City" htmlFor="market" required>
          <Select id="market" name="market" defaultValue={v?.market ?? post?.market ?? market}>
            {MARKETS.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}
          </Select>
        </Field>
        <Field label="Pickup area" htmlFor="area" required hint="Town or neighborhood only, never your address." error={err("area")}>
          <Input id="area" name="area" maxLength={60} defaultValue={v?.area ?? post?.area} placeholder="e.g. Frisco" required />
        </Field>
      </div>
      <Checkbox name="delivers" defaultChecked={v ? v.delivers === "on" : post ? !post.pickupOnly : false} label="I can deliver nearby" />

      <fieldset>
        <legend className="text-sm font-semibold">Photos <span className="font-normal text-ink-2">(up to {MARKET_MAX_PHOTOS}; posts with photos get far more replies)</span></legend>
        {kept.length || previews.length ? (
          <ul className="mt-2 flex flex-wrap gap-3">
            {kept.map((u) => (
              <li key={u} className="relative">
                <img src={u} alt="" className="h-24 w-24 rounded-xl border border-line object-cover" />
                <button type="button" onClick={() => setRemoved((r) => [...r, u])} className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-ink text-sm font-bold text-surface" aria-label="Remove this photo">×</button>
              </li>
            ))}
            {previews.map((u) => <li key={u}><img src={u} alt="" className="h-24 w-24 rounded-xl border border-dashed border-marigold object-cover" /></li>)}
          </ul>
        ) : null}
        {room > 0 ? (
          <Input
            className="mt-2"
            name="photos"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            aria-label="Add photos"
            onChange={(e) => {
              const files = [...(e.currentTarget.files ?? [])].slice(0, room);
              setPreviews(files.map((f) => URL.createObjectURL(f)));
            }}
          />
        ) : null}
        {err("photos") ? <p className="mt-1 text-sm font-medium text-kumkum">{err("photos")!.join(" ")}</p> : null}
      </fieldset>

      <p className="rounded-xl bg-haldi/40 p-3 text-sm">
        Meet in a public place, check the item before paying, and never pay a deposit to someone you haven&apos;t met. No weapons, medicines, animals or anything illegal.
      </p>
      <SubmitButton pendingText="Saving…">{post ? "Save changes" : "Post it"}</SubmitButton>
    </form>
  );
}

export function ContactSellerForm({ postId, title, free }: { postId: string; title: string; free: boolean }) {
  const [state, action] = useActionState(contactSeller, initialState);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="postId" value={postId} />
      <FormMessage state={state} />
      <Field label="Message the seller" htmlFor="body" hint="Your email and phone stay private until you choose to share them." error={state.fieldErrors?.body}>
        <Textarea id="body" name="body" rows={3} maxLength={1000} required defaultValue={state.values?.body ?? `Hi! Is "${title}" still ${free ? "available" : "for sale"}? When could I pick it up?`} />
      </Field>
      <SubmitButton pendingText="Sending…" className="w-full">Send message</SubmitButton>
    </form>
  );
}

export function ReplyForm({ threadId, disabled }: { threadId: string; disabled?: boolean }) {
  const [state, action] = useActionState(replyInThread, initialState);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  if (disabled) return <p className="text-sm text-ink-2">This post was taken down, so the conversation is closed.</p>;
  return (
    <form ref={ref} action={action} className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <input type="hidden" name="threadId" value={threadId} />
      <div className="min-w-0 flex-1">
        <label htmlFor="reply" className="sr-only">Your reply</label>
        <Textarea id="reply" name="body" rows={2} maxLength={1000} required placeholder="Write a reply…" />
        {!state.ok && state.message ? <p className="mt-1 text-sm font-medium text-kumkum">{state.message}</p> : null}
      </div>
      <SubmitButton pendingText="Sending…">Send</SubmitButton>
    </form>
  );
}

export function Gallery({ urls, title }: { urls: string[]; title: string }) {
  const [i, setI] = useState(0);
  if (!urls.length) return null;
  return (
    <div>
      <img src={urls[i]} alt={title} className="aspect-[4/3] w-full rounded-2xl border border-line bg-surface object-contain" />
      {urls.length > 1 ? (
        <div className="mt-2 flex gap-2">
          {urls.map((u, n) => (
            <button key={u} type="button" onClick={() => setI(n)} aria-label={`Photo ${n + 1}`} aria-pressed={i === n} className={`overflow-hidden rounded-lg border-2 ${i === n ? "border-marigold" : "border-transparent"}`}>
              <img src={u} alt="" className="h-16 w-16 object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
