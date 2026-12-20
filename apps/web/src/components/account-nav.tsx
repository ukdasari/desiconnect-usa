import Link from "next/link";
import { cn } from "@/lib/cn";

const LINKS = [
  { href: "/account", label: "Dashboard" },
  { href: "/account/profile", label: "Profile & security" },
  { href: "/account/requests", label: "My requests" },
  { href: "/account/rentals", label: "Rentals" },
  { href: "/account/marketplace", label: "Buy & sell" },
  { href: "/account/messages", label: "Messages" },
  { href: "/account/saved", label: "Saved" },
  { href: "/account/alerts", label: "Alerts" },
];

export function AccountNav({ current }: { current: string }) {
  return (
    <nav aria-label="Account" className="mt-6 flex gap-1 overflow-x-auto border-b border-line">
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={current === l.href ? "page" : undefined}
          className={cn("-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm font-semibold", current === l.href ? "border-marigold text-ink" : "border-transparent text-ink-2 hover:text-ink")}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
