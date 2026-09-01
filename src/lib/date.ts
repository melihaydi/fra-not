// Small date utilities shared across Today / Calendar / Goals / Habits /
// Statistics so date math (and its edge cases) lives in exactly one place.

export function toISODate(d: Date): string {
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().split('T')[0];
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return toISODate(dt);
}

export function startOfWeek(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0=Sun
  const offset = day === 0 ? -6 : 1 - day; // Monday-start week
  return addDays(dateStr, offset);
}

export function startOfMonth(dateStr: string): string {
  const [y, m] = dateStr.split('-').map(Number);
  return toISODate(new Date(y, m - 1, 1));
}

export function isSameOrAfter(a: string, b: string): boolean {
  return a >= b;
}

export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  const da = new Date(ay, am - 1, ad).getTime();
  const db = new Date(by, bm - 1, bd).getTime();
  return Math.round((db - da) / 86400000);
}

const WEEKDAY_LABELS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
export function weekdayLabels(): string[] {
  return WEEKDAY_LABELS;
}

export function formatFriendlyDate(dateStr: string, locale = 'tr-TR'): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDate(dateStr: string, locale = 'tr-TR'): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}

export function last(n: number, unit: 'day' | 'week' | 'month'): string[] {
  const out: string[] = [];
  const today = todayISO();
  for (let i = n - 1; i >= 0; i--) {
    if (unit === 'day') out.push(addDays(today, -i));
    else if (unit === 'week') out.push(startOfWeek(addDays(today, -i * 7)));
    else out.push(startOfMonth(addDays(today, -i * 30)));
  }
  return out;
}
