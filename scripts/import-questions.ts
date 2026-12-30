/**
 * Imports MCQs from CSV. Usage:
 *   npm run db:import                                  official dataset if present, otherwise the sample
 *   npm run db:import -- path/to/file.csv              a specific file
 *   npm run db:import -- file.csv --archive-missing    also retire imported questions that are not in the file
 *   npm run db:import -- file.csv --dry-run            validate only
 */
import "dotenv/config";
import { existsSync, readFileSync } from "node:fs";
import { parseQuestionCsv } from "@/lib/question-import";
import { db } from "@/server/db";
import { importQuestions } from "@/server/questions";

const OFFICIAL = "data/MARKORA_BCS_50_MCQ_Dataset.csv";
const SAMPLE = "data/sample-bcs-50-mcq.csv";

export async function runImport(args: string[]) {
  const file = args.find((a) => !a.startsWith("--")) ?? (existsSync(OFFICIAL) ? OFFICIAL : SAMPLE);
  // fatal: a file saved in another encoding must stop here, not fill the bank with broken Bangla.
  const csv = new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(file));
  const { rows, issues } = parseQuestionCsv(csv);
  console.log(`${file}: ${rows.length} valid questions in ${new Set(rows.map((r) => r.subject)).size} subjects.`);
  if (file === SAMPLE) console.log("Note: this is the bundled sample, not the official dataset. See data/README.md.");
  for (const i of issues) console.error(`  line ${i.line} (${i.id || "no id"}): ${i.message}`);
  if (issues.length) throw new Error(`${issues.length} invalid rows. Nothing was imported.`);
  if (args.includes("--dry-run")) return;
  const report = await importQuestions(rows, { archiveMissing: args.includes("--archive-missing") });
  console.log(`Created ${report.created}, updated ${report.updated}, archived ${report.archived}, skipped ${report.skipped.length}.`);
  for (const s of report.skipped) console.log(`  skipped ${s.id}: ${s.message}`);
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/import-questions.ts")) {
  runImport(process.argv.slice(2))
    .catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; })
    .finally(() => db.$disconnect());
}
