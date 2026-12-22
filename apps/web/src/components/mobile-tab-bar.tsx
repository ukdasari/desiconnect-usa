"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Heart, Home, Search, UserRound } from "lucide-react";
import { cn } from "@/lib/cn";

/** Phone-only bottom navigation, like the 1StopDesi app: Home, Explore, Events, Saved, Profile. */
export function MobileTabBar({ home, signedIn }: { home: string; signedIn: boolean }) {
  const path = usePathname() ?? "/";
  const tabs = [
    { href: home, label: "Home", icon: Home, active: path === home || path === "/" },
    { href: "/search", label: "Explore", icon: Search, active: path.startsWith("/search") || path.startsWith("/c/") },
    { href: "/events", label: "Events", icon: CalendarDays, active: path.includes("/events") },
    { href: signedIn ? "/account/saved" : "/login?next=/account/saved", label: "Saved", icon: Heart, active: path.startsWith("/account/saved") },
    { href: signedIn ? "/account" : "/login", label: signedIn ? "Profile" : "Sign in", icon: UserRound, active: path === "/account" || path.startsWith("/account/profile") || path.startsWith("/login") },
  ];
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden print:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {tabs.map((t) => (
          <li key={t.label}>
            <Link
              href={t.href}
              aria-current={t.active ? "page" : undefined}
              className={cn(
                "flex h-14 flex-col items-center justify-center gap-0.5 text-[0.7rem] font-semibold",
                t.active ? "text-peacock-2 dark:text-marigold" : "text-ink-2 hover:text-ink",
              )}
            >
              <t.icon className={cn("size-5", t.active && "stroke-[2.4]")} aria-hidden />
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
