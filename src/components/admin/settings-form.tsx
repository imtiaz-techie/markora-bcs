"use client";

import { Field, Panel } from "@/components/common";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch, useAction } from "@/lib/client";
import type { PlatformSettings } from "@/lib/validation";

type Row = [key: keyof PlatformSettings, label: string, hint?: string, step?: number];
const GROUPS: { title: string; description: string; rows: Row[] }[] = [
  { title: "Examinations", description: "Applies to exams started from now on. Running exams keep their rules.", rows: [
    ["fullMockQuestionCount", "Full Mock questions", "Uses the whole bank if it is smaller"], ["fullMockDurationMinutes", "Full Mock minutes"],
    ["quickQuestionCount", "Quick Run questions", "Uses the whole bank if it is smaller"], ["quickDurationMinutes", "Quick Run minutes"],
  ] },
  { title: "Marking", description: "Unanswered questions always score 0.", rows: [
    ["correctMark", "Marks for a right answer", undefined, 0.01], ["incorrectPenalty", "Marks lost for a wrong answer", undefined, 0.01], ["passPercentage", "Pass line (%)", "A practice target, not an official cut-off", 0.01],
  ] },
  { title: "Free plan limits", description: "Enforced by the server on every request.", rows: [
    ["freeDailyPracticeLimit", "Practice questions a day"], ["freeMonthlyMockLimit", "Full Mocks a month"], ["freeDailyCommuteLimit", "Quick Runs a day"], ["freeDailyRetryLimit", "Vault retries a day"], ["freeVaultVisibleLimit", "Vault mistakes shown"],
  ] },
  { title: "Pro plan", description: "Applies to new purchases.", rows: [["proDurationDays", "Length in days"], ["proPriceBdt", "Price in BDT (simulated)"]] },
];

export function SettingsForms({ settings }: { settings: PlatformSettings }) {
  return <div className="grid gap-4">{GROUPS.map((g) => <Group key={g.title} group={g} settings={settings} />)}</div>;
}

function Group({ group, settings }: { group: (typeof GROUPS)[number]; settings: PlatformSettings }) {
  const { pending, errors, run } = useAction();
  return (
    <Panel title={group.title} description={group.description}>
      <form noValidate onSubmit={(e) => {
        e.preventDefault();
        // An emptied box becomes null, so the server rejects it instead of reading it as 0.
        const body = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, v === "" ? null : Number(v)]));
        void run(() => apiFetch("/api/admin/settings", "PATCH", body), { success: `${group.title} saved.`, refresh: true });
      }}>
        <div className="grid gap-4 sm:grid-cols-2">{group.rows.map(([key, label, hint, step]) => <Field key={key} label={label} name={key} hint={hint} error={errors[key]}><Input id={key} name={key} type="number" inputMode="decimal" min={0} step={step ?? 1} defaultValue={settings[key]} aria-invalid={!!errors[key]} /></Field>)}</div>
        <Button type="submit" className="mt-5" disabled={pending}>{pending && <Spinner />}Save {group.title.toLowerCase()}</Button>
      </form>
    </Panel>
  );
}
