/**
 * Форматирование без Intl: серверный пререндер и браузер должны выдавать
 * идентичную разметку, иначе Angular сообщит о hydration mismatch.
 */
export function formatTemperature(value: number): string {
  return `${value.toFixed(1).replace('.', ',')} °C`;
}

export function formatDelta(value: number): string {
  const rounded = Math.abs(value) < 0.05 ? 0 : value;
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '±';
  return `${sign}${Math.abs(rounded).toFixed(1).replace('.', ',')}`;
}

export function formatPercent(value: number): string {
  return `${Math.round(value)} %`;
}

export function formatClock(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

/** Подпись относительного времени для оси графика: 0 → «0», 600000 → «-10м». */
export function formatRelativeTime(offsetMs: number): string {
  const minutes = Math.round(offsetMs / 60_000);
  return minutes === 0 ? '0' : `-${minutes}м`;
}
