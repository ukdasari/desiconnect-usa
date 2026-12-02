"use client";

import { Languages } from "lucide-react";
import { setLanguage } from "@/app/actions/auth";

/** Switches the site language; submits as soon as a language is picked. Works without JavaScript via the button. */
export function LanguageSwitcher({ lang, label, options, className }: { lang: string; label: string; options: Record<string, string>; className?: string }) {
  return (
    <form action={setLanguage} className={className}>
      <label className="flex h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 text-sm">
        <Languages className="size-4 text-ink-2" aria-hidden />
        <span className="sr-only">{label}</span>
        <select name="lang" defaultValue={lang} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="bg-transparent pr-1 font-medium focus:outline-none">
          {Object.entries(options).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select>
      </label>
      <noscript><button className="ml-2 text-sm underline">OK</button></noscript>
    </form>
  );
}
