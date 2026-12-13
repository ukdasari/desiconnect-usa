import { Smartphone } from "lucide-react";
import { cn } from "@/lib/cn";

/** The live iPhone app (approved Dec 2026). The meta tag in the root layout also shows Safari's own smart banner. */
export const IOS_APP_ID = "6838508041";
export const IOS_APP_URL = `https://apps.apple.com/us/app/1stopdesi/id${IOS_APP_ID}`;

/** "Get the iPhone app" pill. `tone="dark"` for the peacock hero, `light` for pale backgrounds. */
export function AppStoreLink({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  return (
    <a
      href={IOS_APP_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold transition-colors",
        tone === "dark" ? "bg-white/10 text-white hover:bg-white/20" : "bg-ink text-white hover:bg-ink/85 dark:bg-white dark:text-ink",
        className,
      )}
      aria-label="Get the 1StopDesi iPhone app on the App Store (opens in a new tab)"
    >
      <Smartphone className="size-3.5" aria-hidden /> Get the iPhone app
    </a>
  );
}
