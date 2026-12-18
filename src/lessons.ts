import type { Pulse, SymbolEvent, Tone } from './score';
import { studies } from './studies.ts';

type Focus = 'tone' | 'notes' | 'rhythm';

type Pattern = [number | null, number][];

function lesson(title: string, instruction: string, bpm: number, focus: Focus, pattern: Pattern) {
  const bars: Pattern[] = [];
  let quarter = 0;
  for (const note of pattern) {
    if (quarter % 4 === 0) bars.push([]);
    bars[bars.length - 1].push(note);
    quarter += note[1];
  }
  return fromBars(title, instruction, bpm, focus, 4, bars);
}

function fromBars(title: string, instruction: string, bpm: number, focus: Focus, meter: number, bars: Pattern[]) {
  const notes: Tone[] = [];
  const pulses: Pulse[] = [];
  const signature = `${meter}/4`;
  let quarter = 0;
  const pickup = bars[0].reduce((sum, [, beats]) => sum + beats, 0) < meter;
  const symbols: SymbolEvent[] = bars.flatMap((events, bar) => {
    const length = events.reduce((sum, [, beats]) => sum + beats, 0);
    const offset = bar === 0 && pickup ? meter - length : 0;
    for (let beat = Math.ceil(offset); beat < offset + length; beat++) {
      pulses.push({ at: (quarter + beat - offset) * 60 / bpm, number: beat + 1, signature });
    }
    return events.map(([written, beats]) => {
      const at = quarter * 60 / bpm;
      const duration = beats * 60 / bpm;
      const midi = written === null ? null : written - 2;
      if (midi !== null) notes.push({ midi, at, duration });
      quarter += beats;
      return { at, duration, midi, part: 1, bar, barLabel: String(bar + (pickup ? 0 : 1)), voice: '1', beats,
        dots: beats === 1.5 || beats === 3 ? 1 : 0, signature };
    });
  });
  return { title, instruction, bpm, focus, notes, symbols, seconds: quarter * 60 / bpm,
    tempos: [{ quarter: 0, at: 0, bpm }], pulses, quarters: quarter };
}

const quarters = (...written: number[]): [number, number][] => written.map(midi => [midi, 1]);
const halves = (...written: number[]): [number, number][] => written.map(midi => [midi, 2]);
const eighths = (...written: number[]): [number, number][] => written.map(midi => [midi, .5]);
const pause: [null, number] = [null, 1];
const bells = [...eighths(67, 69, 67, 65), ...quarters(64, 60)];
const star = [...quarters(60, 60, 67, 67, 69, 69), ...halves(67), ...quarters(65, 65, 64, 64, 62, 62), ...halves(60)];
const starBridge = [...quarters(67, 67, 65, 65, 64, 64), ...halves(62)];
const joy = quarters(64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64);

// Indices are persisted in profile history. Append, never reorder.
export const lessons = [
  lesson('První tón C', 'Uvolněte ramena. Bez stisknutí ventilů zahrajte C4 na dvě doby, pak dvě doby odpočívejte.',
    60, 'tone', [[60, 2], [null, 2]]),
  lesson('Rovný tón', 'Udržte C4 po čtyři doby. Dýchejte volně a zkuste nezměnit výšku na konci.',
    64, 'tone', [[60, 4]]),
  lesson('Z C na D', 'Po dvou dobách stiskněte první a třetí ventil současně. Vraťte se na C a odpočiňte si.',
    64, 'notes', [[60, 2], [62, 2], [60, 2], [null, 2]]),
  lesson('Tři sousední tóny', 'Hrajte po jedné době. Při návratu z E na D přidejte třetí ventil.',
    72, 'notes', quarters(60, 62, 64, 62, 60, 62, 64, 60)),
  lesson('Doba ticha', 'Počítejte do čtyř. Druhou dobu prvního taktu a třetí dobu druhého nechte prázdnou.',
    76, 'rhythm', [[60, 1], [null, 1], [62, 2], [64, 2], [null, 1], [60, 1]]),
  lesson('Pět tónů', 'Stoupejte po krocích až na G. Zpět hrajte pomaleji, poslední C držte dvě doby.',
    80, 'notes', [...quarters(60, 62, 64, 65), [67, 2], [65, 2], [64, 1], [62, 1], [60, 2]]),
  lesson('Stupnice C dur', 'Začněte nízko a vystoupejte do C5. Prsty měňte přesně na dobu bez přerušení proudu vzduchu.',
    80, 'notes', quarters(60, 62, 64, 65, 67, 69, 71, 72)),
  lesson('Osminy a pomlky', 'První dvě noty každého taktu rozdělí jednu dobu napůl. Po pomlce nastupte přesně na čtvrtou.',
    84, 'rhythm', [[60, .5], [62, .5], [64, 1], [null, 1], [67, 1], [65, .5], [64, .5], [62, 1], [null, 1], [60, 1]]),
  lesson('Skoky v akordu', 'Střídejte tercie a kvinty. Před každým skokem si představte cílový tón.',
    88, 'notes', quarters(60, 64, 67, 72, 67, 64, 60, 67)),
  lesson('Klidný nástup', 'Hrajte na první a třetí dobu. Začněte pokaždé stejně měkce.',
    64, 'tone', [[60, 1], pause, [60, 1], pause, [62, 1], pause, [62, 1], pause]),
  lesson('Dlouhé D', 'Držte D na prvním a třetím ventilu. Čtvrtou dobu využijte k nádechu.',
    66, 'tone', [[62, 3], pause, [62, 3], pause]),
  lesson('Dvě délky', 'Na E porovnejte krátký nástup s dlouhým tónem. Neměňte výšku.',
    68, 'tone', [[64, 1], pause, [64, 2], [64, 3], pause]),
  lesson('Bez ventilů', 'Zkuste si nejprve zazpívat C a G. Přeskočte mezi nimi bez tlaku na nátrubek.',
    60, 'notes', halves(60, 67, 60, 67)),
  lesson('První ventil', 'Přecházejte z F na G uvolněním prvního ventilu. Při návratu jej stiskněte.',
    70, 'notes', [...halves(65, 67), ...quarters(65, 67), [65, 2]]),
  lesson('Odpověď na E', 'C a E oddělte jemným nasazením. Poslouchejte, zda oba začátky znějí stejně.',
    72, 'notes', [[60, 1], [64, 2], pause, [64, 1], [60, 2], pause]),
  lesson('Tři kroky výš', 'Začínejte každou skupinku o stupeň výš. Nádech přijde na čtvrtou dobu.',
    76, 'notes', [...quarters(60, 62, 64), pause, ...quarters(62, 64, 65), pause, ...quarters(64, 65, 67), pause]),
  lesson('Schody dolů', 'Po čtyřech notách začněte znovu o stupeň níž.',
    78, 'notes', quarters(69, 67, 65, 64, 67, 65, 64, 62, 65, 64, 62, 60)),
  lesson('Půltón E a F', 'Na E držte první a druhý ventil. Pro F uvolněte jen druhý.',
    74, 'notes', [...quarters(64, 65, 64, 65), ...halves(65, 64)]),
  lesson('Půltón H a C', 'Na horní C přejděte z H bez druhého ventilu. Před návratem odpočiňte.',
    70, 'notes', [[69, 1], [71, 1], [72, 1], pause, [72, 1], [71, 1], [69, 2]]),
  lesson('G dur s fis', 'Poslouchejte půltón Fis a G. Na Fis použijte druhý ventil.',
    76, 'notes', quarters(55, 57, 59, 60, 62, 64, 66, 67, 67, 66, 64, 62, 60, 59, 57, 55)),
  lesson('F dur s bé', 'Po A zahrajte české B, ne H. Zakončete návratem na spodní F.',
    78, 'notes', quarters(65, 67, 69, 70, 72, 70, 69, 67, 65, 69, 67, 65)),
  lesson('Dvojice osmin', 'Po dvou osminách držte čtvrťovou notu celou dobu.',
    70, 'rhythm', [...eighths(60, 62), [64, 1], ...eighths(64, 62), [60, 1], ...eighths(62, 64), [65, 1], ...eighths(64, 62), [60, 1]]),
  lesson('Vstup po tichu', 'První dobu jen počítejte. Druhou zahrajte bez zpoždění.',
    80, 'rhythm', [pause, ...quarters(60, 62, 64), pause, ...quarters(65, 64, 62), pause, [60, 3]]),
  lesson('Tečka a osmina', 'Tečkovaná čtvrťová trvá tři osminy. Krátkou notu nasaďte až těsně před další dobou.',
    72, 'rhythm', [[60, 1.5], [62, .5], [64, 1.5], [65, .5], [67, 1.5], [65, .5], [64, 2]]),
  lesson('Na druhou půlku', 'Po osminové pomlce vstupte mezi doby. Dlouhou notu neuspěchejte.',
    68, 'rhythm', [[null, .5], [60, .5], [62, 1], [null, .5], [64, .5], [65, 1], [null, .5], [67, .5], [64, 1], [60, 2]]),
  lesson('Synkopa', 'Prostřední notu podržte přes třetí dobu bez nového nasazení.',
    76, 'rhythm', [[60, 1], [64, 2], [62, 1], [62, 1], [65, 2], [64, 1], [60, 4]]),
  lesson('Rytmická ozvěna', 'Zopakujte rytmus prvního taktu o tercii výš. Po dvou osminách nechte dobu ticha.',
    84, 'rhythm', [...eighths(60, 62), pause, [64, 1.5], [62, .5], ...eighths(64, 65), pause, [67, 1.5], [65, .5]]),
  lesson('Tercie vzhůru', 'Hrajte dvojice z C dur. Po každém skoku se vraťte o jeden stupeň.',
    82, 'notes', quarters(60, 64, 62, 65, 64, 67, 65, 69, 67, 71, 69, 72)),
  lesson('Kvarty zpět', 'Představte si nižší tón před sestupem. Udržte proud vzduchu.',
    76, 'notes', quarters(72, 67, 71, 66, 69, 64, 67, 62, 65, 60, 64, 59)),
  lesson('Přes kvintu', 'Připravte prsty na velké skoky. V druhém taktu změňte směr.',
    82, 'notes', quarters(60, 67, 62, 69, 71, 64, 69, 62, 67, 60, 67, 60)),
  lesson('Chromatický oblouk', 'Hrajte všechny půltóny mezi C a G. Ventily měňte společně.',
    74, 'notes', [...eighths(60, 61, 62, 63, 64, 65, 66, 67), ...eighths(67, 66, 65, 64, 63, 62, 61, 60)]),
  lesson('Rozložené akordy', 'Zahrajte trojzvuky C, F a G. V posledním taktu se vraťte k základnímu C.',
    88, 'notes', [...quarters(60, 64, 67, 64, 65, 69, 72, 69, 55, 59, 62, 59), [60, 4]]),
  lesson('Skákal pes', 'Česká lidová, úvodní motiv. Krátké dvojice G oddělte jazykem a nechte E doznít. Zopakujte jako ozvěnu.',
    96, 'rhythm', [...quarters(67, 67), [64, 2], ...quarters(67, 67), [64, 2]]),
  lesson('Ovčáci, čtveráci', 'Česká lidová, úvodní zvolání. Nasaďte C, E a G jako jeden oblouk. Nahoře nespěchejte.',
    92, 'notes', [...quarters(60, 64), [67, 2], ...quarters(60, 64), [67, 2]]),
  lesson('Bratře Kubo', 'Francouzský kánon, jeden hlas. Každou frázi dvakrát. V závěru zazvoňte nízkým G.',
    92, 'notes', [...quarters(60, 62, 64, 60, 60, 62, 64, 60), ...quarters(64, 65), [67, 2], ...quarters(64, 65), [67, 2],
      ...bells, ...bells, ...quarters(60, 55), [60, 2], ...quarters(60, 55), [60, 2]]),
  lesson('Třpyť se, hvězdičko', 'Francouzský nápěv známý jako Twinkle, Twinkle, Little Star. Zopakujte střední část a vraťte se k úvodu.',
    104, 'notes', [...star, ...starBridge, ...starBridge, ...star]),
  lesson('Mary měla jehňátko', 'Mary Had a Little Lamb. Opakovaná E a D vždy znovu lehce nasaďte.',
    96, 'rhythm', [...quarters(64, 62, 60, 62, 64, 64), [64, 2], ...quarters(62, 62), [62, 2], ...quarters(64, 67), [67, 2],
      ...quarters(64, 62, 60, 62, 64, 64, 64, 64, 62, 62, 64, 62), [60, 4]]),
  lesson('Londýnský most', 'London Bridge Is Falling Down. Po dlouhém G zahrajte krátké A. Ve druhé polovině změňte závěr.',
    88, 'rhythm', [[67, 1.5], [69, .5], ...quarters(67, 65, 64, 65), [67, 2], ...quarters(62, 64), [65, 2], ...quarters(64, 65), [67, 2],
      [67, 1.5], [69, .5], ...quarters(67, 65, 64, 65), [67, 2], [62, 2], [67, 2], [64, 1], [60, 3]]),
  lesson('Óda na radost', 'L. van Beethoven, úvod tématu z deváté symfonie. Rozlište oba závěry a udržte délku tečkovaných not.',
    92, 'notes', [...joy, [64, 1.5], [62, .5], [62, 2], ...joy, [62, 1.5], [60, .5], [60, 2]]),
  ...studies.map(({ book, number, meter, bars }) => fromBars(`${book} č. ${number}`,
    book === 'Arban' ? `J. B. Arban: První studie č. ${number}. Přepis M. Firbank, Mutopia (volné dílo).` :
      `H. L. Clarke: První studie č. ${number}. Přepis Segno (CC0). Repetice je rozepsaná.`,
    60, 'notes', meter, bars)),
];

export const sections = [
  { start: 0, title: 'První kroky' }, { start: 9, title: 'Tón a dech' }, { start: 15, title: 'Stupnice' },
  { start: 21, title: 'Rytmus' }, { start: 27, title: 'Intervaly' }, { start: 32, title: 'Písničky' },
  ...[1, 11, 21, 31, 41].map(first => ({ start: 38 + first, title: `Arban ${first}–${first + 9}` })),
  { start: 89, title: 'Clarke 1–10' },
];

export type Frame = { at: number; hz: number | null };
export type Result = {
  lesson: number; date: number; grade: number; next: number; drill: number;
  feedback: string; advice: string;
};
export type Profile = { name: string; history: Result[] };

export function byLesson(history: Result[]) {
  const groups = new Map<number, Result[]>();
  for (const result of history) {
    const attempts = groups.get(result.lesson);
    if (attempts) attempts.push(result);
    else groups.set(result.lesson, [result]);
  }
  return [...groups.values()];
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const percent = (value: number) => `${Math.round(value * 100)}\u00a0%`;

export function evaluate(index: number, frames: Frame[], speed = 1): Result | null {
  const task = lessons[index];
  // Equal time bins give 43 ms native buffers and 90 ms browser updates comparable weight.
  const bins = new Map<number, Frame>();
  const binsPerSecond = 10 / speed;
  for (const frame of frames) {
    if (frame.at >= 0 && frame.at < task.seconds) bins.set(Math.floor(frame.at * binsPerSecond), frame);
  }
  const signal = [...bins.values()].filter((f): f is { at: number; hz: number } =>
    f.hz !== null && Number.isFinite(f.hz) && f.hz > 0);
  const expected = task.notes.reduce((sum, note) => sum + note.duration, 0);
  if (signal.length < Math.max(4, Math.ceil(expected * 1.5 / speed))) return null;

  const rests: number[] = [];
  const hits: number[] = [], tuning: number[] = [], stability: number[] = [], attacks: number[] = [];
  const errors: number[] = [];
  let missed = 0;
  for (const symbol of task.symbols) {
    const values = signal.filter(f => f.at >= symbol.at && f.at < symbol.at + symbol.duration);
    const slots = Math.max(1, Math.round((symbol.at + symbol.duration) * binsPerSecond) - Math.round(symbol.at * binsPerSecond));
    const target = symbol.midi;
    if (target === null) {
      const quiet = [...bins.values()].filter(f => f.at >= symbol.at && f.at < symbol.at + symbol.duration && f.hz === null);
      rests.push(Math.min(1, quiet.length / slots));
      continue;
    }
    const matches = values.map(f => ({ at: f.at, cents: 1200 * Math.log2(f.hz / 440) - 100 * (target - 69) }))
      .filter(f => Math.abs(f.cents) < 50);
    const coverage = Math.min(1, matches.length / slots);
    hits.push(coverage);
    if (coverage < .35) missed++;
    if (!matches.length) continue;
    const cents = matches.map(f => f.cents);
    const center = mean(cents);
    const deviation = Math.sqrt(mean(cents.map(c => (c - center) ** 2)));
    stability.push(Math.max(0, 1 - deviation / 25));
    errors.push(...cents.map(Math.abs));
    tuning.push(Math.max(0, 1 - Math.max(0, mean(cents.map(Math.abs)) - 5) / 40));
    attacks.push(Math.max(0, 1 - Math.max(0, matches[0].at - symbol.at - .1 * speed) / (symbol.duration * .5)));
  }
  const held = mean(hits);
  const tone = tuning.length ? mean(tuning) : 0;
  const steady = stability.length ? mean(stability) : 0;
  const silence = rests.length ? mean(rests) : 1;
  const rhythm = (attacks.length ? mean(attacks) : 0) * silence;
  const quality = task.focus === 'tone' ? .45 * tone + .4 * steady + .15 * rhythm :
    task.focus === 'rhythm' ? .2 * tone + .1 * steady + .7 * rhythm : .45 * tone + .15 * steady + .4 * rhythm;
  const score = held * (.45 + .55 * quality) * (1 - .25 * (1 - silence));
  const grade = score >= .88 && !missed ? 1 : score >= .73 ? 2 : score >= .55 ? 3 : score >= .32 ? 4 : 5;
  let drill = 0, advice = 'Zahrajte každý tón samostatně a zkontrolujte prstoklad.';
  if (silence < .8 || (held > .45 && rhythm < .7)) {
    drill = Math.min(index, 4);
    advice = 'Počítejte doby nahlas a vytleskejte nástupy i pomlky.';
  } else if (missed || held < .7) {
    drill = Math.min(index, 2);
    advice = missed ? 'Poslechněte si vzor a procvičte přechody mezi chybějícími tóny.' : 'Podržte každý tón až do další doby.';
  } else if (steady < .8 || tone < .8) {
    drill = Math.min(index, 1);
    advice = steady < .8 ? 'Na dlouhém tónu udržujte rovnoměrný proud vzduchu.' : 'Zkontrolujte střed ručičky na ladičce, pak tón zopakujte.';
  } else {
    drill = index;
    advice = 'Zopakujte stejný úsek tišeji a zachovejte rovný tón.';
  }
  const next = grade <= 2 ? (index === lessons.length - 1 ? index - 1 : index + 1) : drill;
  const feedback = `Ve správné výšce jste udrželi průměrně ${percent(held)} délky noty. Vynechané nebo chybné noty: ${missed} z ${hits.length}.` +
    (errors.length ? ` Průměrná odchylka správných tónů ${Math.round(mean(errors))} centů. Stabilita ${percent(steady)}. Nástupy ${percent(mean(attacks))}.` : '') +
    (rests.length ? ` Dodržení pomlk ${percent(silence)}.` : '');
  return { lesson: index, date: Date.now(), grade, next, drill, advice, feedback };
}
