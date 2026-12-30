/** A question is mastered after this many correct retries in a row. One wrong retry resets the run. */
export const MASTERY_STREAK = 3;

export type MasteryState = { consecutiveCorrect: number; masteredAt: Date | null };

export function applyRetry(state: MasteryState, isCorrect: boolean, now = new Date()): MasteryState {
  if (!isCorrect) return { consecutiveCorrect: 0, masteredAt: null };
  const consecutiveCorrect = state.consecutiveCorrect + 1;
  return {
    consecutiveCorrect,
    masteredAt: state.masteredAt ?? (consecutiveCorrect >= MASTERY_STREAK ? now : null),
  };
}
