function parseTime(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(value.trim());
  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();
  if (minutes > 59 || hours > (meridiem ? 12 : 23)) return null;
  if (meridiem) {
    if (hours < 1) return null;
    hours = (hours % 12) + (meridiem === "PM" ? 12 : 0);
  }
  return hours * 60 + minutes;
}

export function calculateWeeklyWorkingHours(
  weeklyWorkingDays: number,
  workingHours: string,
): number {
  const match = /^\s*(.*?)\s*(?:-|–|—|to)\s*(.*?)\s*$/i.exec(workingHours);
  let dailyHours: number;
  if (match) {
    const start = parseTime(match[1]);
    const end = parseTime(match[2]);
    if (start === null || end === null || start === end) return 0;
    const dailyMinutes =
      end > start ? end - start : end + 24 * 60 - start;
    dailyHours = dailyMinutes / 60;
  } else {
    const duration = /^\s*(\d+(?:[.,]\d+)?)\s*(?:hours?|hrs?|h|ساعة|ساعات)?\s*$/i.exec(
      workingHours,
    );
    if (!duration) return 0;
    dailyHours = Number(duration[1].replace(",", "."));
    if (!Number.isFinite(dailyHours) || dailyHours < 0 || dailyHours > 24) {
      return 0;
    }
  }
  const days = Number.isFinite(weeklyWorkingDays)
    ? Math.max(0, weeklyWorkingDays)
    : 0;
  return Math.round(dailyHours * days * 100) / 100;
}
