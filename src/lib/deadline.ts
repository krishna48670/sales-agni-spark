// Pure helper for the trainee 20-day program deadline.
// Timezone: compute in IST so "Day X" is stable regardless of hour.

const IST_OFFSET_MIN = 330;

function toIstMidnight(d: Date): Date {
  const utcMs = d.getTime() + IST_OFFSET_MIN * 60_000;
  const istMidnight = Math.floor(utcMs / 86_400_000) * 86_400_000;
  return new Date(istMidnight - IST_OFFSET_MIN * 60_000);
}

export type DeadlineInfo = {
  started: boolean;
  deadlineDays: number;
  startedAt: Date | null;
  deadline: Date | null;
  dayNumber: number; // 1-based, capped display "Day X of N"
  daysLeft: number; // negative when overdue
  overdue: boolean;
  overdueBy: number; // 0 if not overdue
};

export function computeDeadline(
  startedAtIso: string | null | undefined,
  deadlineDays: number | null | undefined,
): DeadlineInfo {
  const days = deadlineDays && deadlineDays > 0 ? deadlineDays : 20;
  if (!startedAtIso) {
    return {
      started: false,
      deadlineDays: days,
      startedAt: null,
      deadline: null,
      dayNumber: 0,
      daysLeft: days,
      overdue: false,
      overdueBy: 0,
    };
  }
  const startedAt = new Date(startedAtIso);
  const startIst = toIstMidnight(startedAt);
  const todayIst = toIstMidnight(new Date());
  const elapsed = Math.floor((todayIst.getTime() - startIst.getTime()) / 86_400_000);
  const dayNumber = elapsed + 1;
  const daysLeft = days - elapsed;
  const deadline = new Date(startIst.getTime() + days * 86_400_000);
  return {
    started: true,
    deadlineDays: days,
    startedAt,
    deadline,
    dayNumber,
    daysLeft,
    overdue: daysLeft < 0,
    overdueBy: daysLeft < 0 ? -daysLeft : 0,
  };
}
