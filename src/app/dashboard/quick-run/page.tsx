import type { Metadata } from "next";
import { ExamIntro } from "@/components/exam-intro";

export const metadata: Metadata = { title: "Quick Commute Run" };
export default function QuickRunPage() {
  return <ExamIntro mode="QUICK_COMMUTE" description="A shorter exam made for one hand on a phone." />;
}
