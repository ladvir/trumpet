import type { SymbolEvent } from './score';

export type StaffRow = { label: string; cells: (SymbolEvent | null)[] };
export type System = {
  bar: number; barLabel: string; signature: string; at: number; rows: StaffRow[]; first: boolean; last: boolean;
  starts: number[]; end: number;
};

// One column per onset. Separate chord tones vertically so each has its own fingering.
export function systems(symbols: SymbolEvent[], columns: number) {
  const bars = new Map<number, Map<number, SymbolEvent[]>>();
  for (const symbol of symbols) {
    const bar = bars.get(symbol.bar) ?? new Map<number, SymbolEvent[]>();
    const key = Math.round(symbol.at * 1e6);
    const onset = bar.get(key) ?? [];
    onset.push(symbol);
    bar.set(key, onset);
    bars.set(symbol.bar, bar);
  }
  const result: System[] = [];
  for (const [bar, times] of bars) {
    const all = [...times.values()].sort((a, b) => a[0].at - b[0].at);
    for (let i = 0; i < all.length; i += columns) {
      const slice = all.slice(i, i + columns);
      const rows = new Map<string, StaffRow>();
      slice.forEach((onset, column) => {
        const counts = new Map<string, number>();
        for (const symbol of onset) {
          const voice = `${symbol.part}.${symbol.voice}`;
          const rank = counts.get(voice) ?? 0;
          counts.set(voice, rank + 1);
          const id = `${voice}:${rank}`;
          const row = rows.get(id) ?? { label: voice, cells: Array(slice.length).fill(null) };
          row.cells[column] = symbol;
          rows.set(id, row);
        }
      });
      const { signature, at, barLabel } = slice[0][0];
      const starts = slice.map(notes => notes[0].at);
      const end = slice.reduce((max, notes) => notes.reduce((t, n) => Math.max(t, n.at + n.duration), max), at);
      result.push({ bar, barLabel, signature, at, starts, end, rows: [...rows.values()], first: i === 0, last: i + columns >= all.length });
    }
  }
  for (let i = 0; i + 1 < result.length; i++) result[i].end = result[i + 1].at;
  return result;
}

// Equal-width cells can hold unequal durations. Interpolate between the actual onset anchors.
export function readingPosition(line: System, time: number) {
  const { starts, end } = line;
  let i = 0;
  while (i + 1 < starts.length && time >= starts[i + 1]) i++;
  const span = (starts[i + 1] ?? end) - starts[i];
  const progress = span > 0 ? Math.min(1, Math.max(0, (time - starts[i]) / span)) : 0;
  return (i + .5 + progress * (i === starts.length - 1 ? .5 : 1)) / starts.length;
}

export const sounding = (note: SymbolEvent, time: number) => note.at <= time && time < note.at + note.duration;

export function currentSystem(lines: System[], time: number) {
  let low = 0, high = lines.length;
  while (low + 1 < high) {
    const middle = (low + high) >> 1;
    if (lines[middle].at <= time) low = middle;
    else high = middle;
  }
  return low;
}
