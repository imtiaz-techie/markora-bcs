import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import Link from "next/link";
import { PlanBadge, Tag, withParams } from "@/components/common";
import { initials } from "@/components/shell/nav-config";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatDateTime } from "@/lib/dates";
import { MODE_LABEL } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { AdminExamRow, AdminUserRow } from "@/server/admin";

/** Where the table lives and its current filters, so a heading can link to its sorted version. */
export type SortState = { path: string; params: Record<string, string | undefined> };
export type Column = { label: string; sort?: string; right?: boolean; className?: string };

function SortLink({ column, state }: { column: Column; state: SortState }) {
  const active = state.params.sort === column.sort;
  const desc = active && state.params.dir === "desc";
  const Icon = !active ? ChevronsUpDown : desc ? ArrowDown : ArrowUp;
  return (
    <Link href={withParams(state.path, state.params, { sort: column.sort!, dir: active && !desc ? "desc" : "asc", page: "" })} scroll={false} className={cn("-mx-1.5 inline-flex h-7 items-center gap-1 rounded-md px-1.5 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", active && "text-foreground")}>
      {column.label}<Icon className="size-3.5" aria-hidden="true" />
    </Link>
  );
}

export function DataTable({ columns, sortState, children }: { columns: Column[]; sortState?: SortState; children: React.ReactNode }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border bg-card shadow-card">
      <Table>
        <TableHeader className="bg-muted/60">
          <TableRow className="hover:bg-transparent">
            {columns.map((c, i) => {
              const sortable = c.sort && sortState;
              return <TableHead key={c.label || i} aria-sort={!sortable ? undefined : sortState.params.sort !== c.sort ? "none" : sortState.params.dir === "desc" ? "descending" : "ascending"} className={cn("h-10 px-4 text-xs text-muted-foreground", c.right && "text-right", c.className)}>{sortable ? <SortLink column={c} state={sortState} /> : c.label || <span className="sr-only">Actions</span>}</TableHead>;
            })}
          </TableRow>
        </TableHeader>
        <TableBody className="[&_td]:px-4 [&_td]:py-2.5">{children}</TableBody>
      </Table>
    </div>
  );
}

const UserLink = ({ user, admin }: { user: { id: string; fullName: string; email: string }; admin?: boolean }) => (
  <Link href={`/admin/users/${user.id}`} className="group flex w-fit items-center gap-3 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
    <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground max-sm:hidden">{initials(user.fullName)}</span>
    <span className="min-w-0"><span className="flex items-center gap-2 font-medium group-hover:underline">{user.fullName}{admin && <Tag tone="warn">Admin</Tag>}</span><span title={user.email} className="block max-w-36 truncate text-xs text-muted-foreground sm:max-w-52">{user.email}</span></span>
  </Link>
);

export function ExamTable({ rows, hideUser, sortState }: { rows: AdminExamRow[]; hideUser?: boolean; sortState?: SortState }) {
  return (
    <DataTable sortState={sortState} columns={[...(hideUser ? [] : [{ label: "Candidate", sort: "candidate" }]), { label: "Exam" }, { label: "Started", sort: "started" }, { label: "Status" }, { label: "Score", sort: "score" }, { label: "" }]}>
      {rows.map((e) => (
        <TableRow key={e.id}>
          {!hideUser && <TableCell><UserLink user={e.user} /></TableCell>}
          <TableCell>{MODE_LABEL[e.mode]}<span className="block text-xs text-muted-foreground">{e.questionCount} questions</span></TableCell>
          <TableCell className="tabular-nums">{formatDateTime(e.startedAt)}</TableCell>
          <TableCell>{e.status === "IN_PROGRESS" ? <Tag tone="warn">Running</Tag> : <Tag>{e.autoSubmitted ? "Timed out" : "Submitted"}</Tag>}</TableCell>
          <TableCell className="tabular-nums">{e.result ? <span className="flex items-center gap-2.5"><span className="font-semibold">{e.result.score}<span className="font-normal text-muted-foreground"> / {e.result.totalMarks}</span></span><Tag tone={e.result.passed ? "good" : "bad"}>{e.result.passed ? "Pass" : "Fail"} {e.result.percentage}%</Tag></span> : "–"}</TableCell>
          <TableCell className="text-right">{e.result && <Link className="rounded-sm font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50" href={`/admin/results/${e.result.id}`}>View result</Link>}</TableCell>
        </TableRow>
      ))}
    </DataTable>
  );
}

export function UserTable({ rows, actions, sortState }: { rows: AdminUserRow[]; actions?: (u: AdminUserRow) => React.ReactNode; sortState: SortState }) {
  return (
    <DataTable sortState={sortState} columns={actions ? [{ label: "User", sort: "name" }, { label: "Plan" }, { label: "Started" }, { label: "Ends" }, { label: "" }] : [{ label: "User", sort: "name" }, { label: "Batch" }, { label: "Plan" }, { label: "Exams", sort: "exams" }, { label: "Joined", sort: "joined" }]}>
      {rows.map((u) => {
        const plan = <TableCell><PlanBadge plan={u.plan} />{u.plan === "FREE" && u.lastStatus && <span className="mt-1 block text-xs text-muted-foreground">Pro {u.lastStatus === "CANCELLED" ? "cancelled" : "expired"}</span>}</TableCell>;
        return (
          <TableRow key={u.id}>
            <TableCell><UserLink user={u} admin={u.role === "ADMIN"} /></TableCell>
            {actions ? <>{plan}<TableCell className="tabular-nums">{u.startsAt ? formatDate(u.startsAt) : "–"}</TableCell><TableCell className="tabular-nums">{u.expiresAt ? formatDate(u.expiresAt) : "–"}</TableCell><TableCell><div className="flex justify-end">{actions(u)}</div></TableCell></>
              : <><TableCell>{u.targetBatch}</TableCell>{plan}<TableCell className="tabular-nums">{u.examCount}</TableCell><TableCell className="tabular-nums">{formatDate(u.createdAt)}</TableCell></>}
          </TableRow>
        );
      })}
    </DataTable>
  );
}
