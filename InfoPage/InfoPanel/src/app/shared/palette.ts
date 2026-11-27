/** Цвета рядов температуры: график и карточки используют одну палитру. */
export const SERIES_COLORS = [
  '#3fe0c0',
  '#7aa2ff',
  '#ffb454',
  '#ff7ab6',
  '#a78bfa',
  '#5eead4',
] as const;

export function seriesColor(index: number): string {
  return SERIES_COLORS[index % SERIES_COLORS.length];
}
