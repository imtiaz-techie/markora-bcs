"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Field } from "@/components/common";
import { ConfirmButton } from "@/components/confirm-button";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, useAction } from "@/lib/client";
import { OPTION_KEYS } from "@/lib/types";
import type { AdminQuestion } from "@/server/admin";
import type { Taxonomy } from "@/server/questions";

export function QuestionEditor({ taxonomy, question }: { taxonomy: Taxonomy; question?: AdminQuestion }) {
  const [open, setOpen] = useState(false);
  const { pending, errors, run } = useAction();
  const hasTopics = taxonomy.some((s) => s.topics.length);
  return (
    <>
      <Button variant={question ? "ghost" : "default"} size={question ? "icon-sm" : "default"} aria-label={question ? "Edit" : undefined} disabled={!hasTopics} title={question ? "Edit" : hasTopics ? undefined : "Add a subject and a topic first"} onClick={() => setOpen(true)}>{question ? <Pencil aria-hidden="true" /> : <Plus aria-hidden="true" />}{!question && "Add question"}</Button>
      <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader><DialogTitle>{question ? "Edit question" : "Add question"}</DialogTitle><DialogDescription>{question ? "Past results keep their scores." : "Bangla and English are both fine."}</DialogDescription></DialogHeader>
          <form noValidate className="grid gap-4" onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            const body = { ...Object.fromEntries(form), isActive: form.get("isActive") === "on" };
            const saved = await run(() => apiFetch(question ? `/api/admin/questions/${question.id}` : "/api/admin/questions", question ? "PUT" : "POST", body), { success: question ? "Question saved." : "Question added.", refresh: true });
            if (saved) setOpen(false);
          }}>
            <Field label="Topic" name="topicId" error={errors.topicId}>
              <NativeSelect id="topicId" name="topicId" defaultValue={question?.topicId}>{taxonomy.filter((s) => s.topics.length).map((s) => <NativeSelectOptGroup key={s.id} label={s.name}>{s.topics.map((t) => <NativeSelectOption key={t.id} value={t.id}>{t.name}</NativeSelectOption>)}</NativeSelectOptGroup>)}</NativeSelect>
            </Field>
            <Field label="Question" name="text" error={errors.text}><Textarea id="text" name="text" rows={3} defaultValue={question?.text} aria-invalid={!!errors.text} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">{OPTION_KEYS.map((k) => <Field key={k} label={`Option ${k}`} name={`option${k}`} error={errors[`option${k}`]}><Input id={`option${k}`} name={`option${k}`} defaultValue={question?.[`option${k}`]} aria-invalid={!!errors[`option${k}`]} /></Field>)}</div>
            <Field label="Correct option" name="correctOption" error={errors.correctOption}><NativeSelect id="correctOption" name="correctOption" defaultValue={question?.correctOption ?? "A"}>{OPTION_KEYS.map((k) => <NativeSelectOption key={k} value={k}>Option {k}</NativeSelectOption>)}</NativeSelect></Field>
            <Field label="Explanation" name="explanation" error={errors.explanation}><Textarea id="explanation" name="explanation" rows={3} defaultValue={question?.explanation} /></Field>
            <label className="flex items-center gap-3"><Switch name="isActive" defaultChecked={question?.isActive ?? true} /><span>Use in exams and practice</span></label>
            <DialogFooter><Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>Close</Button><Button type="submit" disabled={pending}>{pending && <Spinner />}{question ? "Save question" : "Add question"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function QuestionRowActions({ question, taxonomy }: { question: AdminQuestion; taxonomy: Taxonomy }) {
  const { run } = useAction();
  return (
    <div className="flex justify-end gap-1">
      <QuestionEditor taxonomy={taxonomy} question={question} />
      {question.isActive && <ConfirmButton label="Delete" variant="ghost" size="icon-sm" icon={<Trash2 aria-hidden="true" />} title="Delete this question?" description="If it was used in an exam it is archived instead, so past results stay correct." confirmLabel="Delete question"
        onConfirm={() => run(() => apiFetch<{ outcome: string }>(`/api/admin/questions/${question.id}`, "DELETE"), { success: (d) => (d.outcome === "archived" ? "Question archived, because past exams use it." : "Question deleted."), refresh: true })} />}
    </div>
  );
}
