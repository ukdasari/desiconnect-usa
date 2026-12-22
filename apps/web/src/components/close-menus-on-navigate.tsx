"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Closes the header's open menus (mobile menu, account menu) after a link takes you to another page.
 * Skips the first run after hydration, so a menu opened while the page was still loading stays open.
 */
export function CloseMenusOnNavigate() {
  const pathname = usePathname();
  const search = useSearchParams();
  const key = `${pathname}?${search?.toString() ?? ""}`;
  const last = useRef(key);
  useEffect(() => {
    if (last.current === key) return;
    last.current = key;
    document.querySelectorAll<HTMLDetailsElement>("header details[open]").forEach((d) => {
      d.open = false;
    });
  }, [key]);
  return null;
}
