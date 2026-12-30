import Link from "next/link";
import { Tag } from "@/components/common";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatDateTime } from "@/lib/dates";
import { MODE_LABEL } from "@/lib/types";
import type { AdminExamRow, AdminUserRow } from "@/server/admin";

export function DataTable({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border bg-card">
      <Table><TableHeader><TableRow>{head.map((h) => <TableHead key={h} className="px-4 text-muted-foreground">{h}</TableHead>)}</TableRow></TableHeader><TableBody className="[&_td]:px-4 [&_td]:py-3">{children}</TableBody></Table>
    </div>
  );
}

const UserLink = ({ user }: { user: { id: string; fullName: string; email: string } }) => (
  <Link href={`/admin/users/${user.id}`} className="block outline-none hover:underline focus-visible:underline"><span className="font-medium">{user.fullName}</span><span className="block text-muted-foreground">{user.email}</span></Link>
);

export function ExamTable({ rows, hideUser }: { rows: AdminExamRow[]; hideUser?: boolean }) {
  return (
    <DataTable head={[...(hideUser ? [] : ["Candidate"]), "Exam", "Started", "Status", "Score", ""]}>
      {rows.map((e) => (
        <TableRow key={e.id}>
          {!hideUser && <TableCell><UserLink user={e.user} /></TableCell>}
          <TableCell>{MODE_LABEL[e.mode]}<span className="block text-muted-foreground">{e.questionCount} questions</span></TableCell>
          <TableCell>{formatDateTime(e.startedAt)}</TableCell>
          <TableCell>{e.status === "IN_PROGRESS" ? <Tag tone="warn">Running</Tag> : <Tag>{e.autoSubmitted ? "Timed out" : "Submitted"}</Tag>}</TableCell>
          <TableCell className="tabular-nums">{e.result ? <>{e.result.score}/{e.result.totalMarks} <Tag tone={e.result.passed ? "good" : "bad"}>{e.result.passed ? "Pass" : "Fail"} {e.result.percentage}%</Tag></> : "–"}</TableCell>
          <TableCell>{e.result && <Link className="font-medium text-primary hover:underline" href={`/admin/results/${e.result.id}`}>View result</Link>}</TableCell>
        </TableRow>
      ))}
    </DataTable>
  );
}

export function UserTable({ rows, actions }: { rows: AdminUserRow[]; actions?: (u: AdminUserRow) => React.ReactNode }) {
  return (
    <DataTable head={actions ? ["User", "Plan", "Started", "Ends", ""] : ["User", "Batch", "Plan", "Exams", "Joined"]}>
      {rows.map((u) => {
        const plan = <TableCell><Tag tone={u.plan === "PRO" ? "primary" : "neutral"}>{u.plan === "PRO" ? "Pro" : "Free"}</Tag>{u.plan === "FREE" && u.lastStatus && <span className="block text-muted-foreground">Pro {u.lastStatus === "CANCELLED" ? "cancelled" : "expired"}</span>}</TableCell>;
        return (
          <TableRow key={u.id}>
            <TableCell><UserLink user={u} />{u.role === "ADMIN" && <Tag tone="warn">Admin</Tag>}</TableCell>
            {actions ? <>{plan}<TableCell>{u.startsAt ? formatDate(u.startsAt) : "–"}</TableCell><TableCell>{u.expiresAt ? formatDate(u.expiresAt) : "–"}</TableCell><TableCell>{actions(u)}</TableCell></>
              : <><TableCell>{u.targetBatch}</TableCell>{plan}<TableCell className="tabular-nums">{u.examCount}</TableCell><TableCell>{formatDate(u.createdAt)}</TableCell></>}
          </TableRow>
        );
      })}
    </DataTable>
  );
}
