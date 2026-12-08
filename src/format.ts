// Dia = calendario de Montevideo, igual que el panel de Piloto. Todo con strings
// "YYYY-MM-DD" para no pelearse con las zonas horarias del celular.
export function todayLabel(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Montevideo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function toDate(label: string) {
  const [y, m, d] = label.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

export function addDays(label: string, days: number): string {
  const date = toDate(label);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function addMonths(label: string, months: number): string {
  const date = toDate(label);
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  return date.toISOString().slice(0, 10);
}

export function mondayOf(label: string): string {
  const weekday = (toDate(label).getUTCDay() + 6) % 7; // lunes = 0
  return addDays(label, -weekday);
}

export function monthBounds(label: string): { from: string; to: string } {
  const first = `${label.slice(0, 7)}-01`;
  const last = addDays(addMonths(first, 1), -1);
  return { from: first, to: last };
}

const WEEKDAY_FORMAT = new Intl.DateTimeFormat("es-UY", { timeZone: "UTC", weekday: "long" });
const LONG_FORMAT = new Intl.DateTimeFormat("es-UY", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const SHORT_FORMAT = new Intl.DateTimeFormat("es-UY", { timeZone: "UTC", day: "numeric", month: "long" });
const MONTH_FORMAT = new Intl.DateTimeFormat("es-UY", { timeZone: "UTC", month: "long", year: "numeric" });

export const longDate = (label: string) => LONG_FORMAT.format(toDate(label));
export const shortDate = (label: string) => SHORT_FORMAT.format(toDate(label));
export const monthName = (label: string) => MONTH_FORMAT.format(toDate(label));
export const weekdayName = (label: string) => WEEKDAY_FORMAT.format(toDate(label));
export const dayNumber = (label: string) => Number(label.slice(8, 10));

export function money(amount: number): string {
  return `$ ${new Intl.NumberFormat("es-UY", { maximumFractionDigits: 0 }).format(Math.round(amount))}`;
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
