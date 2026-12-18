import { DOMParser, type Element } from '@xmldom/xmldom';
import { strFromU8, unzipSync } from 'fflate';

export type Tone = { midi: number; at: number; duration: number };
export type SymbolEvent = Omit<Tone, 'midi'> & {
  midi: number | null; part: number; bar: number; barLabel: string; voice: string; beats: number; dots: number; signature: string;
};
type Tempo = { quarter: number; at: number; bpm: number };
export type Pulse = { at: number; number: number; signature: string };
export type Score = {
  notes: Tone[]; symbols: SymbolEvent[]; seconds: number; bpm: number;
  tempos: Tempo[]; pulses: Pulse[]; quarters: number;
};

export function currentAt<T>(events: T[], position: number, value: (event: T) => number) {
  let lo = 0, hi = events.length;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (value(events[mid]) <= position) lo = mid;
    else hi = mid;
  }
  return events[lo];
}

function secondsAt(tempos: Tempo[], quarter: number) {
  const t = currentAt(tempos, quarter, event => event.quarter);
  return t.at + (quarter - t.quarter) * 60 / t.bpm;
}

export function pulseGrid(tempos: Tempo[], bars: { start: number; end: number; signature: string }[]) {
  const pulses: Pulse[] = [];
  for (const { start, end, signature } of bars) {
    const [count, denominator] = signature.split('/').map(Number);
    if (!Number.isInteger(count) || count < 1 || count > 128 || ![1, 2, 4, 8, 16, 32, 64].includes(denominator)) {
      throw new ScoreError('Nepodporované označení taktu.');
    }
    const unit = 4 / denominator;
    const pickup = start === 0 ? Math.max(0, count - Math.ceil((end - start) / unit - 1e-7)) : 0;
    for (let i = 0; start + i * unit < end - 1e-7; i++) {
      if (pulses.length >= 120000) throw new ScoreError('Partitura obsahuje příliš mnoho dob.');
      pulses.push({ at: secondsAt(tempos, start + i * unit), number: (pickup + i) % count + 1, signature });
    }
  }
  return pulses;
}
export const maxBytes = 4 * 1024 * 1024;
export class ScoreError extends Error {}

function xml(data: Uint8Array) {
  const text = strFromU8(data).replace(/^\uFEFF/, '');
  if (/<!ENTITY/i.test(text)) throw new ScoreError('Nepodporované entity XML.');
  const root = new DOMParser({
    onError(level) {
      if (level !== 'warning') throw new ScoreError('Chybný zápis XML.');
    },
  }).parseFromString(text, 'application/xml').documentElement;
  if (!root) throw new ScoreError('Prázdný soubor XML.');
  return root;
}

function unpack(bytes: Uint8Array) {
  if (bytes.length > maxBytes) throw new ScoreError('Soubor přesahuje 4 MiB.');
  if (bytes[0] !== 80 || bytes[1] !== 75) return bytes;
  const index = 'META-INF/container.xml';
  const container = unzipSync(bytes, { filter: f => f.name === index && f.originalSize < 65536 })[index];
  const path = container && Array.from(xml(container).getElementsByTagName('rootfile'))
    .map(node => node.getAttribute('full-path')).find(p => p && /\.(musicxml|xml|mscx)$/i.test(p));
  let picked = false;
  const files = unzipSync(bytes, { filter(f) {
    if (picked || !(path ? f.name === path : /^[^/]+\.(xml|musicxml|mscx)$/i.test(f.name))) return false;
    if (f.originalSize > maxBytes) throw new ScoreError('Rozbalená partitura přesahuje 4 MiB.');
    picked = true;
    return true;
  } });
  if (!picked) throw new ScoreError('Archiv neobsahuje hlavní partituru.');
  return Object.values(files)[0];
}

const children = (el: Element, tag?: string) =>
  Array.from(el.childNodes).filter((n): n is Element => n.nodeType === 1 && (!tag || n.nodeName === tag));
const text = (el: Element, tag: string) => children(el, tag)[0]?.textContent?.trim();
const lengths: Record<string, number> = {
  long: 16, breve: 8, whole: 4, half: 2, quarter: 1, eighth: 0.5,
  '16th': 0.25, '32nd': 0.125, '64th': 0.0625, '128th': 0.03125,
};
function fraction(value: string) {
  const [n, d = 1] = value.split('/').map(Number);
  return 4 * n / d;
}

export function parseScore(bytes: Uint8Array): Score {
  const root = xml(unpack(bytes));
  const muse = root.nodeName === 'museScore';
  if (!muse && root.nodeName !== 'score-partwise') throw new ScoreError('Očekávám MuseScore nebo MusicXML ve formátu partwise.');
  const score = muse ? children(root, 'Score')[0] : root;
  if (!score) throw new ScoreError('V souboru chybí partitura.');
  const changes = new Map<number, number>([[0, 120]]);
  const bars: { start: number; end: number; signature: string }[] = [];
  const notes: Tone[] = [];
  const symbols: SymbolEvent[] = [];
  let end = 0;

  for (const [partIndex, part] of children(score, muse ? 'Staff' : 'part').entries()) {
    let start = 0, divisions = 1, transpose = 0, meter = 4;
    let signature = '';
    for (const [barIndex, bar] of children(part, muse ? 'Measure' : 'measure').entries()) {
      const barLabel = bar.getAttribute('number') || String(barIndex + 1);
      const explicitBar = muse && bar.hasAttribute('len') ? fraction(bar.getAttribute('len')!) : undefined;
      if (explicitBar !== undefined && !(explicitBar > 0 && Number.isFinite(explicitBar))) {
        throw new ScoreError('Chybná délka taktu.');
      }
      const firstSymbol = symbols.length;
      let finish = start;
      const voices = muse ? children(bar, 'voice') : [bar];
      for (const [voiceIndex, voice] of voices.entries()) {
        let cursor = start, last = start;
        for (const item of children(voice)) {
          const tag = item.nodeName;
          if (tag === 'Tempo' || tag === 'direction' || tag === 'sound') {
            const sound = tag === 'sound' ? item : children(item, 'sound')[0];
            const mark = item.getElementsByTagName('metronome')[0];
            const unit = mark ? lengths[text(mark, 'beat-unit') ?? 'quarter'] ?? 1 : 1;
            const dots = mark ? children(mark, 'beat-unit-dot').length : 0;
            const tempo = muse ? Number(text(item, 'tempo')) * 60 : sound?.hasAttribute('tempo')
              ? Number(sound.getAttribute('tempo')) : mark ? Number(text(mark, 'per-minute')) * unit * (2 - 2 ** -dots) : 0;
            const position = cursor + Number(text(item, 'offset') ?? 0) / divisions;
            if (tempo >= 1 && tempo <= 1000 && Number.isFinite(position) && position >= 0) changes.set(position, tempo);
          } else if (tag === 'attributes') {
            divisions = Number(text(item, 'divisions') ?? divisions);
            const time = children(item, 'time')[0];
            if (time && text(time, 'beats') && text(time, 'beat-type')) {
              signature = `${text(time, 'beats')}/${text(time, 'beat-type')}`;
              meter = fraction(signature);
            }
            const shift = children(item, 'transpose')[0];
            if (shift) transpose = Number(text(shift, 'chromatic') ?? 0) + 12 * Number(text(shift, 'octave-change') ?? 0);
          } else if (tag === 'TimeSig') {
            signature = `${text(item, 'sigN')}/${text(item, 'sigD')}`;
            meter = 4 * Number(text(item, 'sigN')) / Number(text(item, 'sigD'));
          } else if (tag === 'backup' || tag === 'forward') {
            cursor += (tag === 'backup' ? -1 : 1) * Number(text(item, 'duration')) / divisions;
          } else if (tag === 'note' || tag === 'Rest' || tag === 'Chord') {
            if (children(item).some(n => n.nodeName.startsWith('grace') || n.nodeName === 'acciaccatura' || n.nodeName === 'appoggiatura')) continue;
            const type = text(item, muse ? 'durationType' : 'type') ?? '';
            const dots = muse ? Number(text(item, 'dots') ?? 0) : children(item, 'dot').length;
            if (!Number.isInteger(dots) || dots < 0 || dots > 4) throw new ScoreError('Neplatné tečkování.');
            const explicit = text(item, 'duration');
            const length = !muse ? Number(explicit) / divisions : explicit ? fraction(explicit) :
              type === 'measure' ? explicitBar ?? meter : lengths[type] * (2 - 2 ** -dots);
            if (!(length > 0 && Number.isFinite(length))) throw new ScoreError('Neplatná nebo nepodporovaná délka noty.');
            if (!children(item, 'chord').length) {
              last = cursor;
              cursor += length;
            }
            const add = (midi: number | null) => {
              if (symbols.length >= 20000) throw new ScoreError('Partitura má více než 20 000 not a pomlk.');
              const at = last;
              const duration = length;
              if (midi !== null) {
                if (!Number.isInteger(midi) || midi < 0 || midi > 127) throw new ScoreError('Neplatná výška tónu.');
                notes.push({ midi, at, duration });
              }
              symbols.push({
                midi, at, duration, dots, signature, part: partIndex + 1, bar: barIndex + 1, barLabel,
                voice: text(item, 'voice') ?? String(voiceIndex + 1),
                beats: type === 'measure' ? 4 : lengths[type] ?? length / (2 - 2 ** -dots),
              });
            };
            if (tag === 'Rest' || children(item, 'rest').length) {
              add(null);
            } else if (muse) {
              for (const note of children(item, 'Note')) add(Number(text(note, 'pitch')));
            } else {
              const pitch = children(item, 'pitch')[0];
              if (pitch) {
                const key = ['C', '', 'D', '', 'E', 'F', '', 'G', '', 'A', '', 'B'].indexOf(text(pitch, 'step') ?? '?');
                if (key < 0) throw new ScoreError('Neznámá nota.');
                add((Number(text(pitch, 'octave')) + 1) * 12 + key + Number(text(pitch, 'alter') ?? 0) + transpose);
              }
            }
            finish = Math.max(finish, last + length);
          }
          if (!Number.isFinite(cursor) || cursor < start - 1e-6) throw new ScoreError('Chybný čas v taktu.');
          finish = Math.max(finish, cursor);
        }
      }
      if (firstSymbol === symbols.length) {
        const length = explicitBar ?? (finish > start ? finish - start : meter);
        if (!(length > 0 && Number.isFinite(length))) throw new ScoreError('Chybná délka prázdného taktu.');
        if (symbols.length >= 20000) throw new ScoreError('Partitura má více než 20 000 not a pomlk.');
        symbols.push({ midi: null, at: start, duration: length, dots: 0, beats: 4,
          signature, part: partIndex + 1, bar: barIndex + 1, barLabel, voice: '1' });
        finish = start + length;
      }
      const next = explicitBar !== undefined ? start + explicitBar : finish;
      if (!partIndex) bars.push({ start, end: next, signature: signature || '4/4' });
      start = next;
      end = Math.max(end, start, finish);
    }
  }
  if (!notes.length) throw new ScoreError('Partitura neobsahuje žádné hratelné tóny.');
  // Convert both endpoints, including notes sustained through a tempo change.
  const tempos: Tempo[] = [];
  for (const [quarter, bpm] of [...changes].sort(([a], [b]) => a - b)) {
    tempos.push({ quarter, bpm, at: tempos.length ? secondsAt(tempos, quarter) : 0 });
  }
  const seconds = secondsAt(tempos, end);
  if (!Number.isFinite(seconds) || seconds > 3600) throw new ScoreError('Neplatná délka nebo skladba delší než hodinu.');
  for (const event of [...notes, ...symbols]) {
    const until = secondsAt(tempos, event.at + event.duration);
    event.at = secondsAt(tempos, event.at);
    event.duration = until - event.at;
  }
  const lastBar = bars[bars.length - 1];
  if (!lastBar || lastBar.end < end) bars.push({ start: lastBar?.end ?? 0, end, signature: lastBar?.signature ?? '4/4' });
  return { notes: notes.sort((a, b) => a.at - b.at), symbols, seconds, bpm: tempos[0].bpm,
    tempos, pulses: pulseGrid(tempos, bars), quarters: end };
}
