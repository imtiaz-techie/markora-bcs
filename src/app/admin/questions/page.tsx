import type { Metadata } from "next";
import { FileQuestion } from "lucide-react";
import { QuestionEditor, QuestionRowActions } from "@/components/admin/question-editor";
import { EmptyState, PageHeader, Pagination, readParams, Tag } from "@/components/common";
import { FilterBar } from "@/components/filter-bar";
import { OPTION_KEYS } from "@/lib/types";
import { cn } from "@/lib/utils";
import { adminQuestionQuerySchema } from "@/lib/validation";
import { listQuestions } from "@/server/admin";
import { requireAdmin } from "@/server/auth";
import { getTaxonomy } from "@/server/questions";

export const metadata: Metadata = { title: "Questions" };

export default async function AdminQuestionsPage({ searchParams }: PageProps<"/admin/questions">) {
  await requireAdmin();
  const params = await readParams(searchParams);
  const filter = adminQuestionQuerySchema.safeParse(params).data ?? { status: "active" as const, page: 1 };
  const [data, taxonomy] = await Promise.all([listQuestions(filter), getTaxonomy()]);
  return (
    <>
      <PageHeader title="Questions" description={`${data.total} ${data.total === 1 ? "question" : "questions"} in this view`}><QuestionEditor taxonomy={taxonomy} /></PageHeader>
      <FilterBar params={params} taxonomy={taxonomy} search="Search questions" choices={[{ name: "status", label: "Status", options: [{ value: "", label: "Active" }, { value: "archived", label: "Archived" }, { value: "all", label: "All" }] }]} />
      {data.items.length ? (
        <ul className="divide-y rounded-xl border bg-card">
          {data.items.map((q) => (
            <li key={q.id} className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">{q.topic.subject.name} / {q.topic.name}{q.externalId && <span>({q.externalId})</span>}{!q.isActive && <Tag tone="warn">Archived</Tag>}</div>
              <p className="mt-1 font-semibold">{q.text}</p>
              <ul className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">{OPTION_KEYS.map((k) => <li key={k} className={cn(k === q.correctOption && "font-semibold text-correct-ink")}>{k}. {q[`option${k}`]}{k === q.correctOption && " (correct)"}</li>)}</ul>
              <div className="mt-3"><QuestionRowActions question={q} taxonomy={taxonomy} /></div>
            </li>
          ))}
        </ul>
      ) : <EmptyState icon={FileQuestion} title="No questions here">Add one, clear the filters, or import a CSV with <code>npm run db:import</code>.</EmptyState>}
      <Pagination path="/admin/questions" params={params} page={data.page} pages={data.pages} />
    </>
  );
}
