"use client";

import { useState } from "react";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** A button that asks first. The dialog stays open if the action fails. */
export function ConfirmButton({ label, title, description, confirmLabel, onConfirm, variant = "outline", size = "sm", destructive = true, icon, disabled }: {
  label: string; title: string; description: string; confirmLabel: string; onConfirm: () => Promise<unknown>;
  variant?: "default" | "outline" | "ghost" | "destructive"; size?: "sm" | "default" | "icon-sm"; destructive?: boolean; icon?: React.ReactNode; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  return (
    <>
      <Button variant={variant} size={size} disabled={disabled} onClick={() => setOpen(true)} aria-label={size === "icon-sm" ? label : undefined} title={size === "icon-sm" ? label : undefined}>{icon}{size !== "icon-sm" && label}</Button>
      <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={pending} onClick={() => setOpen(false)}>Keep it</Button>
            <Button variant={destructive ? "destructive" : "default"} disabled={pending} onClick={async () => { setPending(true); const ok = await onConfirm(); setPending(false); if (ok !== undefined) setOpen(false); }}>
              {pending && <Spinner />}{confirmLabel}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
