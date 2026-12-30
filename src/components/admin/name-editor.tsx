"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Field } from "@/components/common";
import { ConfirmButton } from "@/components/confirm-button";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { apiFetch, useAction } from "@/lib/client";

type Props = { kind: "subject" | "topic"; item?: { id: string; name: string; subjectId?: string }; subjects?: { id: string; name: string }[] };

/** Adds or edits a subject or a topic. */
export function NameEditor({ kind, item, subjects }: Props) {
  const [open, setOpen] = useState(false);
  const { pending, errors, run } = useAction();
  const verb = item ? "Edit" : "Add";
  return (
    <>
      <Button variant={item ? "ghost" : "default"} size={item ? "icon-sm" : "default"} aria-label={item ? "Edit" : undefined} disabled={subjects?.length === 0} onClick={() => setOpen(true)}>{item ? <Pencil aria-hidden="true" /> : <Plus aria-hidden="true" />}{!item && `Add ${kind}`}</Button>
      <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{verb} {kind}</DialogTitle></DialogHeader>
          <form noValidate className="grid gap-4" onSubmit={async (e) => {
            e.preventDefault();
            const body = Object.fromEntries(new FormData(e.currentTarget));
            const saved = await run(() => apiFetch(`/api/admin/${kind}s${item ? `/${item.id}` : ""}`, item ? "PUT" : "POST", body), { success: `${kind === "subject" ? "Subject" : "Topic"} ${item ? "saved" : "added"}.`, refresh: true });
            if (saved) setOpen(false);
          }}>
            {subjects && <Field label="Subject" name="subjectId" error={errors.subjectId}><NativeSelect id="subjectId" name="subjectId" defaultValue={item?.subjectId}>{subjects.map((s) => <NativeSelectOption key={s.id} value={s.id}>{s.name}</NativeSelectOption>)}</NativeSelect></Field>}
            <Field label="Name" name="name" error={errors.name}><Input id="name" name="name" defaultValue={item?.name} aria-invalid={!!errors.name} /></Field>
            <DialogFooter><Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>Close</Button><Button type="submit" disabled={pending}>{pending && <Spinner />}{item ? "Save" : `Add ${kind}`}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function NameRowActions(props: Required<Pick<Props, "item" | "kind">> & Pick<Props, "subjects">) {
  const { run } = useAction();
  const { kind, item } = props;
  return (
    <div className="flex justify-end gap-1">
      <NameEditor {...props} />
      <ConfirmButton label="Delete" variant="ghost" size="icon-sm" icon={<Trash2 aria-hidden="true" />} title={`Delete “${item.name}”?`} description={kind === "subject" ? "Only a subject with no topics can be deleted." : "Only a topic with no questions can be deleted."} confirmLabel={`Delete ${kind}`}
        onConfirm={() => run(() => apiFetch(`/api/admin/${kind}s/${item.id}`, "DELETE"), { success: `${kind === "subject" ? "Subject" : "Topic"} deleted.`, refresh: true })} />
    </div>
  );
}
