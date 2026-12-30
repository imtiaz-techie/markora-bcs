"use client";

import type { Lang } from "@/lib/types";
import { cn } from "@/lib/utils";

export function LanguageSwitch({ value, onChange, disabled, label = "Language" }: { value: Lang; onChange: (l: Lang) => void; disabled?: boolean; label?: string }) {
  return (
    <div role="group" aria-label={label} className="flex w-fit gap-1 rounded-lg bg-muted p-1">
      {(["BN", "EN"] as const).map((l) => (
        <button key={l} type="button" aria-pressed={value === l} disabled={disabled} onClick={() => value !== l && onChange(l)}
          className={cn("h-8 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60", value === l && "bg-card text-foreground shadow-card")}>{l === "BN" ? "বাংলা" : "English"}</button>
      ))}
    </div>
  );
}
