import type { Metadata } from "next";
import { Shapes } from "lucide-react";
import Link from "next/link";
import { NameEditor, NameRowActions } from "@/components/admin/name-editor";
import { DataTable } from "@/components/admin/tables";
import { EmptyState, PageHeader } from "@/components/common";
import { TableCell, TableRow } from "@/components/ui/table";
import { listSubjects } from "@/server/admin";
import { requireAdmin } from "@/server/auth";

export const metadata: Metadata = { title: "Subjects" };

export default async function AdminSubjectsPage() {
  await requireAdmin();
  const subjects = await listSubjects();
  return (
    <>
      <PageHeader title="Subjects"><NameEditor kind="subject" /></PageHeader>
      {subjects.length ? (
        <DataTable head={["Subject", "Topics", "Questions", ""]}>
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
