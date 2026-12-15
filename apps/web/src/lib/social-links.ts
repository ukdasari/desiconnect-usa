// 1StopDesi's own social accounts. Add Instagram here once its username is set.
export const SOCIAL_LINKS: { name: "Facebook" | "Instagram" | "X"; href: string }[] = [
  { name: "Facebook", href: "https://www.facebook.com/1stopdesi" },
  { name: "X", href: "https://x.com/1stopdesi" },
];

export const SOCIAL_SAME_AS = SOCIAL_LINKS.map((s) => s.href);
