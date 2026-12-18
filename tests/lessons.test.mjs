import test from 'node:test';
import assert from 'node:assert/strict';
import { byLesson, evaluate, lessons } from '../src/lessons.ts';
import { frequency, detect, fingering } from '../src/pitch.ts';
import { systems, readingPosition, currentSystem } from '../src/systems.ts';

function attempt(index, transform = hz => hz, step = .09, speed = 1) {
  const frames = [];
  const task = lessons[index];
  for (let at = .04; at < task.seconds; at += step * speed) {
    const note = task.notes.find(n => at >= n.at && at < n.at + n.duration);
    frames.push({ at, hz: transform(note ? frequency(note.midi) : null, at, note) });
  }
  return evaluate(index, frames, speed);
}

test('Psané C4 zní jako B3 a bezchybná hra postoupí na další úlohu', () => {
  const samples = Float32Array.from({ length: 2048 }, (_, i) => .3 * Math.sin(2 * Math.PI * 233.08 * i / 48000));
  const hz = detect(samples, 48000);
  const result = attempt(0, (_, at) => at < 2 ? hz : null);
  assert.equal(result.grade, 1);
  assert.equal(result.next, 1);
  assert.equal(attempt(0, (_, at) => at < 2 ? 261.63 : null).grade, 5);
  for (const i of lessons.keys()) {
    for (const step of [.09, 2048 / 48000]) assert.equal(attempt(i, hz => hz, step).grade, 1);
  }
});

test('Předlohy respektují takt i předtaktí, hrané a psané události a dostupný prstoklad', () => {
  for (const task of lessons) {
    const meter = Number(task.symbols[0].signature.split('/')[0]);
    let beats = 0, bar = 0;
    for (const symbol of task.symbols) {
      if (bar !== symbol.bar) {
        if (bar || task.symbols[0].barLabel !== '0') assert.equal(beats, meter);
        assert.equal(++bar, symbol.bar);
        beats = 0;
      }
      assert.ok(beats + symbol.beats <= meter);
      if (symbol.midi !== null) assert.notEqual(fingering(symbol.midi), 'mimo');
      beats += symbol.beats;
    }
    if (task.symbols[0].barLabel !== '0') assert.equal(beats, meter);
    assert.deepEqual(task.symbols.filter(s => s.midi !== null).map(({ midi, at, duration }) => ({ midi, at, duration })), task.notes);
  }
  assert.equal(attempt(1, hz => hz, .09, 2).grade, 1);
  assert.equal(attempt(1, hz => hz, .09, .5).grade, 1);
});

test('Historie zachová nejnovější hraní a všechny pokusy, nikoli jen nejlepší známku', () => {
  const history = [{ lesson: 3, grade: 4 }, { lesson: 7, grade: 2 }, { lesson: 3, grade: 1 }];
  assert.deepEqual(byLesson(history), [[history[0], history[2]], [history[1]]]);
  assert.deepEqual(byLesson([]), []);
});

test('První studie zachovávají předtaktí, metrum a rozepsanou repetici', () => {
  const pickup = lessons[39 + 8];
  assert.deepEqual(pickup.pulses.slice(0, 4).map(p => p.number), [3, 4, 1, 2]);
  const clarke = lessons[89];
  assert.deepEqual(clarke.notes.slice(0, 24).map(n => n.midi), clarke.notes.slice(24, 48).map(n => n.midi));
  assert.equal(clarke.symbols.at(-1).midi, null);
  assert.equal(clarke.quarters, 27);
  assert.equal(new Set(lessons.map(t => JSON.stringify(t.symbols.map(s => [s.midi, s.beats])))).size, lessons.length);
});

test('Čtecí čára plynule prochází drženou notou, pomlkou a zalomením', () => {
  const lines = systems(lessons[0].symbols, 2);
  assert.deepEqual([0, 1, 2, 3, 4].map(time => readingPosition(lines[0], time)), [.25, .5, .75, .875, 1]);
  const short = systems(lessons[0].symbols, 1);
  assert.equal(currentSystem(short, 2), 1);
  assert.equal(readingPosition(short[1], 2), .5);
  assert.equal(readingPosition(short[0], 2), 1);
});

test('Ticho a krátký šum nezískají známku, vynechané noty se započítají', () => {
  assert.equal(attempt(0, () => null), null);
  assert.equal(attempt(0, (_, at) => at < .15 ? 440 : null), null);
  const partial = attempt(6, (hz, at) => at < 3 ? hz : null);
  assert.ok(partial.grade >= 4);
  assert.match(partial.feedback, /4 z 8/);
  assert.equal(partial.next, 2);
});

test('Rozladění, kolísání, pozdní nástup a hraní přes pomlku zhorší výsledek', () => {
  assert.ok(attempt(1, hz => hz * 2 ** (39 / 1200)).grade > 1);
  assert.ok(attempt(1, (hz, at) => hz * (1 + .02 * Math.sin(20 * at))).grade > 1);
  assert.ok(attempt(4, (hz, at, note) => note && at - note.at < .4 ? null : hz).grade > 1);
  assert.ok(attempt(4, hz => hz ?? 440).grade > 1);
});
