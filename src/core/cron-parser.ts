export interface CronJob {
  id: string;
  name: string;
  schedule: string;  // Cron expression: "0 * * * *" (every hour)
  description: string;
  enabled: boolean;
  lastRun?: number;
  nextRun?: number;
  skillName?: string;  // Optional: which skill to use
  command?: string;    // Optional: command to execute
}

export interface CronJobResult {
  jobId: string;
  status: "success" | "failed";
  startTime: number;
  endTime: number;
  duration: number;
  output: string;
  error?: string;
}

export interface CronSchedule {
  minute: string;      // 0-59, * for any
  hour: string;        // 0-23
  dayOfMonth: string;  // 1-31
  month: string;       // 1-12
  dayOfWeek: string;   // 0-7 (0 and 7 = Sunday)
}

export function parseCronExpression(expression: string): CronSchedule {
  const parts = expression.trim().split(/\s+/);
  
  if (parts.length !== 5) {
    throw new Error(`Invalid cron expression: ${expression}. Expected 5 parts.`);
  }

  return {
    minute: parts[0],
    hour: parts[1],
    dayOfMonth: parts[2],
    month: parts[3],
    dayOfWeek: parts[4],
  };
}

export function shouldRunNow(schedule: CronSchedule, date: Date = new Date()): boolean {
  const minute = date.getMinutes();
  const hour = date.getHours();
  const dayOfMonth = date.getDate();
  const month = date.getMonth() + 1;
  const dayOfWeek = date.getDay();

  return (
    matchesCronPart(schedule.minute, minute, 0, 59) &&
    matchesCronPart(schedule.hour, hour, 0, 23) &&
    matchesCronPart(schedule.dayOfMonth, dayOfMonth, 1, 31) &&
    matchesCronPart(schedule.month, month, 1, 12) &&
    (matchesCronPart(schedule.dayOfWeek, dayOfWeek, 0, 7) ||
      matchesCronPart(schedule.dayOfWeek, dayOfWeek === 0 ? 7 : dayOfWeek, 0, 7))
  );
}

function matchesCronPart(part: string, value: number, min: number, max: number): boolean {
  // Handle wildcards
  if (part === "*") return true;

  // Handle lists (e.g., "1,3,5")
  if (part.includes(",")) {
    return part.split(",").some((p) => matchesCronPart(p.trim(), value, min, max));
  }

  // Handle ranges (e.g., "1-5")
  if (part.includes("-")) {
    const [start, end] = part.split("-").map(Number);
    return value >= start && value <= end;
  }

  // Handle steps (e.g., "*/5" or "0-23/2")
  if (part.includes("/")) {
    const [range, step] = part.split("/");
    const stepNum = Number(step);

    if (range === "*") {
      return (value - min) % stepNum === 0;
    }

    const [start, end] = range.split("-").map(Number);
    return value >= start && value <= end && (value - start) % stepNum === 0;
  }

  // Handle simple numbers
  return Number(part) === value;
}

export function getNextRunTime(schedule: CronSchedule): Date {
  const next = new Date();
  next.setSeconds(0);
  next.setMilliseconds(0);

  // Add 1 minute and start checking
  next.setMinutes(next.getMinutes() + 1);

  // Check up to 365 days in the future
  const maxDate = new Date(next.getTime() + 365 * 24 * 60 * 60 * 1000);

  while (next < maxDate) {
    if (shouldRunNow(schedule, next)) {
      return new Date(next);
    }
    next.setMinutes(next.getMinutes() + 1);
  }

  throw new Error("Could not calculate next run time");
}
