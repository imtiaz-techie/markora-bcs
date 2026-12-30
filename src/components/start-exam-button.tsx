"use client";

import { useRouter } from "next/navigation";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { apiFetch, useAction } from "@/lib/client";
import type { ExamModeKey } from "@/lib/types";

export function StartExamButton({ mode, disabled }: { mode: ExamModeKey; disabled?: boolean }) {
  const router = useRouter();
  const { pending, run } = useAction();
  return (
    <Button size="lg" disabled={disabled || pending} onClick={async () => {
      const r = await run(() => apiFetch<{ examId: string }>("/api/exams/start", "POST", { mode }));
      if (r) router.push(`/exam/${r.examId}`);
    }}>{pending && <Spinner />}Start exam</Button>
  );
}
