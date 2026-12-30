import type { Metadata } from "next";
import { Shapes } from "lucide-react";
import Link from "next/link";
import { NameEditor, NameRowActions } from "@/components/admin/name-editor";
import { DataTable } from "@/components/admin/tables";
import { EmptyState, PageHeader, readParams } from "@/components/common";
import { TableCell, TableRow } from "@/components/ui/table";
import { sortRows } from "@/lib/sort";
import { listSubjects } from "@/server/admin";
import { requireAdmin } from "@/server/auth";

export const metadata: Metadata = { title: "Subjects" };

export default async function AdminSubjectsPage({ searchParams }: PageProps<"/admin/subjects">) {
  await requireAdmin();
  const params = await readParams(searchParams);
  const subjects = sortRows(await listSubjects(), params, { name: (s) => s.name, topics: (s) => s.topicCount, questions: (s) => s.questionCount });
  return (
    <>
      <PageHeader title="Subjects" description={`${subjects.length} ${subjects.length === 1 ? "subject" : "subjects"}. Open a number to see its topics or questions.`}><NameEditor kind="subject" /></PageHeader>
      {subjects.length ? (
        <DataTable sortState={{ path: "/admin/subjects", params }} columns={[{ label: "Subject", sort: "name" }, { label: "Topics", sort: "topics" }, { label: "Questions", sort: "questions" }, { label: "" }]}>
          {subjects.map((s) => (
            <TableRow key={s.id}>
              <TableCell className="min-w-48 font-medium whitespace-normal">{s.name}</TableCell>
              <TableCell><Link className="text-primary hover:underline" href={`/admin/topics?subjectId=${s.id}`}>{s.topicCount}</Link></TableCell>
              <TableCell><Link className="text-primary hover:underline" href={`/admin/questions?subjectId=${s.id}&status=all`}>{s.questionCount}</Link></TableCell>
              <TableCell><NameRowActions kind="subject" item={{ id: s.id, name: s.name }} /></TableCell>
            </TableRow>
          ))}
        </DataTable>
      ) : <EmptyState icon={Shapes} title="No subjects yet">Add one, or import a CSV.</EmptyState>}
    </>
  );
}
