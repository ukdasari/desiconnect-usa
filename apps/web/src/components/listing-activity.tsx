"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, Link2, Share2 } from "lucide-react";

export function track(listingId: string, event: "view" | "contact" | "share") {
  try {
    const body = JSON.stringify({ listingId, event });
    if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) {
      void fetch("/api/track", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
    }
  } catch {
    // ignore
  }
}

/** Counts one page view per browser tab. */
export function TrackView({ listingId }: { listingId: string }) {
  useEffect(() => {
    const key = `viewed:${listingId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // private mode: still count
    }
    track(listingId, "view");
  }, [listingId]);
  return null;
}

/** A call, email or website link that counts as a contact for the business dashboard. */
export function ContactLink({ listingId, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { listingId: string; children: ReactNode }) {
  return (
    <a {...props} onClick={() => track(listingId, "contact")}>
      {children}
    </a>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.53 14.9L2 22l5.25-1.38A9.9 9.9 0 1 0 12.04 2Zm0 18.13a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3.12.82.83-3.04-.2-.31a8.22 8.22 0 1 1 6.97 3.85Zm4.5-6.15c-.25-.12-1.46-.72-1.69-.8-.23-.09-.39-.12-.56.12-.16.25-.64.8-.79.97-.14.16-.29.18-.54.06a6.73 6.73 0 0 1-3.36-2.94c-.25-.44.25-.41.72-1.36.08-.16.04-.3-.02-.42-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.41-.56-.42h-.48a.92.92 0 0 0-.66.31 2.79 2.79 0 0 0-.87 2.07 4.84 4.84 0 0 0 1.01 2.57 11.08 11.08 0 0 0 4.24 3.74c1.58.68 2.2.74 2.99.62.48-.07 1.46-.6 1.67-1.18.2-.58.2-1.07.14-1.18-.06-.1-.22-.16-.47-.29Z" />
    </svg>
  );
}

/** WhatsApp, the phone's own share sheet, and copy-link. */
export function ShareButtons({ listingId, title, url }: { listingId?: string; title: string; url: string }) {
  const [copied, setCopied] = useState(false);
  const [native, setNative] = useState(false);
  useEffect(() => setNative(typeof navigator !== "undefined" && typeof navigator.share === "function"), []);
  const shared = () => listingId && track(listingId, "share");
  const text = `${title} on 1StopDesi: ${url}`;
  const btn = "inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-sm font-semibold hover:border-ink-2";
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Share">
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" onClick={shared} className={`${btn} text-[#128c4a] dark:text-[#25d366]`}>
        <WhatsAppIcon className="size-4" /> WhatsApp
      </a>
      {native ? (
        <button type="button" className={btn} onClick={() => navigator.share({ title, text: `${title} on 1StopDesi`, url }).then(shared).catch(() => {})}>
          <Share2 className="size-4" aria-hidden /> Share
        </button>
      ) : null}
      <button
        type="button"
        className={btn}
        onClick={() => {
          void navigator.clipboard?.writeText(url).then(() => {
            setCopied(true);
            shared();
            setTimeout(() => setCopied(false), 2000);
          });
        }}
      >
        {copied ? <Check className="size-4 text-leaf" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
        {copied ? "Copied" : "Copy link"}
      </button>
      <span role="status" className="sr-only">{copied ? "Link copied" : ""}</span>
    </div>
  );
}
