"use client";

import { useActionState, useState } from "react";
import { WEDDING_CATEGORIES, WEDDING_EVENT_TYPES, weddingCategoryForSlug } from "@desiconnect/contracts";
import { saveWeddingServices } from "@/app/actions/wedding";
import { initialState } from "@/lib/action-state-client";
import { FormMessage, SubmitButton } from "./forms";

const first = (category: string) => category.split(",")[0]!;
const box = "flex cursor-pointer items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm has-[:checked]:border-peacock-2 has-[:checked]:bg-peacock-soft";

/** The 30 wedding & event categories as checkboxes; submits `services` slugs. */
export function WeddingServicesPicker({ selected = [], legend = "Wedding & event services you offer", hint }: { selected?: string[]; legend?: string; hint?: string }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{legend}</legend>
      <p className="text-sm text-ink-2">{hint ?? "Tick everything you do. One profile shows up under each, so you don't need separate listings."}</p>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {WEDDING_CATEGORIES.map((w) => (
          <label key={w.key} className={box}>
            <input type="checkbox" name="services" value={first(w.category)} defaultChecked={w.category.split(",").some((s) => selected.includes(s))} className="size-4 accent-[var(--peacock-2)]" />
            {w.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function WeddingServicesForm({ selected }: { selected: string[] }) {
  const [state, action] = useActionState(saveWeddingServices, initialState);
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <WeddingServicesPicker selected={selected} />
      <SubmitButton pendingText="Saving…">Save services</SubmitButton>
    </form>
  );
}

/** On a listing in a wedding category: tick the detailed services and the events covered (saved as tags). */
export function WeddingListingTags({ category, tags }: { category: string; tags: string[] }) {
  const w = weddingCategoryForSlug(category);
  const [more, setMore] = useState(false);
  if (!w) return null;
  const has = (t: string) => tags.some((x) => x.toLowerCase() === t.toLowerCase());
  const others = WEDDING_CATEGORIES.filter((o) => o.key !== w.key);
  return (
    <div className="space-y-5 rounded-2xl border border-line p-4">
      <fieldset>
        <legend className="text-sm font-semibold">{w.name}: what you offer</legend>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {w.services.map((s) => (
            <label key={s} className={box}><input type="checkbox" name="weddingTags" value={s} defaultChecked={has(s)} className="size-4 accent-[var(--peacock-2)]" />{s}</label>
          ))}
        </div>
        <button type="button" onClick={() => setMore((m) => !m)} className="mt-2 text-sm font-semibold text-peacock hover:underline" aria-expanded={more}>
          {more ? "Hide other services" : "Also offer other wedding services?"}
        </button>
        {more ? (
          <div className="mt-2 space-y-3">
            {others.map((o) => (
              <div key={o.key}>
                <p className="text-xs font-bold uppercase tracking-wide text-ink-2">{o.name}</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {o.services.map((s) => (
                    <label key={s} className={`${box} py-1`}><input type="checkbox" name="weddingTags" value={s} defaultChecked={has(s)} className="size-4 accent-[var(--peacock-2)]" />{s}</label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          others.flatMap((o) => o.services).filter(has).map((s) => <input key={s} type="hidden" name="weddingTags" value={s} />)
        )}
      </fieldset>
      <fieldset>
        <legend className="text-sm font-semibold">Events you cover</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {WEDDING_EVENT_TYPES.map((t) => (
            <label key={t} className={`${box} py-1`}><input type="checkbox" name="weddingTags" value={t} defaultChecked={has(t)} className="size-4 accent-[var(--peacock-2)]" />{t}</label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

/** Tags the wedding checkboxes manage, so the free-text tag box doesn't repeat them. */
export const WEDDING_MANAGED_TAGS = new Set([...WEDDING_EVENT_TYPES, ...WEDDING_CATEGORIES.flatMap((w) => w.services)].map((t) => t.toLowerCase()));
