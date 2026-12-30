"use client";

import { useState } from "react";
import { Field } from "@/components/common";
import { ConfirmButton } from "@/components/confirm-button";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { apiFetch, useAction } from "@/lib/client";

export function PlanActions({ userId, name, isPro, defaultDays }: { userId: string; name: string; isPro: boolean; defaultDays: number }) {
  const [open, setOpen] = useState(false);
  const { pending, errors, run } = useAction();
  const url = `/api/admin/users/${userId}/subscription`;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>{isPro ? "Extend Pro" : "Give Pro"}</Button>
      {isPro && <ConfirmButton label="End Pro" variant="ghost" title={`End Pro for ${name}?`} description="Free limits apply from their next action. Their results stay saved." confirmLabel="End Pro" onConfirm={() => run(() => apiFetch(url, "POST", { action: "cancel" }), { success: "Pro ended.", refresh: true })} />}
      <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{isPro ? "Extend" : "Give"} Pro</DialogTitle><DialogDescription>{isPro ? `Days are added to the current end date for ${name}.` : `Pro starts today for ${name}.`}</DialogDescription></DialogHeader>
          <form noValidate className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); const days = Number(new FormData(e.currentTarget).get("days")); if (await run(() => apiFetch(url, "POST", { action: "grant", days }), { success: "Plan updated.", refresh: true })) setOpen(false); }}>
            <Field label="Days" name="days" error={errors.days}><Input id="days" name="days" type="number" min={1} max={3650} defaultValue={defaultDays} /></Field>
            <DialogFooter><Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>Close</Button><Button type="submit" disabled={pending}>{pending && <Spinner />}{isPro ? "Extend Pro" : "Give Pro"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
