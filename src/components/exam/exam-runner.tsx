"use client";

import { ChevronLeft, ChevronRight, CloudAlert, CloudCheck, Eraser, Flag, LayoutGrid } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { LogoMark } from "@/components/brand";
import { OptionList } from "@/components/question-card";
import { Tag } from "@/components/common";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { apiFetch, ClientApiError } from "@/lib/client";
import { MODE_LABEL, type OptionKey } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { ExamSession } from "@/server/exams";
import { QuestionPalette } from "./question-palette";
import { TimerDisplay } from "./timer-display";

type Patch = { selectedOption?: OptionKey | null; markedForReview?: boolean };
type SaveState = "saved" | "saving" | "offline";
/** Which questions were opened is only a display aid, so it stays in this tab and is never sent to the server. */
const visitedKey = (examId: string) => `markora-visited-${examId}`;
const readVisited = (examId: string): string[] => { try { return JSON.parse(sessionStorage.getItem(visitedKey(examId)) ?? "[]"); } catch { return []; } };
const writeVisited = (examId: string, ids: Set<string>) => { try { sessionStorage.setItem(visitedKey(examId), JSON.stringify([...ids])); } catch { /* storage is off: the marks last until a refresh */ } };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function ExamRunner({ initial }: { initial: ExamSession }) {
  const router = useRouter();
  const [questions, setQuestions] = useState(initial.questions);
  const [index, setIndex] = useState(0);
  const [visited, setVisited] = useState<ReadonlySet<string>>(() => new Set([initial.questions[0]?.id]));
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
    setVisited((v) => new Set([...v, ...readVisited(initial.id)]));
  }, [finish, initial.id, initial.remainingSeconds, url]);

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
    const seen = new Set([...visited, questions[i].id]);
    setVisited(seen);
    writeVisited(initial.id, seen);
    setSheetOpen(false);
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  };

  const q = questions[index];
  const answered = questions.filter((x) => x.selectedOption).length;
  const review = questions.filter((x) => x.markedForReview).length;
  const timeUp = secondsLeft === 0;

  const last = index === questions.length - 1;
  const locked = submitting || timeUp;
  const palette = <QuestionPalette questions={questions} index={index} visited={visited} onGo={go} />;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b bg-card">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <LogoMark className="max-sm:hidden" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold sm:text-base">{MODE_LABEL[initial.mode]}</p>
            <p className="flex items-center gap-1 text-xs text-muted-foreground sm:text-sm" role="status">
              {saveState === "offline" ? <><CloudAlert className="size-4 text-wrong-ink" aria-hidden="true" /><span className="font-medium text-wrong-ink">Not saved, retrying</span></> : saveState === "saving" ? "Saving" : <><CloudCheck className="size-4" aria-hidden="true" />Saved</>}
            </p>
          </div>
          <p className="mr-3 text-sm text-muted-foreground tabular-nums max-md:hidden"><span className="font-semibold text-foreground">{answered}</span> of {questions.length} answered</p>
          <TimerDisplay secondsLeft={secondsLeft} durationSeconds={initial.durationSeconds} />
          <Button variant="outline" onClick={() => setConfirmOpen(true)} disabled={submitting} className="max-sm:px-3">Submit</Button>
        </div>
        <div className="h-1 bg-muted" aria-hidden="true"><div className="h-full bg-primary transition-[width] duration-300" style={{ width: `${(answered / questions.length) * 100}%` }} /></div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 items-start gap-10 px-4 pt-6 pb-32 sm:px-6 lg:grid-cols-[1fr_20rem] lg:pt-10">
        <main key={q.id} className="mx-auto w-full max-w-3xl animate-rise">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p className="text-sm font-semibold tabular-nums">Question {index + 1} <span className="font-normal text-muted-foreground">of {questions.length}</span></p>
            <p className="flex flex-wrap gap-1.5"><Tag tone="primary">{q.subject}</Tag><Tag>{q.topic}</Tag></p>
          </div>
          <h1 ref={heading} tabIndex={-1} className="mt-5 mb-7 text-xl leading-relaxed font-semibold tracking-normal outline-none sm:text-2xl sm:leading-relaxed">{q.text}</h1>
          <OptionList large name={q.id} options={q.options} value={q.selectedOption} onChange={(o) => update(q.id, { selectedOption: o })} disabled={locked} />
          <Button variant="ghost" size="sm" className="mt-4 text-muted-foreground" disabled={!q.selectedOption || locked} onClick={() => update(q.id, { selectedOption: null })}><Eraser aria-hidden="true" />Clear answer</Button>
        </main>
        <aside aria-label="Question sheet" className="sticky top-28 hidden max-h-[calc(100dvh-13rem)] overflow-y-auto rounded-xl border bg-card p-5 shadow-card lg:block"><h2 className="mb-4 text-base font-semibold">Question sheet</h2>{palette}</aside>
      </div>

      <nav aria-label="Question navigation" className="fixed inset-x-0 bottom-0 z-30 border-t bg-card pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
          <Button variant="outline" size="lg" className="px-3.5 sm:px-5" onClick={() => go(index - 1)} disabled={index === 0}><ChevronLeft aria-hidden="true" /><span className="max-sm:sr-only">Previous</span></Button>
          <Button variant="outline" size="lg" aria-pressed={q.markedForReview} aria-label="Mark for review" disabled={locked} className={cn("px-3.5 sm:px-5", q.markedForReview && "border-review bg-review-soft text-review-ink hover:border-review hover:bg-review-soft hover:text-review-ink dark:border-review dark:bg-review-soft")} onClick={() => update(q.id, { markedForReview: !q.markedForReview })}>
            <Flag aria-hidden="true" className={cn(q.markedForReview && "fill-current")} /><span className="max-sm:hidden">{q.markedForReview ? "Marked for review" : "Mark for review"}</span>
          </Button>
          <Button variant="outline" size="lg" className="px-3.5 lg:hidden" aria-label={`Open question sheet, question ${index + 1} of ${questions.length}`} onClick={() => setSheetOpen(true)}><LayoutGrid aria-hidden="true" /><span className="tabular-nums">{index + 1}/{questions.length}</span></Button>
          <Button size="lg" className="flex-1 px-4 sm:ml-auto sm:min-w-40 sm:flex-none" onClick={() => (last ? setConfirmOpen(true) : go(index + 1))}>{last ? "Finish" : "Next"}<ChevronRight aria-hidden="true" /></Button>
        </div>
      </nav>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="max-h-[80dvh] overflow-y-auto rounded-t-2xl p-5 pb-8"><SheetHeader className="p-0"><SheetTitle className="font-semibold">Question sheet</SheetTitle></SheetHeader><div>{palette}</div></SheetContent>
      </Sheet>

      <Dialog open={confirmOpen} onOpenChange={(o) => !submitting && setConfirmOpen(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit this exam?</DialogTitle>
            <DialogDescription>
              You answered {answered} of {questions.length}. {questions.length - answered > 0 && `${questions.length - answered} are blank. `}{review > 0 && `${review} still marked for review. `}You cannot change answers after this.
            </DialogDescription>
          </DialogHeader>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {([["Answered", answered, "bg-secondary text-secondary-foreground"], ["Blank", questions.length - answered, "bg-muted"], ["For review", review, "bg-review-soft text-review-ink"]] as const).map(([l, n, c]) => <div key={l} className={cn("flex flex-col-reverse rounded-lg py-3", c)}><dt className="text-xs">{l}</dt><dd className="text-2xl font-bold tabular-nums">{n}</dd></div>)}
          </dl>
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
