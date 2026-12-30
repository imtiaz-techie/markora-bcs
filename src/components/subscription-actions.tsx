"use client";

import { useState } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiFetch, useAction } from "@/lib/client";
import { formatDate } from "@/lib/dates";

export function CheckoutButton({ price, days }: { price: number; days: number }) {
  const { pending, run } = useAction();
  const [endsOn, setEndsOn] = useState<string | null>(null);
  return (
    <>
      <Button size="lg" className="w-full" onClick={() => setEndsOn(formatDate(new Date(Date.now() + days * 86_400_000)))}>Get Pro</Button>
      <Dialog open={endsOn !== null} onOpenChange={(o) => !o && !pending && setEndsOn(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Confirm your order</DialogTitle><DialogDescription>This is a simulated purchase. No money is taken and no card is needed.</DialogDescription></DialogHeader>
          <dl className="grid gap-2 rounded-lg bg-muted p-4 text-base">
            <div className="flex justify-between"><dt>Plan</dt><dd className="font-semibold">Pro</dd></div>
            <div className="flex justify-between"><dt>Starts</dt><dd>Today</dd></div>
            <div className="flex justify-between"><dt>Ends</dt><dd>{endsOn}</dd></div>
            <div className="flex justify-between border-t pt-2 font-semibold"><dt>Total</dt><dd>৳{price}</dd></div>
          </dl>
          <DialogFooter>
            <Button variant="outline" disabled={pending} onClick={() => setEndsOn(null)}>Not now</Button>
            <Button disabled={pending} onClick={async () => { if (await run(() => apiFetch("/api/subscriptions/checkout", "POST", { plan: "PRO", confirm: true }), { success: "Pro is active.", refresh: true })) setEndsOn(null); }}>{pending && <Spinner />}Confirm purchase</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function CancelPlan() {
  const { run } = useAction();
  return <ConfirmButton label="Cancel Pro" title="Cancel Pro now?" description="Free limits come back straight away. Your results and Mistake Vault stay saved." confirmLabel="Cancel Pro" size="default"
    onConfirm={() => run(() => apiFetch("/api/subscriptions/cancel", "POST"), { success: "Pro is cancelled.", refresh: true })} />;
}
