"use client";

import { useActionState, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { RENTAL_CATEGORIES, RENTAL_MAX_DAYS, rentalDays, type RentalItemDto, type RentalPackageDto, type RentalSettingsDto, type RentalShopDto } from "@desiconnect/contracts";
import { deleteRentalItem, deleteRentalPackage, saveRentalItem, saveRentalPackage, saveRentalSettings, sendRentalRequest } from "@/app/actions/rentals";
import { initialState } from "@/lib/action-state-client";
import { categoryIcon, datesQuery, money } from "@/lib/rentals";
import { FormMessage, SubmitButton } from "./forms";
import { Badge, ButtonLink, Checkbox, Field, Input, Select, Textarea } from "./ui";

const todayPlus = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("en-CA");
};

function Photo({ url, alt, category }: { url: string | null; alt: string; category: string }) {
  return url ? (
    <img src={url} alt={alt} className="h-20 w-20 shrink-0 rounded-xl border border-line object-cover" loading="lazy" />
  ) : (
    <div aria-hidden className="grid h-20 w-20 shrink-0 place-items-center rounded-xl border border-dashed border-line text-2xl">{categoryIcon(category)}</div>
  );
}

function Qty({ name, max, value, onChange, label }: { name: string; max: number; value: number; onChange: (n: number) => void; label: string }) {
  const set = (n: number) => onChange(Math.max(0, Math.min(max, Number.isFinite(n) ? n : 0)));
  return (
    <div className="flex items-center gap-1" role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" onClick={() => set(value - 1)} disabled={value <= 0} className="h-9 w-9 rounded-full border border-line text-lg font-bold disabled:opacity-40" aria-label={`One fewer ${label}`}>−</button>
      <input name={name} inputMode="numeric" value={value || ""} placeholder="0" onChange={(e) => set(Number(e.target.value.replace(/\D/g, "")))} className="h-9 w-16 rounded-lg border border-line bg-surface text-center font-semibold" aria-label={`How many ${label}`} />
      <button type="button" onClick={() => set(value + 1)} disabled={value >= max} className="h-9 w-9 rounded-full border border-line text-lg font-bold disabled:opacity-40" aria-label={`One more ${label}`}>+</button>
    </div>
  );
}

/** The customer's side of a shop: dates, items, packages, pickup/delivery and a live estimate. */
export function RentalOrderForm({ shop, start, end, signedIn, back, defaultPhone }: { shop: RentalShopDto; start?: string; end?: string; signedIn: boolean; back: string; defaultPhone?: string | null }) {
  const router = useRouter();
  const [state, action] = useActionState(sendRentalRequest, initialState);
  const minDate = todayPlus(shop.leadDays);
  const [from, setFrom] = useState(start ?? "");
  const [to, setTo] = useState(end ?? start ?? "");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [fulfillment, setFulfillment] = useState<"PICKUP" | "DELIVERY">(shop.pickup ? "PICKUP" : "DELIVERY");
  const datesChosen = Boolean(start);
  const days = from && to ? rentalDays(from, to) : 0;

  const applyDates = (a: string, b: string) => {
    if (!a) return;
    const e = b && b >= a ? b : a;
    setFrom(a);
    setTo(e);
    router.replace(`${back.split("?")[0]}${datesQuery(a, e)}`, { scroll: false });
  };

  const lines = useMemo(
    () => [
      ...shop.items.filter((i) => qty[`item-${i.id}`]).map((i) => ({ key: `item-${i.id}`, name: i.name, n: qty[`item-${i.id}`]!, price: i.pricePerDayCents })),
      ...shop.packages.filter((k) => qty[`pkg-${k.id}`]).map((k) => ({ key: `pkg-${k.id}`, name: k.name, n: qty[`pkg-${k.id}`]!, price: k.pricePerDayCents })),
    ],
    [qty, shop.items, shop.packages],
  );
  const perDay = lines.reduce((s, l) => s + l.n * l.price, 0);
  const subtotal = perDay * Math.max(days, 1);
  const delivery = fulfillment === "DELIVERY" ? (shop.deliveryFeeCents ?? 0) : 0;
  const deposits = shop.items.reduce((s, i) => s + (qty[`item-${i.id}`] ?? 0) * (i.depositCents ?? 0), 0);
  const belowMinimum = shop.minimumOrderCents ? subtotal < shop.minimumOrderCents : false;
  const tooLong = days > RENTAL_MAX_DAYS;

  const byCategory = RENTAL_CATEGORIES.map((c) => ({ ...c, items: shop.items.filter((i) => i.category === c.slug) })).filter((c) => c.items.length);

  return (
    <form action={action} className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <input type="hidden" name="providerId" value={shop.providerId} />
      <input type="hidden" name="back" value={back} />
      <div className="space-y-8">
        <section aria-labelledby="dates-h" className="rounded-2xl border border-line bg-surface p-5">
          <h2 id="dates-h" className="text-lg font-bold">1. Your dates</h2>
          <p className="mt-1 text-sm text-ink-2">
            Prices are per day. {shop.leadDays ? `This shop needs ${shop.leadDays} day${shop.leadDays === 1 ? "" : "s"} notice.` : ""} Pick dates to see what&apos;s free.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Start (pickup or delivery)" htmlFor="startDate" required error={state.fieldErrors?.startDate}>
              <Input id="startDate" name="startDate" type="date" min={minDate} value={from} onChange={(e) => applyDates(e.target.value, to)} required />
            </Field>
            <Field label="Return" htmlFor="endDate" hint={days ? `${days} day${days === 1 ? "" : "s"}` : undefined} error={state.fieldErrors?.endDate}>
              <Input id="endDate" name="endDate" type="date" min={from || minDate} value={to} onChange={(e) => applyDates(from, e.target.value)} required />
            </Field>
          </div>
          {tooLong ? <p className="mt-2 text-sm font-medium text-kumkum">Rentals can be up to {RENTAL_MAX_DAYS} days.</p> : null}
        </section>

        {shop.packages.length ? (
          <section aria-labelledby="pkg-h">
            <h2 id="pkg-h" className="text-lg font-bold">2. Packages</h2>
            <ul className="mt-3 space-y-3">
              {shop.packages.map((k) => (
                <PackageRow key={k.id} k={k} datesChosen={datesChosen} value={qty[`pkg-${k.id}`] ?? 0} onChange={(n) => setQty((q) => ({ ...q, [`pkg-${k.id}`]: n }))} />
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="items-h">
          <h2 id="items-h" className="text-lg font-bold">{shop.packages.length ? "3. Items" : "2. Items"}</h2>
          {byCategory.map((c) => (
            <div key={c.slug} className="mt-4">
              <h3 className="text-sm font-bold uppercase tracking-wide text-ink-2">{c.name}</h3>
              <ul className="mt-2 space-y-3">
                {c.items.map((i) => (
                  <ItemRow key={i.id} i={i} datesChosen={datesChosen} value={qty[`item-${i.id}`] ?? 0} onChange={(n) => setQty((q) => ({ ...q, [`item-${i.id}`]: n }))} />
                ))}
              </ul>
            </div>
          ))}
        </section>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="text-lg font-bold">Your request</h2>
          {lines.length ? (
            <ul className="mt-3 space-y-1 text-sm">
              {lines.map((l) => (
                <li key={l.key} className="flex justify-between gap-3"><span>{l.n} × {l.name}</span><span className="font-semibold">{money(l.n * l.price)}/day</span></li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-ink-2">Add items or a package.</p>
          )}

          <fieldset className="mt-5">
            <legend className="text-sm font-semibold">Pickup or delivery</legend>
            <div className="mt-2 space-y-2">
              {shop.pickup ? (
                <label className="flex items-center gap-2 text-sm"><input type="radio" name="fulfillment" value="PICKUP" checked={fulfillment === "PICKUP"} onChange={() => setFulfillment("PICKUP")} /> Pickup{shop.pickupArea ? ` in ${shop.pickupArea}` : ""}</label>
              ) : null}
              {shop.delivery ? (
                <label className="flex items-center gap-2 text-sm"><input type="radio" name="fulfillment" value="DELIVERY" checked={fulfillment === "DELIVERY"} onChange={() => setFulfillment("DELIVERY")} /> Delivery{shop.deliveryFeeCents ? ` (${money(shop.deliveryFeeCents)})` : ""}</label>
              ) : null}
            </div>
          </fieldset>
          {fulfillment === "DELIVERY" ? (
            <Field label="Delivery address" htmlFor="address" required className="mt-3" error={state.fieldErrors?.address}>
              <Textarea id="address" name="address" rows={2} defaultValue={state.values?.address} placeholder="Street, city, ZIP and venue name" required />
            </Field>
          ) : null}
          <Field label="Event" htmlFor="eventType" className="mt-3" hint="e.g. Birthday, Sangeet, Pooja">
            <Input id="eventType" name="eventType" defaultValue={state.values?.eventType} maxLength={80} />
          </Field>
          <Field label="Phone" htmlFor="phone" required className="mt-3" hint="Only this shop sees it." error={state.fieldErrors?.phone}>
            <Input id="phone" name="phone" type="tel" defaultValue={state.values?.phone ?? defaultPhone ?? ""} required />
          </Field>
          <Field label="Notes" htmlFor="notes" className="mt-3">
            <Textarea id="notes" name="notes" rows={2} defaultValue={state.values?.notes} maxLength={1000} placeholder="Setup time, colors, anything else" />
          </Field>

          <dl className="mt-5 space-y-1 border-t border-line pt-4 text-sm">
            <div className="flex justify-between"><dt>Items × {Math.max(days, 1)} day{days > 1 ? "s" : ""}</dt><dd>{money(subtotal)}</dd></div>
            {delivery ? <div className="flex justify-between"><dt>Delivery</dt><dd>{money(delivery)}</dd></div> : null}
            <div className="flex justify-between text-base font-bold"><dt>Estimated total</dt><dd>{money(subtotal + delivery)}</dd></div>
            {deposits ? <div className="flex justify-between text-ink-2"><dt>Refundable deposit</dt><dd>{money(deposits)}</dd></div> : null}
          </dl>
          {belowMinimum && lines.length ? <p className="mt-2 text-sm font-medium text-kumkum">Minimum order is {money(shop.minimumOrderCents)}.</p> : null}
          <p className="mt-3 text-xs text-ink-2">No payment now. The shop confirms availability and arranges payment with you directly.</p>
          <FormMessage state={state} />
          <div className="mt-4">
            {signedIn ? (
              <SubmitButton pendingText="Sending…" className="w-full">Send request</SubmitButton>
            ) : (
              <ButtonLink href={`/login?next=${encodeURIComponent(back)}`} className="w-full">Sign in to send request</ButtonLink>
            )}
          </div>
        </div>
      </aside>
    </form>
  );
}

function Availability({ available, quantity, datesChosen }: { available: number; quantity: number; datesChosen: boolean }) {
  if (!datesChosen) return <span className="text-ink-2">{quantity} in stock</span>;
  if (available <= 0) return <Badge tone="kumkum">Booked on your dates</Badge>;
  return <Badge tone="leaf">{available} free on your dates</Badge>;
}

function ItemRow({ i, value, onChange, datesChosen }: { i: RentalItemDto; value: number; onChange: (n: number) => void; datesChosen: boolean }) {
  const max = datesChosen ? i.available : i.quantity;
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-4">
      <Photo url={i.photoUrl} alt={i.name} category={i.category} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{i.name}</p>
        {i.description ? <p className="mt-0.5 line-clamp-2 text-sm text-ink-2">{i.description}</p> : null}
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
          <span className="font-bold">{money(i.pricePerDayCents)}/day</span>
          {i.depositCents ? <span className="text-ink-2">+ {money(i.depositCents)} deposit each</span> : null}
          <Availability available={i.available} quantity={i.quantity} datesChosen={datesChosen} />
        </p>
      </div>
      <div className="flex w-full justify-end sm:w-auto"><Qty name={`item-${i.id}`} max={max} value={value} onChange={onChange} label={i.name} /></div>
    </li>
  );
}

function PackageRow({ k, value, onChange, datesChosen }: { k: RentalPackageDto; value: number; onChange: (n: number) => void; datesChosen: boolean }) {
  return (
    <li className="rounded-2xl border border-marigold/50 bg-surface p-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{k.name}</p>
          <p className="mt-0.5 text-sm text-ink-2">{k.items.map((x) => `${x.quantity} × ${x.name}`).join(" · ")}</p>
          {k.description ? <p className="mt-1 text-sm">{k.description}</p> : null}
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-bold">{money(k.pricePerDayCents)}/day</span>
            {datesChosen ? (k.available > 0 ? <Badge tone="leaf">{k.available} available</Badge> : <Badge tone="kumkum">Booked on your dates</Badge>) : null}
          </p>
        </div>
        <div className="flex w-full justify-end sm:w-auto"><Qty name={`pkg-${k.id}`} max={datesChosen ? k.available : 99} value={value} onChange={onChange} label={k.name} /></div>
      </div>
    </li>
  );
}

// ---------------------------------------------------------------- seller tools

export function RentalSettingsForm({ settings, verified }: { settings: RentalSettingsDto; verified: boolean }) {
  const [state, action] = useActionState(saveRentalSettings, initialState);
  const [delivery, setDelivery] = useState(settings.delivery);
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <Checkbox name="rentalsEnabled" defaultChecked={settings.rentalsEnabled} label={<span><strong>Shop is open</strong>{verified ? "" : " (goes live once your business is verified)"}</span>} />
      <div className="flex flex-wrap gap-6">
        <Checkbox name="pickup" defaultChecked={settings.pickup} label="Customers can pick up" />
        <Checkbox name="delivery" defaultChecked={settings.delivery} onChange={(e) => setDelivery(e.currentTarget.checked)} label="I deliver" />
      </div>
      {state.fieldErrors?.pickup ? <p className="text-sm font-medium text-kumkum">{state.fieldErrors.pickup.join(" ")}</p> : null}
      <div className="grid gap-4 sm:grid-cols-3">
        {delivery ? (
          <Field label="Delivery fee ($)" htmlFor="deliveryFee" hint="Flat fee per order" error={state.fieldErrors?.deliveryFee}>
            <Input id="deliveryFee" name="deliveryFee" inputMode="decimal" defaultValue={settings.deliveryFeeCents != null ? String(settings.deliveryFeeCents / 100) : ""} />
          </Field>
        ) : null}
        <Field label="Minimum order ($)" htmlFor="minimumOrder" hint="Optional" error={state.fieldErrors?.minimumOrder}>
          <Input id="minimumOrder" name="minimumOrder" inputMode="decimal" defaultValue={settings.minimumOrderCents != null ? String(settings.minimumOrderCents / 100) : ""} />
        </Field>
        <Field label="Days of notice" htmlFor="leadDays" hint="How far ahead people must book">
          <Input id="leadDays" name="leadDays" type="number" min={0} max={60} defaultValue={settings.leadDays} />
        </Field>
      </div>
      <Field label="Pickup area" htmlFor="pickupArea" hint="City or neighborhood; your exact address stays private until you confirm.">
        <Input id="pickupArea" name="pickupArea" defaultValue={settings.pickupArea} maxLength={120} placeholder="e.g. Irving" />
      </Field>
      <Field label="Notes for customers" htmlFor="notes" hint="Payment methods, setup help, damage policy…">
        <Textarea id="notes" name="notes" rows={3} defaultValue={settings.notes} maxLength={1000} />
      </Field>
      <SubmitButton pendingText="Saving…">Save shop settings</SubmitButton>
    </form>
  );
}

export function RentalItemForm({ item, submitLabel = "Add item" }: { item?: RentalItemDto; submitLabel?: string }) {
  const [state, action] = useActionState(saveRentalItem, initialState);
  const v = state.values;
  const p = item ? `item-${item.id}` : "new-item";
  return (
    <form action={action} className="space-y-4">
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Item name" htmlFor={`${p}-name`} required error={state.fieldErrors?.name}>
          <Input id={`${p}-name`} name="name" defaultValue={v?.name ?? item?.name} maxLength={80} placeholder="White folding chair" required />
        </Field>
        <Field label="Category" htmlFor={`${p}-category`} required>
          <Select id={`${p}-category`} name="category" defaultValue={v?.category ?? item?.category ?? "chairs"}>
            {RENTAL_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </Select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Price per day ($)" htmlFor={`${p}-price`} required error={state.fieldErrors?.pricePerDay}>
          <Input id={`${p}-price`} name="pricePerDay" inputMode="decimal" defaultValue={v?.pricePerDay ?? (item ? String(item.pricePerDayCents / 100) : "")} required />
        </Field>
        <Field label="How many you have" htmlFor={`${p}-qty`} required error={state.fieldErrors?.quantity}>
          <Input id={`${p}-qty`} name="quantity" type="number" min={1} defaultValue={v?.quantity ?? item?.quantity ?? 1} required />
        </Field>
        <Field label="Deposit each ($)" htmlFor={`${p}-deposit`} hint="Optional, refundable" error={state.fieldErrors?.deposit}>
          <Input id={`${p}-deposit`} name="deposit" inputMode="decimal" defaultValue={v?.deposit ?? (item?.depositCents != null ? String(item.depositCents / 100) : "")} />
        </Field>
      </div>
      <Field label="Description" htmlFor={`${p}-desc`}>
        <Textarea id={`${p}-desc`} name="description" rows={2} defaultValue={v?.description ?? item?.description} maxLength={1000} placeholder="Size, color, what's included" />
      </Field>
      <Field label={item?.photoUrl ? "Replace photo" : "Photo"} htmlFor={`${p}-photo`} hint="PNG, JPG or WebP, up to 5 MB" error={state.fieldErrors?.photo}>
        <Input id={`${p}-photo`} name="photo" type="file" accept="image/png,image/jpeg,image/webp" />
      </Field>
      <Checkbox name="active" defaultChecked={item ? item.active : true} label="Show in my shop" />
      <SubmitButton pendingText="Saving…">{submitLabel}</SubmitButton>
    </form>
  );
}

export function DeleteRentalItem({ id, label = "Delete" }: { id: string; label?: string }) {
  return (
    <form action={deleteRentalItem}>
      <input type="hidden" name="id" value={id} />
      <button className="text-sm font-semibold text-kumkum hover:underline">{label}</button>
    </form>
  );
}

export function RentalPackageForm({ items, pkg, submitLabel = "Add package" }: { items: RentalItemDto[]; pkg?: RentalPackageDto; submitLabel?: string }) {
  const [state, action] = useActionState(saveRentalPackage, initialState);
  const p = pkg ? `pkg-${pkg.id}` : "new-pkg";
  return (
    <form action={action} className="space-y-4">
      {pkg ? <input type="hidden" name="id" value={pkg.id} /> : null}
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <Field label="Package name" htmlFor={`${p}-name`} required error={state.fieldErrors?.name}>
          <Input id={`${p}-name`} name="name" defaultValue={state.values?.name ?? pkg?.name} maxLength={80} placeholder="Sangeet package" required />
        </Field>
        <Field label="Price per day ($)" htmlFor={`${p}-price`} required error={state.fieldErrors?.pricePerDay}>
          <Input id={`${p}-price`} name="pricePerDay" inputMode="decimal" defaultValue={state.values?.pricePerDay ?? (pkg ? String(pkg.pricePerDayCents / 100) : "")} required />
        </Field>
      </div>
      <Field label="Description" htmlFor={`${p}-desc`}>
        <Textarea id={`${p}-desc`} name="description" rows={2} defaultValue={state.values?.description ?? pkg?.description} maxLength={1000} />
      </Field>
      <fieldset>
        <legend className="text-sm font-semibold">What&apos;s in it</legend>
        {state.fieldErrors?.items ? <p className="text-sm font-medium text-kumkum">{state.fieldErrors.items.join(" ")}</p> : null}
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {items.map((i) => (
            <li key={i.id} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2">
              <label htmlFor={`${p}-q-${i.id}`} className="min-w-0 truncate text-sm">{i.name}</label>
              <input id={`${p}-q-${i.id}`} name={`qty-${i.id}`} type="number" min={0} max={i.quantity} defaultValue={pkg?.items.find((x) => x.itemId === i.id)?.quantity ?? ""} placeholder="0" className="h-9 w-20 rounded-lg border border-line bg-surface text-center" />
            </li>
          ))}
        </ul>
      </fieldset>
      {pkg ? <Checkbox name="active" defaultChecked={pkg.active} label="Show in my shop" /> : null}
      <SubmitButton pendingText="Saving…">{submitLabel}</SubmitButton>
    </form>
  );
}

export function DeleteRentalPackage({ id }: { id: string }) {
  return (
    <form action={deleteRentalPackage}>
      <input type="hidden" name="id" value={id} />
      <button className="text-sm font-semibold text-kumkum hover:underline">Delete</button>
    </form>
  );
}
