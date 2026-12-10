"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/** Closes the header's open menus (mobile menu, account menu) after a link takes you to another page. */
export function CloseMenusOnNavigate() {
  const pathname = usePathname();
  const search = useSearchParams();
  useEffect(() => {
    document.querySelectorAll<HTMLDetailsElement>("header details[open]").forEach((d) => {
      d.open = false;
    });
  }, [pathname, search]);
  return null;
}
