import type { SimpleExplanation, StudyStrategy, WeaknessReport } from "./ai-content";
import type { Breakdown, Lang, OptionKey } from "./types";

/**
 * Rule-based content used when no model is available. It is built only from the user's own numbers
 * and the stored explanation, and the UI always labels it as fallback content.
 */
type Stats = {
  examCount: number; average: number | null; history: { percentage: number }[]; subjects: Breakdown[]; topics: Breakdown[];
  totals: { correct: number; incorrect: number; unanswered: number };
};

const weakTopics = (s: Stats, n: number) => s.topics.filter((t) => t.accuracy < 80).slice(0, n);

export function fallbackWeakness(s: Stats, lang: Lang): WeaknessReport {
  const bn = lang === "BN";
  const weak = weakTopics(s, 5);
  const patterns: string[] = [];
  const { correct, incorrect, unanswered } = s.totals;
  const total = correct + incorrect + unanswered;
  if (incorrect > unanswered) {
    patterns.push(bn
      ? `আপনি ${incorrect}টি প্রশ্নে ভুল করেছেন, আর ${unanswered}টি ফাঁকা রেখেছেন। অনুমাননির্ভর উত্তর নেগেটিভ মার্কিং বাড়াচ্ছে।`
      : `You answered ${incorrect} questions wrongly and left ${unanswered} blank. Guessing is feeding the negative marking.`);
  } else if (unanswered > 0) {
    patterns.push(bn
      ? `মোট ${total}টি প্রশ্নের মধ্যে ${unanswered}টি ফাঁকা ছিল। আত্মবিশ্বাস ও গতি বাড়ানো দরকার।`
      : `You left ${unanswered} of ${total} questions blank. Coverage and pace need work.`);
  }
  if (s.history.length >= 2) {
    const diff = Math.round((s.history.at(-1)!.percentage - s.history[0].percentage) * 10) / 10;
    if (diff > 0) patterns.push(bn ? `বিশ্লেষিত প্রথম পরীক্ষার তুলনায় সর্বশেষ স্কোর ${diff} শতাংশ-পয়েন্ট বেড়েছে।` : `Your latest score is ${diff} percentage points above the first exam analysed.`);
    else if (diff < 0) patterns.push(bn ? `বিশ্লেষিত প্রথম পরীক্ষার তুলনায় সর্বশেষ স্কোর ${-diff} শতাংশ-পয়েন্ট কমেছে।` : `Your latest score is ${-diff} percentage points below the first exam analysed.`);
  }
  return {
    headline: weak.length
      ? bn ? `সবচেয়ে বেশি মনোযোগ দরকার: ${weak[0].name} (${weak[0].subject})।` : `Start with ${weak[0].name} (${weak[0].subject}).`
      : bn ? "সব টপিকে আপনার সঠিকতার হার ৮০% বা তার বেশি।" : "You are at 80% or better in every topic so far.",
    weakAreas: weak.map((t) => ({
      area: `${t.name} · ${t.subject}`,
      evidence: bn
        ? `${t.total}টির মধ্যে ${t.correct}টি সঠিক (${t.accuracy}%), ${t.incorrect}টি ভুল, ${t.unanswered}টি ফাঁকা।`
        : `${t.correct} of ${t.total} correct (${t.accuracy}%), ${t.incorrect} wrong, ${t.unanswered} blank.`,
      advice: t.unanswered > t.incorrect
        ? bn ? "ফাঁকা বেশি, অর্থাৎ মৌলিক ধারণায় ঘাটতি আছে। আগে টপিকটি পড়ুন, তারপর অনুশীলন করুন।" : "Mostly blanks, which points to a gap in basics. Read the topic first, then practise."
        : bn ? "ভুল বেশি, অর্থাৎ ধারণা গুলিয়ে যাচ্ছে। Mistake Vault থেকে প্রশ্নগুলো আবার চেষ্টা করুন।" : "Mostly wrong answers, which points to mixed-up ideas. Retry these from the Mistake Vault.",
    })),
    patterns,
  };
}

export function fallbackStrategy(s: Stats, lang: Lang): StudyStrategy {
  const bn = lang === "BN";
  const weak = weakTopics(s, 5);
  const targets = weak.length ? weak : s.topics.slice(0, 5);
  const plan = targets.map((t, i) => ({
    day: bn ? `দিন ${(i + 1).toLocaleString("bn-BD")}` : `Day ${i + 1}`,
    focus: `${t.name} · ${t.subject}`,
    task: bn ? "৩০ মিনিট পড়ুন, এরপর এই টপিকের সব অনুশীলন প্রশ্ন দিন এবং ভুলগুলোর ব্যাখ্যা পড়ুন।" : "Read for 30 minutes, then answer every practice question on this topic and review each explanation.",
  }));
  const day = (n: number) => (bn ? `দিন ${n.toLocaleString("bn-BD")}` : `Day ${n}`);
  plan.push({ day: day(plan.length + 1), focus: "Mistake Vault", task: bn ? "আয়ত্ত না হওয়া প্রশ্নগুলো আবার চেষ্টা করুন। টানা ৩ বার সঠিক হলে প্রশ্নটি আয়ত্ত হয়।" : "Retry your unmastered questions. Three correct in a row masters a question." });
  plan.push({ day: day(plan.length + 1), focus: "Quick Commute Run", task: bn ? "একটি পরীক্ষা দিন এবং আগের স্কোরের সঙ্গে তুলনা করুন।" : "Take one run and compare the score with your last one." });

  const { incorrect, unanswered } = s.totals;
  const examTactics = incorrect > unanswered
    ? [
        bn ? "অন্তত দুটি অপশন বাদ দিতে না পারলে প্রশ্নটি ফাঁকা রাখুন।" : "Leave a question blank unless you can rule out at least two options.",
        bn ? "সন্দেহ থাকলে Mark for Review দিন এবং শেষে ফিরে আসুন।" : "Mark doubtful questions for review and come back at the end.",
      ]
    : [
        bn ? "প্রথম দফায় জানা প্রশ্নগুলো শেষ করুন, দ্বিতীয় দফায় বাকিগুলো দেখুন।" : "Answer what you know on the first pass, then use a second pass for the rest.",
        bn ? "দুটি অপশন বাদ দিতে পারলে উত্তর দেওয়া সাধারণত লাভজনক।" : "If you can rule out two options, answering usually pays off.",
      ];
  return {
    headline: s.average === null ? "" : bn ? `গড় স্কোর ${s.average}%। এক সপ্তাহের পরিকল্পনা নিচে দেওয়া হলো।` : `Your average is ${s.average}%. Here is a one-week plan built on your weakest topics.`,
    plan, examTactics,
  };
}

export function fallbackExplanation(
  q: { text: string; topic: string; options: Record<OptionKey, string>; correctOption: OptionKey; explanation: string }, lang: Lang,
): SimpleExplanation {
  const answer = q.options[q.correctOption];
  const bn = lang === "BN";
  return {
    correctAnswer: `${q.correctOption}. ${answer}`,
    why: q.explanation || (bn ? "এই প্রশ্নের জন্য কোনো সংরক্ষিত ব্যাখ্যা নেই।" : "No stored explanation exists for this question."),
    simply: bn ? `মনে রাখুন: “${q.topic}” টপিকের এই প্রশ্নের উত্তর “${answer}”।` : `Keep one fact from this ${q.topic} question: the answer is “${answer}”.`,
    example: bn
      ? `নিজেকে যাচাই করুন: অপশন ঢেকে প্রশ্নটি পড়ুন — “${q.text}” — এবং উত্তরটি বলুন: “${answer}”। কাল আবার করুন।`
      : `Test yourself: cover the options, read “${q.text}” and say “${answer}” from memory. Repeat tomorrow.`,
  };
}
