import type { Metadata } from "next";
import { ExamIntro } from "@/components/exam-intro";

export const metadata: Metadata = { title: "Full Mock Exam" };
export default function MockExamPage() {
  return <ExamIntro mode="FULL_MOCK" description="The whole syllabus in one sitting." />;
}
