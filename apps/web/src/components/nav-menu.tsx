"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

/** A header dropdown (e.g. Services). Closes when a link is chosen, on Escape and on outside click. */
export function NavMenu({ label, items }: { label: string; items: { href: string; label: string; hint: string }[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();
  const active = items.some((i) => pathname === i.href);

  // Close after navigating, but not on first hydration: a click made while the page loads must stay open.
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    if (ref.current) ref.current.open = false;
  }, [pathname]);

  useEffect(() => {
    const close = (e: MouseEvent | KeyboardEvent) => {
      const el = ref.current;
      if (!el?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !el.contains(e.target as Node)) {
        el.open = false;
        if (e instanceof KeyboardEvent) el.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, []);

  return (
    <details ref={ref} className="group relative [&:not([open])>:not(summary)]:hidden">
      <summary
        className={cn(
          "flex cursor-pointer list-none items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 text-[0.95rem] font-medium hover:bg-surface-2 hover:text-ink [&::-webkit-details-marker]:hidden",
          active ? "text-ink" : "text-ink-2",
        )}
      >
        {label}
        <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <ul className={cn("absolute left-0 top-full z-40 mt-2 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-2 shadow-[0_12px_40px_-12px_rgba(14,59,67,0.35)]", items.length > 8 ? "grid w-[34rem] grid-cols-2 gap-x-1" : "w-64")}>
        {items.map((i) => (
          <li key={i.href}>
            <Link
              href={i.href}
              aria-current={pathname === i.href ? "page" : undefined}
              className="block rounded-xl px-3 py-2 hover:bg-surface-2 aria-[current=page]:bg-peacock-soft"
            >
              <span className="block font-semibold">{i.label}</span>
              <span className="block text-xs text-ink-2">{i.hint}</span>
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
