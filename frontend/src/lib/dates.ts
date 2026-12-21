/** The box is in Buenos Aires: dates and times are always shown in that time zone. */
export const BOX_TZ = "America/Argentina/Buenos_Aires";

const dayKeyFormat = new Intl.DateTimeFormat("en-CA", { timeZone: BOX_TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const timeFormat = new Intl.DateTimeFormat("es-AR", { timeZone: BOX_TZ, hour: "2-digit", minute: "2-digit", hour12: false });
const longDayFormat = new Intl.DateTimeFormat("es-AR", { timeZone: BOX_TZ, weekday: "long", day: "numeric", month: "long" });

/** "2026-12-21" for the box's local day of an instant. */
export function dayKey(instant: string | Date): string {
  return dayKeyFormat.format(new Date(instant));
}

export function timeOf(instant: string): string {
  return timeFormat.format(new Date(instant));
}

export function longDay(instant: string): string {
  return longDayFormat.format(new Date(instant));
}

/** The next `count` days starting today, as day keys. */
export function nextDays(count: number): string[] {
  const [y, m, d] = dayKey(new Date()).split("-").map(Number);
  return Array.from({ length: count }, (_, i) => new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10));
}

const chipWeekday = new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", weekday: "short" });
const chipDay = new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", day: "numeric" });
const titleDay = new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });

export function dayChip(key: string) {
  const date = new Date(`${key}T12:00:00Z`);
  return { weekday: chipWeekday.format(date).replace(".", ""), day: chipDay.format(date) };
}

export function dayTitle(key: string): string {
  return titleDay.format(new Date(`${key}T12:00:00Z`));
}

/** Buenos Aires has no daylight saving time, so local time is always UTC-3. */
export function boxLocalToInstant(date: string, time: string): string {
  return new Date(`${date}T${time}:00-03:00`).toISOString();
}
