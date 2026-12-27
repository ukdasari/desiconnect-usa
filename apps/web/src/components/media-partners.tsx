import { imageSrc, MEDIA_PARTNERS } from "@/lib/partners";
import { cn } from "@/lib/cn";

/** Media partners for one city's home page. Renders nothing until partners are listed in lib/partners.ts. */
export function MediaPartners({ market, title, sub }: { market: string; title: string; sub: string }) {
  const list = MEDIA_PARTNERS.filter((p) => !p.market || p.market === market);
  if (!list.length) return null;
  return (
    <section className="container-page mt-10" aria-labelledby="media-heading">
      <h2 id="media-heading" className="text-2xl font-bold">{title}</h2>
      <p className="mt-1 text-ink-2">{sub}</p>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {list.map((p) => {
          const body = p.logo ? (
            <img src={imageSrc(p.logo)} alt={p.name} className="mx-auto h-12 w-full object-contain" loading="lazy" />
          ) : (
            <span className="block text-center">
              <span className="block font-display text-[0.95rem] font-bold leading-tight text-ink">{p.name}</span>
              <span className="mt-0.5 block text-xs text-ink-2">{p.kind}</span>
            </span>
          );
          const cls = cn(
            "flex min-h-20 items-center justify-center rounded-2xl border border-line px-3 py-3 transition-colors",
            p.logo && p.dark ? "bg-[#17396e]" : p.logo ? "bg-white" : "bg-surface",
            p.href ? "hover:border-ink-2" : null,
          );
          const style = p.logo && p.tile ? { backgroundColor: p.tile, borderColor: p.tile } : undefined;
          return (
            <li key={p.name}>
              {p.href ? (
                <a href={p.href} target="_blank" rel="noopener noreferrer" className={cls} style={style} aria-label={`${p.name} (opens their website)`}>{body}</a>
              ) : (
                <div className={cls} style={style}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
