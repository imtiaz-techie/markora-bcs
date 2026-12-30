"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDate } from "@/lib/dates";
import type { Breakdown } from "@/lib/types";

const SERIES = [
  { key: "correct", label: "Correct", color: "var(--correct)" },
  { key: "incorrect", label: "Wrong", color: "var(--wrong)" },
  { key: "unanswered", label: "Blank", color: "var(--blank)" },
] as const;
const tick = { fill: "var(--muted-foreground)", fontSize: 13 };
const tipBox = "rounded-lg border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md";
const short = (s: string) => (s.length > 18 ? `${s.slice(0, 17)}…` : s);

/** Correct, wrong and blank per subject. The table underneath carries every number without hovering. */
export function SubjectChart({ data }: { data: Breakdown[] }) {
  return (
    <figure>
      <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        {SERIES.map((s) => <li key={s.key} className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px]" style={{ background: s.color }} />{s.label}</li>)}
      </ul>
      <div style={{ height: data.length * 36 + 32 }} aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 300 }}>
          <BarChart data={data} layout="vertical" margin={{ left: 0, right: 8, top: 0, bottom: 0 }} barSize={16} accessibilityLayer={false}>
            <CartesianGrid horizontal={false} stroke="var(--border)" />
            <XAxis type="number" domain={[0, "dataMax"]} allowDecimals={false} tick={tick} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="name" width={128} tick={tick} tickFormatter={short} axisLine={false} tickLine={false} interval={0} />
            <Tooltip cursor={{ fill: "var(--muted)" }} content={({ active, payload }) => {
              const d = payload?.[0]?.payload as Breakdown | undefined;
              return active && d ? <div className={tipBox}><p className="font-semibold">{d.name}</p>{SERIES.map((s) => <p key={s.key}>{s.label}: {d[s.key]}</p>)}<p>Accuracy: {d.accuracy}%</p></div> : null;
            }} />
            {SERIES.map((s) => <Bar key={s.key} dataKey={s.key} stackId="a" fill={s.color} stroke="var(--card)" strokeWidth={2} isAnimationActive={false} />)}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

/** Score over time against the pass line. */
export function TrendChart({ data, passPercentage }: { data: { id: string; date: string; percentage: number; mode: string }[]; passPercentage: number }) {
  const points = data.map((d, i) => ({ ...d, n: i + 1 }));
  const low = Math.min(0, ...data.map((d) => d.percentage));
  const last = points.length - 1;
  return (
    <figure>
      <div className="h-64" role="img" aria-label={`Score per exam, oldest first: ${data.map((d) => `${d.percentage}%`).join(", ")}. Pass line ${passPercentage}%.`}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 256 }}>
          <LineChart data={points} margin={{ left: 0, right: 28, top: 20, bottom: 0 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="n" tick={tick} axisLine={{ stroke: "var(--border)" }} tickLine={false} tickFormatter={(n) => `#${n}`} padding={{ left: 16, right: 16 }} />
            <YAxis domain={[Math.floor(low / 25) * 25, 100]} tickFormatter={(v) => `${v}%`} tick={tick} width={48} axisLine={false} tickLine={false} />
            <ReferenceLine y={passPercentage} stroke="var(--muted-foreground)" strokeWidth={1.5} strokeDasharray="6 4" label={{ value: `Pass line ${passPercentage}%`, position: "insideTopLeft", fill: "var(--muted-foreground)", fontSize: 13 }} />
            <Tooltip content={({ active, payload }) => {
              const d = payload?.[0]?.payload as (typeof points)[number] | undefined;
              return active && d ? <div className={tipBox}><p className="font-semibold">{d.percentage}%</p><p>{d.mode}</p><p className="text-muted-foreground">{formatDate(d.date)}</p></div> : null;
            }} />
            <Line
              dataKey="percentage" stroke="var(--primary)" strokeWidth={2} strokeLinecap="round" isAnimationActive={false}
              dot={{ r: 4.5, fill: "var(--primary)", stroke: "var(--card)", strokeWidth: 2 }} activeDot={{ r: 6, stroke: "var(--card)", strokeWidth: 2 }}
              label={({ x, y, index, value }) => index === last ? <text x={Number(x)} y={Number(y) - 12} textAnchor="middle" fill="var(--foreground)" fontSize={14} fontWeight={600}>{value}%</text> : <g />}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

export function BreakdownTable({ rows, label, showSubject }: { rows: Breakdown[]; label: string; showSubject?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="py-2 pr-3 font-medium">{label}</th><th className="px-1.5 py-2 text-right font-medium sm:px-2">Correct</th><th className="px-1.5 py-2 text-right font-medium sm:px-2">Wrong</th>
            <th className="px-1.5 py-2 text-right font-medium sm:px-2">Blank</th><th className="py-2 pl-1.5 text-right font-medium"><span aria-hidden="true" className="sm:hidden">%</span><span className="max-sm:sr-only">Accuracy</span></th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.map((r) => (
            <tr key={`${r.subject}/${r.name}`} className="border-b last:border-0">
              <th scope="row" className="py-2.5 pr-3 text-left font-medium">{r.name}{showSubject && <span className="block font-normal text-muted-foreground">{r.subject}</span>}</th>
              <td className="px-1.5 text-right sm:px-2">{r.correct}</td><td className="px-1.5 text-right sm:px-2">{r.incorrect}</td><td className="px-1.5 text-right sm:px-2">{r.unanswered}</td>
              <td className="pl-1.5 text-right font-semibold">{r.accuracy}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
