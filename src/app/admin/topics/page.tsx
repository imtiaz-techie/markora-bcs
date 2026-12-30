import type { Metadata } from "next";
import { Layers } from "lucide-react";
import Link from "next/link";
import { NameEditor, NameRowActions } from "@/components/admin/name-editor";
import { DataTable } from "@/components/admin/tables";
import { EmptyState, PageHeader, readParams } from "@/components/common";
import { FilterBar } from "@/components/filter-bar";
import { TableCell, TableRow } from "@/components/ui/table";
import { sortRows } from "@/lib/sort";
import { listSubjects, listTopics } from "@/server/admin";
import { requireAdmin } from "@/server/auth";

export const metadata: Metadata = { title: "Topics" };

export default async function AdminTopicsPage({ searchParams }: PageProps<"/admin/topics">) {
  await requireAdmin();
  const params = await readParams(searchParams);
  const [rows, subjects] = await Promise.all([listTopics(params.subjectId || undefined), listSubjects()]);
  const topics = sortRows(rows, params, { name: (t) => t.name, subject: (t) => t.subjectName, questions: (t) => t.questionCount });
  const choices = subjects.map(({ id, name }) => ({ id, name }));
  return (
    <>
      <PageHeader title="Topics" description={`${topics.length} ${topics.length === 1 ? "topic" : "topics"} in this view`}><NameEditor kind="topic" subjects={choices} /></PageHeader>
      <FilterBar params={params} choices={[{ name: "subjectId", label: "Subject", options: [{ value: "", label: "All subjects" }, ...choices.map((s) => ({ value: s.id, label: s.name }))] }]} />
      {topics.length ? (
        <DataTable sortState={{ path: "/admin/topics", params }} columns={[{ label: "Topic", sort: "name" }, { label: "Subject", sort: "subject" }, { label: "Questions", sort: "questions" }, { label: "" }]}>
          {topics.map((t) => (
            <TableRow key={t.id}>
              <TableCell className="font-medium">{t.name}</TableCell><TableCell className="min-w-44 whitespace-normal">{t.subjectName}</TableCell>
              <TableCell><Link className="text-primary hover:underline" href={`/admin/questions?subjectId=${t.subjectId}&topicId=${t.id}&status=all`}>{t.questionCount}</Link></TableCell>
              <TableCell><NameRowActions kind="topic" item={{ id: t.id, name: t.name, subjectId: t.subjectId }} subjects={choices} /></TableCell>
            </TableRow>
          ))}
        </DataTable>
      ) : <EmptyState icon={Layers} title="No topics here" />}
    </>
  );
}
