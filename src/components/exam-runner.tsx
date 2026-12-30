"use client";

import { ChevronLeft, ChevronRight, CloudAlert, CloudCheck, Eraser, Flag, LayoutGrid, Timer } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { OptionList } from "@/components/question-card";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { apiFetch, ClientApiError } from "@/lib/client";
import { formatClock } from "@/lib/dates";
import { MODE_LABEL, type OptionKey } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { ExamSession } from "@/server/exams";

type Patch = { selectedOption?: OptionKey | null; markedForReview?: boolean };
type SaveState = "saved" | "saving" | "offline";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function ExamRunner({ initial }: { initial: ExamSession }) {
  const router = useRouter();
  const [questions, setQuestions] = useState(initial.questions);
  const [index, setIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const pending = useRef(new Map<string, Patch>());
  const flushing = useRef<Promise<void> | null>(null);
  const finishing = useRef(false);
  // Deadline on this device's monotonic clock, derived from the server's remaining time.
  const deadline = useRef<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const url = `/api/exams/${initial.id}`;

  const finish = useCallback(async (timeUp: boolean) => {
    if (finishing.current) return;
    finishing.current = true;
    setSubmitting(true);
    // A manual submit waits for unsaved answers. After the deadline the server refuses them anyway.
    if (!timeUp) {
      const deadlineToSave = Date.now() + 8000;
      while (pending.current.size || flushing.current) {
        if (Date.now() > deadlineToSave) {
          toast.error("Some answers are not saved yet. Check your connection, then submit again.");
          finishing.current = false;
          setSubmitting(false);
          return;
        }
        await wait(150);
      }
    }
    for (;;) {
      try {
        const { resultId } = await apiFetch<{ resultId: string }>(`${url}/submit`, "POST");
        router.replace(`/dashboard/results/${resultId}`);
        return;
      } catch (e) {
        if (!timeUp) {
          toast.error(e instanceof ClientApiError ? e.message : "Could not submit. Try again.");
          finishing.current = false;
          setSubmitting(false);
          return;
        }
        await wait(3000);
      }
    }
  }, [router, url]);

  /** Sends queued changes one at a time, newest value per question, and keeps trying while offline. */
  const flush = useCallback(() => {
    flushing.current ??= (async () => {
      while (pending.current.size) {
        const [questionId, patch] = pending.current.entries().next().value!;
        pending.current.delete(questionId);
        setSaveState((s) => (s === "offline" ? s : "saving"));
        try {
          await apiFetch(`${url}/answer`, "POST", { questionId, ...patch });
          setSaveState("saving");
        } catch (e) {
          const err = e as ClientApiError;
          if (err.code === "EXAM_EXPIRED" || err.code === "EXAM_SUBMITTED") { pending.current.clear(); toast.info(err.message); void finish(true); break; }
          if (err.code === "UNAUTHENTICATED") { pending.current.set(questionId, patch); toast.error("You were logged out. Log in again to continue this exam."); router.push(`/login?next=/exam/${initial.id}`); break; }
          // Anything typed since then is newer, so it wins over the failed patch.
          pending.current.set(questionId, { ...patch, ...pending.current.get(questionId) });
          setSaveState("offline");
          await wait(2000);
        }
      }
      flushing.current = null;
      if (!pending.current.size) setSaveState("saved");
    })();
  }, [finish, initial.id, router, url]);

  const update = (questionId: string, patch: Patch) => {
    if (finishing.current) return;
    setQuestions((qs) => qs.map((q) => (q.id === questionId ? { ...q, ...patch } : q)));
    pending.current.set(questionId, { ...pending.current.get(questionId), ...patch });
    flush();
  };

  /** Re-reads the server clock and answers. Runs on load and whenever the tab wakes up. */
  const sync = useCallback(async () => {
    try {
      const sentAt = performance.now();
      const fresh = await apiFetch<ExamSession>(url);
      if (fresh.status === "SUBMITTED") { pending.current.clear(); return void finish(true); }
      const latency = (performance.now() - sentAt) / 2;
      deadline.current = performance.now() - latency + (Date.parse(fresh.expiresAt) - Date.parse(fresh.serverNow));
      setQuestions(fresh.questions.map((q) => ({ ...q, ...pending.current.get(q.id) })));
    } catch {
      deadline.current ??= performance.now() + initial.remainingSeconds * 1000;
    }
  }, [finish, initial.remainingSeconds, url]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state changes only after the server replies
    void sync();
    const onVisible = () => { if (document.visibilityState === "visible" && !flushing.current) void sync(); };
    const onUnload = (e: BeforeUnloadEvent) => { if (pending.current.size || flushing.current) e.preventDefault(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("beforeunload", onUnload);
    const timer = setInterval(() => {
      if (deadline.current === null) return;
      const ms = deadline.current - performance.now();
      setSecondsLeft(Math.max(0, Math.ceil(ms / 1000)));
      // The short delay makes sure the server's clock has passed the deadline too.
      if (ms <= -400) { clearInterval(timer); void finish(true); }
    }, 250);
    return () => { document.removeEventListener("visibilitychange", onVisible); window.removeEventListener("beforeunload", onUnload); clearInterval(timer); };
  }, [finish, sync]);

  const go = (i: number) => {
    if (i < 0 || i >= questions.length) return;
    setIndex(i);
    setSheetOpen(false);
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  };

  const q = questions[index];
  const answered = questions.filter((x) => x.selectedOption).length;
  const review = questions.filter((x) => x.markedForReview).length;
  const low = secondsLeft !== null && secondsLeft <= 300;
  const timeUp = secondsLeft === 0;

  const palette = (
    <>
      <ol className="grid grid-cols-6 gap-2 sm:grid-cols-10 lg:grid-cols-5">
        {questions.map((x, i) => (
          <li key={x.id}>
            <button
              type="button" onClick={() => go(i)} aria-current={i === index ? "true" : undefined}
              aria-label={`Question ${i + 1}, ${x.selectedOption ? "answered" : "not answered"}${x.markedForReview ? ", marked for review" : ""}`}
              className={cn(
                "relative grid size-11 place-items-center rounded-full border-2 font-heading text-sm font-semibold tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                x.selectedOption ? "border-primary bg-primary text-primary-foreground" : "border-sheet-line bg-card text-sheet-ink",
                i === index && "ring-2 ring-foreground ring-offset-2 ring-offset-card",
              )}
            >
              {i + 1}
              {x.markedForReview && <span className="absolute -top-1 -right-1 grid size-4.5 place-items-center rounded-full bg-review text-white dark:text-background"><Flag className="size-2.5" aria-hidden="true" /></span>}
            </button>
          </li>
        ))}
      </ol>
      <dl className="mt-5 grid grid-cols-3 gap-2 text-sm">
        <div><dt className="text-muted-foreground">Answered</dt><dd className="font-heading text-xl font-bold">{answered}</dd></div>
        <div><dt className="text-muted-foreground">Blank</dt><dd className="font-heading text-xl font-bold">{questions.length - answered}</dd></div>
        <div><dt className="text-muted-foreground">Review</dt><dd className="font-heading text-xl font-bold">{review}</dd></div>
      </dl>
    </>
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b bg-card">
        <div className="mx-auto flex h-15 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="min-w-0">
            <p className="truncate font-heading font-semibold">{MODE_LABEL[initial.mode]}</p>
            <p className="flex items-center gap-1 text-sm text-muted-foreground" role="status">
              {saveState === "offline" ? <><CloudAlert className="size-4 text-wrong-ink" aria-hidden="true" /><span className="text-wrong-ink">Not saved, retrying</span></> : saveState === "saving" ? "Saving" : <><CloudCheck className="size-4" aria-hidden="true" />Saved</>}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <p role="timer" data-testid="timer" aria-label="Time left" className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-heading text-xl font-bold tabular-nums", low ? "bg-wrong-soft text-wrong-ink" : "bg-muted")}>
              <Timer className="size-4.5" aria-hidden="true" />{secondsLeft === null ? "--:--" : formatClock(secondsLeft)}
            </p>
            <Button onClick={() => setConfirmOpen(true)} disabled={submitting}>Submit</Button>
          </div>
        </div>
        <div className="h-1 bg-muted" aria-hidden="true"><div className="h-full bg-primary transition-[width]" style={{ width: `${(answered / questions.length) * 100}%` }} /></div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 items-start gap-6 px-4 pt-5 pb-28 lg:grid-cols-[1fr_19rem] lg:pt-8">
        <main>
          <p className="text-sm text-muted-foreground">{q.subject} / {q.topic}</p>
          <h1 ref={heading} tabIndex={-1} className="mt-2 mb-5 font-sans text-xl leading-relaxed font-semibold outline-none sm:text-2xl sm:leading-relaxed">
            <span className="mr-2 text-muted-foreground">{index + 1}.</span>{q.text}
          </h1>
          <OptionList name={q.id} options={q.options} value={q.selectedOption} onChange={(o) => update(q.id, { selectedOption: o })} disabled={submitting || timeUp} />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" disabled={!q.selectedOption || submitting || timeUp} onClick={() => update(q.id, { selectedOption: null })}><Eraser aria-hidden="true" />Clear answer</Button>
          </div>
        </main>
        <aside aria-label="Question sheet" className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-xl border bg-card p-4 lg:block"><h2 className="mb-4 text-lg font-semibold">Question sheet</h2>{palette}</aside>
      </div>

      <nav aria-label="Question navigation" className="fixed inset-x-0 bottom-0 z-30 border-t bg-card pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2.5">
          <Button variant="outline" size="lg" className="flex-1 px-3 sm:flex-none" onClick={() => go(index - 1)} disabled={index === 0}><ChevronLeft aria-hidden="true" /><span className="max-[400px]:sr-only">Previous</span></Button>
          <Button variant="outline" size="lg" aria-pressed={q.markedForReview} aria-label="Mark for review" disabled={submitting || timeUp} className={cn("px-3", q.markedForReview && "border-review bg-review-soft text-review-ink hover:bg-review-soft")} onClick={() => update(q.id, { markedForReview: !q.markedForReview })}>
            <Flag aria-hidden="true" /><span className="hidden sm:inline">{q.markedForReview ? "Marked for review" : "Mark for review"}</span>
          </Button>
          <Button variant="outline" size="lg" className="px-3 lg:hidden" aria-label={`Open question sheet, question ${index + 1} of ${questions.length}`} onClick={() => setSheetOpen(true)}><LayoutGrid aria-hidden="true" /><span className="tabular-nums">{index + 1}/{questions.length}</span></Button>
          <Button size="lg" className="flex-1 px-3 sm:ml-auto sm:flex-none sm:px-8" onClick={() => (index === questions.length - 1 ? setConfirmOpen(true) : go(index + 1))}>{index === questions.length - 1 ? "Finish" : "Next"}<ChevronRight aria-hidden="true" /></Button>
        </div>
      </nav>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="max-h-[80dvh] overflow-y-auto rounded-t-2xl p-4 pb-8"><SheetHeader className="p-0"><SheetTitle>Question sheet</SheetTitle></SheetHeader>{palette}</SheetContent>
      </Sheet>

      <Dialog open={confirmOpen} onOpenChange={(o) => !submitting && setConfirmOpen(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit this exam?</DialogTitle>
            <DialogDescription>
              You answered {answered} of {questions.length}. {questions.length - answered > 0 && `${questions.length - answered} are blank. `}{review > 0 && `${review} still marked for review. `}You cannot change answers after this.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={submitting} onClick={() => setConfirmOpen(false)}>Keep working</Button>
            <Button disabled={submitting} onClick={() => finish(false)}>{submitting && <Spinner />}Submit exam</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {submitting && !confirmOpen && <div role="alert" className="fixed inset-0 z-50 grid place-items-center bg-background/90"><p className="flex items-center gap-3 text-lg font-medium"><Spinner />{timeUp ? "Time is up. Submitting your answers" : "Submitting your answers"}</p></div>}
    </div>
  );
}
