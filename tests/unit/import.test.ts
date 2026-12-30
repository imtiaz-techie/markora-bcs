import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { normaliseText, parseCorrectAnswer, parseQuestionCsv } from "@/lib/question-import";

const HEAD = "id,subject,topic,question,option_a,option_b,option_c,option_d,correct_answer,explanation\n";
const options = { A: "ঢাকা", B: "খুলনা", C: "সিলেট", D: "রাজশাহী" };

describe("parseQuestionCsv", () => {
  it("reads the official file: 50 questions, 10 subjects, Bangla intact", () => {
    const { rows, issues } = parseQuestionCsv(readFileSync("data/MARKORA_BCS_50_MCQ_Dataset.csv", "utf8"));
    expect(issues).toEqual([]);
    expect(rows).toHaveLength(50);
    expect(new Set(rows.map((r) => r.subject)).size).toBe(10);
    expect(rows[0].text).toBe("‘গীতাঞ্জলি’ কাব্যগ্রন্থের রচয়িতা কে?".normalize("NFC"));
    expect(rows[0].options.C).toBe("রবীন্দ্রনাথ ঠাকুর".normalize("NFC"));
  });
  it("accepts a BOM and quoted commas", () => {
    const { rows } = parseQuestionCsv(`\uFEFF${HEAD}1,S,T,"One, two?",a,b,c,d,b,"x, y"\n`);
    expect(rows[0]).toMatchObject({ text: "One, two?", correctOption: "B", explanation: "x, y" });
  });
  it("reports bad rows with their reason", () => {
    const { rows, issues } = parseQuestionCsv(`${HEAD}1,S,T,Q1,a,b,c,,A,\n2,S,T,Q2,a,b,c,d,E,\n3,S,T,Q3,a,a,c,d,A,\n4,S,T,Q4,a,b,c,d,A,\n4,S,T,Q5,a,b,c,d,A,\n6,S,T, q4 ?,a,b,c,d,A,\n`);
    expect(rows.map((r) => r.externalId)).toEqual(["4"]);
    expect(issues.map((i) => i.id)).toEqual(["1", "2", "3", "4", "6"]);
  });
  it("rejects a file without the expected columns", () => expect(() => parseQuestionCsv("id,question\n1,x\n")).toThrow(/missing columns/));
});

describe("parseCorrectAnswer", () => {
  it.each([["A", "A"], ["b", "B"], ["option_c", "C"], ["Option D", "D"], ["(a)", "A"], ["ঘ", "D"], ["সিলেট", "C"]])("%s means %s", (raw, key) => expect(parseCorrectAnswer(raw, options)).toBe(key));
  it("refuses to guess", () => expect(parseCorrectAnswer("বরিশাল", options)).toBeNull());
});

it("normaliseText ignores case, spacing and punctuation", () => expect(normaliseText("  Who wrote  ‘Hamlet’? ")).toBe(normaliseText("who wrote hamlet")));
