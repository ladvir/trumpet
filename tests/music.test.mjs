import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { zipSync, strToU8 } from 'fflate';
import { describe, detect, fingering, gauge, smoothPitch } from '../src/pitch.ts';
import { currentSystem, sounding, systems } from '../src/systems.ts';
import { parseScore } from '../src/score.ts';

test('Citlivost tlumí výkyvy, ale nemění ustálenou výšku ani nástup nového tónu', () => {
  const calm = smoothPitch(440, 443, 0);
  const normal = smoothPitch(440, 443, 65);
  assert.ok(440 < calm && calm < normal && normal < 443);
  assert.equal(smoothPitch(440, 443, 100), 443);
  assert.equal(smoothPitch(440, 466.16, 0), 466.16);
  assert.equal(smoothPitch(440, null, 0), null);
  assert.equal(smoothPitch(null, 442, 0), 442);
  let hz = 440;
  for (let i = 0; i < 60; i++) hz = smoothPitch(hz, 443, 0);
  assert.equal(hz, 443);
});

test('Detekce při dvou vzorkovacích frekvencích i se silnou druhou harmonickou', () => {
  for (const rate of [44100, 48000]) {
    for (const hz of [116.54, 233.08, 440, 932.33, 1244.51]) {
      const samples = Float32Array.from({ length: 4096 }, (_, i) => {
        const phase = 2 * Math.PI * i * hz / rate;
        return 0.25 * Math.sin(phase) + 0.4 * Math.sin(2 * phase) + 0.18 * Math.sin(3 * phase);
      });
      assert.ok(Math.abs(1200 * Math.log2(detect(samples, rate) / hz)) < 2);
    }
    assert.equal(detect(new Float32Array(4096), rate), null);
  }
});

test('Slabý tón z mono mikrofonu v krátkém bloku, bez detekce šumu', () => {
  for (const rate of [44100, 48000]) {
    const samples = Float32Array.from({ length: 2048 }, (_, i) =>
      0.0025 * Math.sin(2 * Math.PI * i * 233.08 / rate) + 0.0001 * Math.sin(i * 7));
    const hz = detect(samples, rate);
    assert.ok(hz && Math.abs(hz - 233.08) < 0.1);
    assert.equal(describe(hz).name, 'C');
    assert.equal(detect(samples.map(value => value / 10), rate), null);
  }
});

test('Znějící B3 je psané C4 na pomocné lince', () => {
  const hz = 233.08188 * 2 ** (-13 / 1200);
  const c = describe(hz);
  assert.deepEqual([c.name, c.octave, c.step, c.cents], ['C', 4, 0, -13]);
  assert.equal(describe(440).name, 'H');
  assert.ok(describe(444).cents > 0);
  assert.equal(describe(440).cents, 0);
});

test('Výseč odpovídá pěti Hz, nikoli pěti centům', () => {
  for (const target of [220, 440, 880]) {
    const { threshold, limit } = gauge;
    assert.equal(describe(target + 5).delta, threshold);
    assert.equal(describe(target - 5).delta, -threshold);
    assert.ok(limit >= target * (2 ** (1 / 24) - 1));
    assert.ok(describe(target + 5).cents > 5);
  }
  assert.ok(gauge.limit >= 1450 * (2 ** (1 / 24) - 1));
});

test('Prstoklad vychází ze psané výšky včetně změn oktávy', () => {
  assert.deepEqual([52, 58, 60, 62, 65, 68, 70, 72, 74, 82, 83].map(fingering),
    ['123', '0', '13', '12', '0', '1', '0', '1', '0', '0', 'mimo']);
});

test('MusicXML a MXL: transpozice, pomlka, tempo a hlavní dokument', () => {
  const data = readFileSync(new URL('../examples/Trubka.musicxml', import.meta.url));
  const xml = parseScore(data);
  assert.deepEqual(xml.notes.map(n => n.midi), [58, 62, 65, 70]);
  assert.equal(xml.notes[3].at, 3);
  assert.equal(xml.seconds, 6);
  const lines = systems(xml.symbols, 3);
  assert.deepEqual(lines.map(s => s.bar), [1, 1, 2]);
  assert.equal(lines[1].rows[0].cells[0].midi, null);
  assert.equal(currentSystem(lines, 2.999), 1);
  assert.equal(currentSystem(lines, 3), 2);
  assert.ok(sounding(xml.symbols[1], 0.75));
  assert.ok(!sounding(xml.symbols[0], 0.75));
  assert.deepEqual(parseScore(zipSync({
    'other.xml': strToU8('<other/>'),
    'META-INF/container.xml': strToU8('<container><rootfiles><rootfile full-path="part/main.musicxml"/></rootfiles></container>'),
    'part/main.musicxml': data,
  })), xml);
});

test('MSCX a MSCZ: akord, tečka, druhý hlas a taktová pomlka', () => {
  const data = strToU8(`<museScore version="4.60"><Score><Staff id="1">
    <Measure><voice><TimeSig><sigN>3</sigN><sigD>4</sigD></TimeSig><Tempo><tempo>1</tempo></Tempo>
    <Chord><dots>1</dots><durationType>half</durationType><Note><pitch>60</pitch></Note><Note><pitch>64</pitch></Note></Chord></voice>
    <voice><Rest><durationType>quarter</durationType></Rest><Chord><durationType>half</durationType><Note><pitch>55</pitch></Note></Chord></voice></Measure>
    <Measure><voice><Rest><durationType>measure</durationType><duration>3/4</duration></Rest></voice></Measure>
    </Staff></Score></museScore>`);
  const score = parseScore(data);
  assert.equal(score.seconds, 6);
  assert.deepEqual(score.pulses.map(p => p.number), [1, 2, 3, 1, 2, 3]);
  const rows = systems(score.symbols, 5)[0].rows;
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.flatMap(row => row.cells).filter(n => n && sounding(n, 1.5)).map(n => n.midi), [60, 64, 55]);
  assert.deepEqual(score.notes.map(n => [n.midi, n.at, n.duration]), [[60, 0, 3], [64, 0, 3], [55, 1, 2]]);
  assert.deepEqual(parseScore(zipSync({ 'score.mscx': data })), score);
});

test('Takt a změna tempa uprostřed držené noty ovlivní i kliky a pomlku', () => {
  const score = parseScore(strToU8(`<score-partwise><part>
    <measure><attributes><divisions>2</divisions><time><beats>3</beats><beat-type>4</beat-type></time></attributes>
      <direction><sound tempo="60"/></direction>
      <direction><offset>2</offset><sound tempo="120"/></direction>
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>6</duration></note></measure>
    <measure><attributes><time><beats>6</beats><beat-type>8</beat-type></time></attributes>
      <direction><direction-type><metronome><beat-unit>quarter</beat-unit><beat-unit-dot/><per-minute>40</per-minute></metronome></direction-type></direction>
      <note><rest/><duration>6</duration></note></measure>
  </part></score-partwise>`));
  assert.equal(score.notes[0].duration, 2);
  assert.equal(score.seconds, 5);
  assert.deepEqual(score.tempos.map(t => [t.at, t.bpm]), [[0, 60], [1, 120], [2, 60]]);
  assert.deepEqual(score.pulses.map(p => p.at), [0, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5]);
  assert.deepEqual(score.pulses.filter(p => p.number === 1).map(p => p.signature), ['3/4', '6/8']);
});

test('MuseScore mění tempo na další době, ne zpětně', () => {
  const score = parseScore(strToU8(`<museScore><Score><Staff><Measure><voice>
    <Tempo><tempo>2</tempo></Tempo><Chord><durationType>quarter</durationType><Note><pitch>65</pitch></Note></Chord>
    <Tempo><tempo>1</tempo></Tempo><Rest><durationType>quarter</durationType></Rest>
    <Chord><durationType>quarter</durationType><Note><pitch>62</pitch></Note></Chord>
  </voice></Measure></Staff></Score></museScore>`));
  assert.deepEqual(score.pulses.map(p => p.at), [0, 0.5, 1.5]);
  assert.equal(score.notes[1].at, 1.5);
  assert.equal(score.seconds, 2.5);
});

test('Předtaktí, celý tichý takt a zalomená osnova mají přesné hranice', () => {
  const score = parseScore(strToU8(`<score-partwise><part id="T">
    <measure number="0" implicit="yes"><attributes><divisions>2</divisions><time><beats>3</beats><beat-type>4</beat-type></time></attributes>
    <note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note></measure>
    <measure number="1"/>
    <measure number="2"><note><rest/><duration>2</duration></note>
    <note><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration></note></measure>
    </part></score-partwise>`));
  const lines = systems(score.symbols, 1);
  assert.deepEqual(lines.map(l => [l.barLabel, l.at, l.first, l.last]), [
    ['0', 0, true, true], ['1', 0.25, true, true], ['2', 1.75, true, false], ['2', 2.25, false, true],
  ]);
  assert.equal(score.seconds, 3.25);
  assert.deepEqual(score.pulses.slice(0, 3).map(p => p.number), [3, 1, 2]);
  assert.equal(score.symbols[1].midi, null);
  assert.equal(score.symbols[1].duration, 1.5);
});

test('Předtaktí MuseScore respektuje atribut len i u celotaktové pomlky', () => {
  const score = parseScore(strToU8(`<museScore><Score><Staff>
    <Measure len="1/8"><voice><Rest><durationType>measure</durationType></Rest></voice></Measure>
    <Measure><voice><Chord><durationType>quarter</durationType><Note><pitch>65</pitch></Note></Chord></voice></Measure>
    </Staff></Score></museScore>`));
  assert.equal(score.symbols[0].duration, 0.25);
  assert.equal(score.notes[0].at, 0.25);
});

test('Odmítnutí cizího, poškozeného a prázdného souboru', () => {
  for (const content of ['<other/>', '<museScore>', '<score-partwise/>']) {
    assert.throws(() => parseScore(strToU8(content)));
  }
});
