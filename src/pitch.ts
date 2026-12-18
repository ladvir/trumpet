export const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

const valves = [
  '123', '13', '23', '12', '1', '2', // F♯3 to H3
  '0', '123', '13', '23', '12', '1', '2', '0', '23', '12', '1', '2',
  '0', '12', '1', '2', '0', '1', '2', '0', '23', '12', '1', '2', '0',
];

export function fingering(concertMidi: number) {
  return valves[concertMidi + 2 - 54] ?? 'mimo';
}

// Covers half a semitone at the top of the detector's range without rescaling.
export const gauge = { limit: 45, threshold: 5 };

export function smoothPitch(previous: number | null, hz: number | null, sensitivity: number) {
  if (!previous || !hz || sensitivity === 100) return hz;
  // Follow note changes immediately, smoothing only fluctuations within half a semitone.
  const cents = Math.abs(1200 * Math.log2(hz / previous));
  if (cents >= 50 || cents < 0.01) return hz;
  return previous + (hz - previous) * (0.15 + 0.85 * sensitivity / 100);
}

export function describe(hz: number) {
  const exact = 69 + 12 * Math.log2(hz / 440);
  const concert = Math.round(exact);
  const midi = concert + 2;
  const octave = Math.floor(midi / 12) - 1;
  const key = midi % 12;
  const name = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B', 'H'][key];
  const step = (octave - 4) * 7 + [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6][key];
  const cents = Math.round(100 * (exact - concert));
  return {
    name, octave, step, cents, delta: hz - frequency(concert),
    accidental: key === 10 ? '♭' : name.slice(1),
  };
}

// YIN: první výrazné minimum normalizované diference určuje periodu.
export function detect(samples: Float32Array, rate: number): number | null {
  // Krátký klouzavý průměr potlačí rušení nad rozsahem trubky před hledáním periody.
  const width = Math.max(1, Math.round(rate / 6000));
  const size = Math.min(Math.floor(rate / 100), Math.floor((samples.length - width + 1) / 2));
  if (size < rate / 130) return null;
  const filtered = new Float32Array(2 * size);
  let total = 0;
  for (let i = 0; i < width - 1; i++) total += samples[i];
  let power = 0;
  for (let i = 0; i < filtered.length; i++) {
    total += samples[i + width - 1];
    filtered[i] = total / width;
    total -= samples[i];
    if (i < size) power += filtered[i] ** 2;
  }
  if (power / size < 0.000001) return null;
  const diff = new Float64Array(size + 1);
  diff[0] = 1;
  let sum = 0;
  for (let lag = 1; lag <= size; lag++) {
    let d = 0;
    for (let i = 0; i < size; i++) {
      const delta = filtered[i] - filtered[i + lag];
      d += delta * delta;
    }
    sum += d;
    diff[lag] = sum ? d * lag / sum : 1;
    const k = lag - 1;
    if (k < rate / 1450 || diff[k] >= 0.13 || diff[k] > diff[lag]) continue;
    const curvature = diff[k - 1] + diff[lag] - 2 * diff[k];
    if (curvature <= 0) continue;
    const period = k + (diff[k - 1] - diff[lag]) / (2 * curvature);
    return rate / period;
  }
  return null;
}
