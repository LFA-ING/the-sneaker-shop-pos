export type ReportPeriod = "today" | "yesterday" | "week" | "month" | "year" | "custom";

export function getDateRange(
  period: ReportPeriod,
  customStart?: string,
  customEnd?: string
) {
  const start = new Date();
  const end = new Date();

  switch (period) {
    case "today":
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case "yesterday":
      start.setDate(start.getDate() - 1);
      start.setHours(0, 0, 0, 0);
      end.setDate(end.getDate() - 1);
      end.setHours(23, 59, 59, 999);
      break;
    case "week":
      start.setDate(start.getDate() - 7);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case "month":
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case "year":
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case "custom":
      if (customStart) {
        const [y, m, d] = customStart.split("-").map(Number);
        start.setFullYear(y, m - 1, d);
        start.setHours(0, 0, 0, 0);
      } else {
        start.setHours(0, 0, 0, 0);
      }
      if (customEnd) {
        const [y, m, d] = customEnd.split("-").map(Number);
        end.setFullYear(y, m - 1, d);
        end.setHours(23, 59, 59, 999);
      } else {
        end.setHours(23, 59, 59, 999);
      }
      break;
  }

  return { start: start.toISOString(), end: end.toISOString() };
}
