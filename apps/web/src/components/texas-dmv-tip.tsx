import { CarFront } from "lucide-react";
import { getMarket } from "@/lib/market";

/**
 * Newcomer tip for Texas: getting a driver's license appointment at Texas DPS can take weeks.
 * Shown only when the visitor's city is in Texas (or when `state` says so). EarlyDMV is a 1StopDesi sponsor.
 */
export async function TexasDmvTip({ state, className = "" }: { state?: string; className?: string }) {
  const inTexas = (state ?? (await getMarket()).state) === "TX";
  if (!inTexas) return null;
  return (
    <aside aria-label="Tip for newcomers to Texas" className={`flex flex-col gap-3 rounded-3xl border border-marigold/40 bg-haldi/60 p-5 sm:flex-row sm:items-center ${className}`}>
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-marigold text-ink" aria-hidden>
        <CarFront className="size-6" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold">New to Texas? Get your driver&rsquo;s license appointment sooner</p>
        <p className="mt-0.5 text-sm text-ink-2">
          Texas DPS appointments can be weeks away. EarlyDMV watches for earlier openings at the offices you pick and books one for you, and has free
          practice tests for the written exam. <span className="text-xs">Sponsor · not affiliated with Texas DPS.</span>
        </p>
      </div>
      <a
        href="https://earlydmv.com/"
        target="_blank"
        rel="noopener sponsored"
        className="shrink-0 rounded-xl bg-ink px-4 py-2.5 text-center text-sm font-semibold text-white hover:opacity-90"
      >
        Find an earlier slot
      </a>
    </aside>
  );
}
