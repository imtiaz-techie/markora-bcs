import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ExamRunner } from "@/components/exam/exam-runner";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { ApiError } from "@/server/errors";
import { getExamSession } from "@/server/exams";

export const metadata: Metadata = { title: "Exam", robots: { index: false } };

export default async function ExamPage({ params }: PageProps<"/exam/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const session = await getExamSession(user.id, id).catch((e) => { if (e instanceof ApiError && e.status === 404) notFound(); throw e; });
  if (session.status === "SUBMITTED") {
    const result = await db.result.findUniqueOrThrow({ where: { examId: id }, select: { id: true } });
    redirect(`/dashboard/results/${result.id}`);
  }
  return <ExamRunner initial={session} />;
}
