"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";

/** A password box with a button to check what was typed. */
export function PasswordInput(props: React.ComponentProps<"input">) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} className="pr-12" />
      <button type="button" aria-pressed={shown} aria-label="Show what I typed" onClick={() => setShown(!shown)} className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"><Icon className="size-4.5" aria-hidden="true" /></button>
    </div>
  );
}
