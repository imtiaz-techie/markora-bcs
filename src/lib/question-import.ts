import { parse } from "csv-parse/sync";
import { z } from "zod";
import { OPTION_KEYS, type OptionKey } from "./types";

const COLUMNS = ["id", "subject", "topic", "question", "option_a", "option_b", "option_c", "option_d", "correct_answer", "explanation"] as const;
const BANGLA_KEYS: Record<string, OptionKey> = { ক: "A", খ: "B", গ: "C", ঘ: "D" };

export type ImportRow = {
  externalId: string; subject: string; topic: string; text: string;
  options: Record<OptionKey, string>; correctOption: OptionKey; explanation: string;
};
export type ImportIssue = { line: number; id: string; message: string };

/** Case, spacing, punctuation and Unicode form are ignored when comparing questions. */
export function normaliseText(text: string): string {
  return text.normalize("NFC").toLowerCase().replace(/[\s\p{P}]+/gu, " ").trim();
}

/** Accepts "A", "b", "option_c", "ঘ" or the full text of the right option. */
export function parseCorrectAnswer(raw: string, options: Record<OptionKey, string>): OptionKey | null {
  const value = raw.normalize("NFC").trim();
  const letter = value.replace(/^option[\s_-]*/i, "").replace(/[().]/g, "").trim();
  if (/^[a-d]$/i.test(letter)) return letter.toUpperCase() as OptionKey;
  if (BANGLA_KEYS[letter]) return BANGLA_KEYS[letter];
  const matches = OPTION_KEYS.filter((k) => options[k].toLowerCase() === value.toLowerCase());
  return matches.length === 1 ? matches[0] : null;
}

const text = (label: string, max: number) => z.string().trim().min(1, `${label} is empty`).max(max, `${label} is too long`);
const rowSchema = z.object({
  id: text("id", 64), subject: text("subject", 120), topic: text("topic", 120), question: text("question", 2000),
  option_a: text("option_a", 500), option_b: text("option_b", 500), option_c: text("option_c", 500), option_d: text("option_d", 500),
  correct_answer: text("correct_answer", 500), explanation: z.string().trim().max(4000).default(""),
});

export function parseQuestionCsv(csv: string): { rows: ImportRow[]; issues: ImportIssue[] } {
  const records = parse(csv.normalize("NFC"), {
    bom: true, columns: (h: string[]) => h.map((c) => c.trim().toLowerCase()), skip_empty_lines: true, info: true,
  }) as unknown as { record: Record<string, string>; info: { lines: number } }[];

  const rows: ImportRow[] = [];
  const issues: ImportIssue[] = [];
  if (records.length > 0) {
    const missing = COLUMNS.filter((c) => !(c in records[0].record));
    if (missing.length) throw new Error(`CSV is missing columns: ${missing.join(", ")}`);
  }

  const ids = new Set<string>();
  const texts = new Set<string>();
  for (const { record, info } of records) {
    const fail = (message: string) => issues.push({ line: info.lines, id: record.id ?? "", message });
    const parsed = rowSchema.safeParse(record);
    if (!parsed.success) { fail(parsed.error.issues.map((i) => i.message).join("; ")); continue; }
    const r = parsed.data;
    const options = { A: r.option_a, B: r.option_b, C: r.option_c, D: r.option_d };
    if (new Set(Object.values(options).map((o) => o.toLowerCase())).size < 4) { fail("Options are not all different"); continue; }
    const correctOption = parseCorrectAnswer(r.correct_answer, options);
    if (!correctOption) { fail(`Cannot match correct_answer "${r.correct_answer}" to an option`); continue; }
    if (ids.has(r.id)) { fail("Duplicate id in file"); continue; }
    const key = normaliseText(r.question);
    if (texts.has(key)) { fail("Duplicate question in file"); continue; }
    ids.add(r.id);
    texts.add(key);
    rows.push({ externalId: r.id, subject: r.subject, topic: r.topic, text: r.question, options, correctOption, explanation: r.explanation });
  }
  return { rows, issues };
}
