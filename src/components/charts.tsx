"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDate } from "@/lib/dates";
import type { Breakdown } from "@/lib/types";

const SERIES = [
  { key: "correct", label: "Correct", color: "var(--correct)" },
  { key: "incorrect", label: "Wrong", color: "var(--wrong)" },
  { key: "unanswered", label: "Blank", color: "var(--blank)" },
] as const;
const tick = { fill: "var(--muted-foreground)", fontSize: 12 };
const tipBox = "rounded-lg border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-raised tabular-nums";
/** Recharts' "auto" skips the entrance animation for people who prefer reduced motion. */
const motion = { isAnimationActive: "auto", animationDuration: 700, animationEasing: "ease-out" } as const;

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
      {items.map((s) => <li key={s.label} className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px]" style={{ background: s.color }} />{s.label}</li>)}
    </ul>
  );
}

/** Correct, wrong and blank per subject. A table always sits beside it with every number. */
export function SubjectChart({ data }: { data: Breakdown[] }) {
  return (
    <figure>
      <Legend items={[...SERIES]} />
      <div className="mt-3" style={{ height: data.length * 38 + 28 }} aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 300 }}>
          <BarChart data={data} layout="vertical" margin={{ left: 0, right: 8, top: 0, bottom: 0 }} barSize={14} accessibilityLayer={false}>
            <CartesianGrid horizontal={false} stroke="var(--border)" />
            <XAxis type="number" domain={[0, "dataMax"]} allowDecimals={false} tick={tick} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="name" width={136} tick={tick} axisLine={false} tickLine={false} interval={0} />
            <Tooltip cursor={{ fill: "var(--muted)" }} content={({ active, payload }) => {
              const d = payload?.[0]?.payload as Breakdown | undefined;
              return active && d ? <div className={tipBox}><p className="font-semibold">{d.name}</p>{SERIES.map((s) => <p key={s.key}>{s.label}: {d[s.key]}</p>)}<p>Accuracy: {d.accuracy}%</p></div> : null;
            }} />
            {SERIES.map((s) => <Bar key={s.key} dataKey={s.key} stackId="a" fill={s.color} stroke="var(--card)" strokeWidth={2} radius={3} {...motion} />)}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

/** How the answers split. The count of each part is written beside the ring, so colour is never the only cue. */
export function AnswerDonut({ correct, incorrect, unanswered, children }: { correct: number; incorrect: number; unanswered: number; children?: React.ReactNode }) {
  const values = { correct, incorrect, unanswered };
  const data = SERIES.map((s) => ({ ...s, value: values[s.key] })).filter((s) => s.value > 0);
  return (
    <div className="relative size-44 shrink-0" role="img" aria-label={SERIES.map((s) => `${s.label} ${values[s.key]}`).join(", ")}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 176, height: 176 }}>
        <PieChart accessibilityLayer={false}>
          <Pie data={data} dataKey="value" nameKey="label" innerRadius="72%" outerRadius="100%" startAngle={90} endAngle={-270} stroke="var(--card)" strokeWidth={3} {...motion}>
            {data.map((d) => <Cell key={d.key} fill={d.color} />)}
          </Pie>
          <Tooltip content={({ active, payload }) => (active && payload?.[0] ? <div className={tipBox}>{String(payload[0].name)}: {String(payload[0].value)}</div> : null)} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  );
}

/** Score over time against the pass line. */
export function TrendChart({ data, passPercentage, className = "h-64" }: { data: { id: string; date: string; percentage: number; mode: string }[]; passPercentage: number; className?: string }) {
  const points = data.map((d, i) => ({ ...d, n: i + 1 }));
  const low = Math.min(0, ...data.map((d) => d.percentage));
  const last = points.length - 1;
  return (
    <figure>
      <div className={className} role="img" aria-label={`Score per exam, oldest first: ${data.map((d) => `${d.percentage}%`).join(", ")}. Pass line ${passPercentage}%.`}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 256 }}>
          <AreaChart data={points} margin={{ left: 0, right: 28, top: 20, bottom: 0 }} accessibilityLayer={false}>
            <defs><linearGradient id="score-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity={0.2} /><stop offset="100%" stopColor="var(--primary)" stopOpacity={0} /></linearGradient></defs>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="n" tick={tick} axisLine={{ stroke: "var(--border)" }} tickLine={false} tickFormatter={(n) => `#${n}`} padding={{ left: 16, right: 16 }} />
            <YAxis domain={[Math.floor(low / 25) * 25, 100]} tickFormatter={(v) => `${v}%`} tick={tick} width={44} axisLine={false} tickLine={false} />
            <ReferenceLine y={passPercentage} stroke="var(--muted-foreground)" strokeWidth={1.5} strokeDasharray="5 4" label={{ value: `Pass line ${passPercentage}%`, position: "insideTopLeft", fill: "var(--muted-foreground)", fontSize: 12 }} />
            <Tooltip cursor={{ stroke: "var(--input)" }} content={({ active, payload }) => {
              const d = payload?.[0]?.payload as (typeof points)[number] | undefined;
              return active && d ? <div className={tipBox}><p className="font-semibold">{d.percentage}%</p><p>{d.mode}</p><p className="text-muted-foreground">{formatDate(d.date)}</p></div> : null;
            }} />
            <Area
              dataKey="percentage" stroke="var(--primary)" strokeWidth={2.25} strokeLinecap="round" fill="url(#score-fill)" baseValue="dataMin" {...motion}
              dot={{ r: 4.5, fill: "var(--primary)", fillOpacity: 1, stroke: "var(--card)", strokeWidth: 2 }} activeDot={{ r: 6, stroke: "var(--card)", strokeWidth: 2 }}
              label={({ x, y, index, value }) => index === last ? <text x={Number(x)} y={Number(y) - 12} textAnchor="middle" fill="var(--foreground)" fontSize={14} fontWeight={600}>{value}%</text> : <g />}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

/** Exams handed in and new accounts per day, for the admin overview. */
export function ActivityChart({ data }: { data: { date: string; exams: number; signups: number }[] }) {
  const bars = [{ key: "exams", label: "Exams submitted", color: "var(--primary)" }, { key: "signups", label: "New accounts", color: "var(--teal)" }] as const;
  const day = (d: string) => formatDate(d).replace(/ \d{4}$/, "");
  return (
    <figure>
      <Legend items={[...bars]} />
      <div className="mt-3 h-56" role="img" aria-label={data.map((d) => `${day(d.date)}: ${d.exams} exams, ${d.signups} new accounts`).join(". ")}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 224 }}>
          <BarChart data={data} margin={{ left: 0, right: 4, top: 8, bottom: 0 }} barGap={2} barCategoryGap="24%" accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="date" tick={tick} tickFormatter={day} axisLine={{ stroke: "var(--border)" }} tickLine={false} minTickGap={16} />
            <YAxis allowDecimals={false} tick={tick} width={32} axisLine={false} tickLine={false} />
            <Tooltip cursor={{ fill: "var(--muted)" }} content={({ active, payload }) => {
              const d = payload?.[0]?.payload as (typeof data)[number] | undefined;
              return active && d ? <div className={tipBox}><p className="font-semibold">{formatDate(d.date)}</p>{bars.map((b) => <p key={b.key}>{b.label}: {d[b.key]}</p>)}</div> : null;
            }} />
            {bars.map((b) => <Bar key={b.key} dataKey={b.key} fill={b.color} radius={[4, 4, 0, 0]} maxBarSize={18} {...motion} />)}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
