// 1StopDesi's own social accounts.
export const SOCIAL_LINKS: { name: "Facebook" | "Instagram" | "X"; href: string }[] = [
  { name: "Facebook", href: "https://www.facebook.com/1stopdesi" },
  { name: "Instagram", href: "https://www.instagram.com/1stopdesi.usa/" },
  { name: "X", href: "https://x.com/1stopdesi" },
];

export const SOCIAL_SAME_AS = SOCIAL_LINKS.map((s) => s.href);
