import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { RentalRequestDto, RentalSettingsDto, RentalShopDto } from "@desiconnect/contracts";
import { DeleteRentalItem, DeleteRentalPackage, RentalItemForm, RentalPackageForm, RentalSettingsForm } from "@/components/rentals";
import { Alert, Badge, ButtonLink, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { categoryIcon, money } from "@/lib/rentals";
import { getMe } from "@/lib/session";

export const metadata: Metadata = { title: "My rental shop" };

export default async function ProviderRentalsPage() {
  const me = await getMe();
  if (!me) redirect("/login?next=/provider/rentals");
  if (!me.providerId) redirect("/provider/onboarding?next=/provider/rentals");
  const [shop, requests] = await Promise.all([
    api<RentalShopDto & { settings: RentalSettingsDto; status: string }>("/provider/rentals").then((r) => r.data),
    api<RentalRequestDto[]>("/provider/rentals/requests").then((r) => r.data),
  ]);
  const waiting = requests.filter((r) => r.status === "REQUESTED").length;
  const verified = shop.status === "VERIFIED";
  const live = shop.settings.rentalsEnabled && verified && shop.items.some((i) => i.active);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <PageHeader title="My rental shop" description="List chairs, tables, decor, stands, DJ gear and more. Customers pick dates and send a request; you confirm and collect payment directly.">
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/provider/rentals/requests">Requests{waiting ? ` (${waiting} new)` : ""}</ButtonLink>
          {live ? <ButtonLink href={`/rentals/shops/${shop.providerId}`} variant="secondary">View my shop</ButtonLink> : null}
        </div>
      </PageHeader>

      <div className="mt-6 space-y-3">
        {!verified ? <Alert tone="warning" title="Waiting for verification">Your business is still being reviewed. Add your items now; the shop shows to customers once you&apos;re verified.</Alert> : null}
        {live ? <Alert tone="success">Your shop is live at <Link className="font-semibold underline" href={`/rentals/shops/${shop.providerId}`}>1stopdesi.com/rentals/shops/…</Link>. Share it on WhatsApp and Instagram.</Alert> : null}
      </div>

      <section aria-labelledby="settings-h" className="mt-8 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <h2 id="settings-h" className="text-lg font-bold">Shop settings</h2>
        <div className="mt-4"><RentalSettingsForm settings={shop.settings} verified={verified} /></div>
      </section>

      <section aria-labelledby="items-h" className="mt-8">
        <h2 id="items-h" className="text-lg font-bold">Items ({shop.items.length})</h2>
        {shop.items.length ? (
          <ul className="mt-4 space-y-3">
            {shop.items.map((i) => (
              <li key={i.id} className="rounded-2xl border border-line bg-surface p-4">
                <details>
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-4">
                    {i.photoUrl ? (
                      <img src={i.photoUrl} alt="" className="h-14 w-14 rounded-xl object-cover" />
                    ) : <div aria-hidden className="grid h-14 w-14 place-items-center rounded-xl border border-dashed border-line">{categoryIcon(i.category)}</div>}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{i.name} {!i.active ? <Badge>Hidden</Badge> : null}</p>
                      <p className="text-sm text-ink-2">{i.categoryName} · {money(i.pricePerDayCents)}/day · {i.quantity} in stock{i.depositCents ? ` · ${money(i.depositCents)} deposit` : ""}</p>
                    </div>
                    <span className="text-sm font-semibold text-peacock">Edit</span>
                  </summary>
                  <div className="mt-4 border-t border-line pt-4">
                    <RentalItemForm item={i} submitLabel="Save item" />
                    <div className="mt-3"><DeleteRentalItem id={i.id} /></div>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-ink-2">No items yet. Add your first one below.</p>}
        <div className="mt-4 rounded-2xl border border-marigold/50 bg-surface p-5 sm:p-6">
          <h3 className="font-bold">Add an item</h3>
          <div className="mt-4"><RentalItemForm /></div>
        </div>
      </section>

      <section aria-labelledby="pkg-h" className="mt-8">
        <h2 id="pkg-h" className="text-lg font-bold">Packages ({shop.packages.length})</h2>
        <p className="text-sm text-ink-2">Bundle items at one price, e.g. &quot;50 chairs + 6 tables + linens&quot;. Availability is checked against each item.</p>
        {shop.packages.length ? (
          <ul className="mt-4 space-y-3">
            {shop.packages.map((k) => (
              <li key={k.id} className="rounded-2xl border border-line bg-surface p-4">
                <details>
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{k.name} {!k.active ? <Badge>Hidden</Badge> : null}</p>
                      <p className="text-sm text-ink-2">{money(k.pricePerDayCents)}/day · {k.items.map((x) => `${x.quantity} × ${x.name}`).join(", ")}</p>
                    </div>
                    <span className="text-sm font-semibold text-peacock">Edit</span>
                  </summary>
                  <div className="mt-4 border-t border-line pt-4">
                    <RentalPackageForm items={shop.items} pkg={k} submitLabel="Save package" />
                    <div className="mt-3"><DeleteRentalPackage id={k.id} /></div>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        ) : null}
        {shop.items.length ? (
          <div className="mt-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h3 className="font-bold">Add a package</h3>
            <div className="mt-4"><RentalPackageForm items={shop.items} /></div>
          </div>
        ) : <p className="mt-2 text-sm text-ink-2">Add items first, then bundle them.</p>}
      </section>
    </div>
  );
}
