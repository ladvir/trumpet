import { createContext } from './device';
import { frequency } from './pitch';
import type { Pulse, Tone } from './score';

export type Timing = { speed: number; clicks: boolean; pulses: Pulse[]; standalone?: number; preview?: boolean };

function woodBlock(context: ReturnType<typeof createContext>, strong: boolean) {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(rate * 0.09), rate);
  const samples = buffer.getChannelData(0);
  // A short mallet impact excites several inharmonic modes of the block.
  const fundamental = strong ? 1020 : 735;
  let seed = 37;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    const phase = 2 * Math.PI * fundamental * t;
    seed = (seed * 16807) % 2147483647;
    const attack = (seed / 1073741824 - 1) * Math.exp(-t * 850);
    const body = Math.sin(phase) * Math.exp(-t * 72)
      + 0.56 * Math.sin(phase * 2.69) * Math.exp(-t * 135)
      + 0.26 * Math.sin(phase * 4.13) * Math.exp(-t * 250);
    samples[i] = (strong ? 0.35 : 0.26) * (body + 0.66 * attack) * Math.min(1, t * 4000);
  }
  return buffer;
}

export async function play(notes: Tone[], offset: number, progress: (time: number) => void, fail: () => void,
  timing: Timing = { speed: 1, clicks: false, pulses: [] }) {
  const context = createContext(!!timing.standalone || !!timing.preview);
  context.onerror = fail;
  try {
    await context.resume();
  } catch (error) {
    await context.close();
    throw error;
  }
  let output = context.createGain();
  output.connect(context.destination);
  let clicks = context.createGain();
  clicks.connect(output);
  let level = 1;
  function setVolume(percent: number) {
    level = percent / 100;
    const now = context.currentTime;
    clicks.gain.cancelScheduledValues(now);
    clicks.gain.setValueAtTime(clicks.gain.value, now);
    clicks.gain.linearRampToValueAtTime(timing.clicks ? level : 0, now + 0.008);
  }
  const blocks = new Map<boolean, ReturnType<typeof woodBlock>>();
  let origin = context.currentTime + 0.04;
  let index = 0, pulse = 0;
  function reset(position: number, next: Timing, initial = false) {
    if (!initial) {
      output.disconnect();
      output = context.createGain();
      output.connect(context.destination);
      clicks = context.createGain();
      clicks.gain.value = next.clicks ? level : 0;
      clicks.connect(output);
    }
    timing = next;
    offset = position;
    origin = context.currentTime + 0.04;
    index = 0;
    pulse = next.standalone ? Math.ceil(position) : 0;
    while (pulse < next.pulses.length && next.pulses[pulse].at < position - 1e-6) pulse++;
  }
  const audioTime = (at: number) => origin + (at - offset) / timing.speed;
  const positionAt = (now: number) => offset + Math.max(0, now - origin) * timing.speed;
  function click(at: number, strong: boolean) {
    const from = Math.max(context.currentTime, audioTime(at));
    const source = context.createBufferSource();
    const buffer = blocks.get(strong) ?? woodBlock(context, strong);
    blocks.set(strong, buffer);
    source.buffer = buffer;
    source.connect(clicks);
    source.start(from);
  }
  function tick() {
    const now = context.currentTime;
    const position = positionAt(now);
    const horizon = position + 0.25 * timing.speed;
    if (timing.clicks) {
      while (timing.standalone || pulse < timing.pulses.length) {
        const at = timing.standalone ? pulse : timing.pulses[pulse].at;
        if (at >= horizon) break;
        if (audioTime(at) >= now - 0.03) click(at, timing.standalone
          ? pulse % timing.standalone === 0 : timing.pulses[pulse].number === 1);
        pulse++;
      }
    }
    while (index < notes.length && notes[index].at < horizon) {
      const note = notes[index++];
      const from = Math.max(now, audioTime(Math.max(offset, note.at)));
      const to = audioTime(note.at + note.duration);
      if (to <= from) continue;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency(note.midi);
      const ramp = Math.min(0.015, (to - from) / 3);
      envelope.gain.setValueAtTime(0, from);
      envelope.gain.linearRampToValueAtTime(0.11, from + ramp);
      envelope.gain.setValueAtTime(0.11, to - ramp);
      envelope.gain.linearRampToValueAtTime(0, to);
      oscillator.connect(envelope);
      envelope.connect(output);
      oscillator.start(from);
      oscillator.stop(to);
    }
    progress(position);
  }
  function schedule() {
    try {
      tick();
    } catch (error) {
      console.error(error);
      fail();
    }
  }
  reset(offset, timing, true);
  const timer = setInterval(schedule, 25);
  return {
    setVolume,
    seek(position: number) {
      reset(position, timing);
      schedule();
    },
    configure(next: Timing) {
      if (timing.speed === next.speed && timing.pulses === next.pulses) {
        timing = next;
        setVolume(level * 100);
        return;
      }
      reset(positionAt(context.currentTime), next);
      schedule();
    },
    async stop() {
      clearInterval(timer);
      context.onerror = null;
      output.disconnect();
      await context.close();
    },
  };
}
