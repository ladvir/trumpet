import { useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { AppState, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { getDocumentAsync } from 'expo-document-picker';
import { activateKeepAwakeAsync, deactivateKeepAwake, isAvailableAsync } from 'expo-keep-awake';
import { listen, readBytes, readSetting, requestMicrophone, saveSetting } from './src/device';
import { Scale, Staff } from './src/Notation';
import { Timeline } from './src/Timeline';
import { describe, smoothPitch } from './src/pitch';
import { currentAt, parseScore, pulseGrid, maxBytes, ScoreError, type Score, type SymbolEvent } from './src/score';
import { play } from './src/play';
import * as library from './src/library';
import { Library, Metronome, type Settings } from './src/Tools';
import { Exercises } from './src/Exercises';
import { lessons } from './src/lessons';

type Song = Score & library.Entry;
const original: Settings = { speed: 1, meter: '', clicks: false };
type Stop = () => Promise<void>;

function percentage(key: string, fallback: number) {
  try {
    const stored = Number(readSetting(key) ?? fallback);
    if (Number.isInteger(stored) && stored >= 0 && stored <= 100) return stored;
    throw Error(`Neplatná hodnota: ${key}`);
  } catch (error) {
    console.error(error);
    return fallback;
  }
}

function Screen() {
  const dark = useColorScheme() === 'dark';
  const { height, fontScale } = useWindowDimensions();
  const [available, setAvailable] = useState(height - 80);
  const [bodyHeight, setBodyHeight] = useState(320);
  const compact = available < 590;
  const size = Math.min(bodyHeight, 516);
  const micSize = Math.max(32, Math.min(74, size * 0.32 - 58 * fontScale));
  const [paper, ink, muted, accent, tint, inverse] = dark
    ? ['#101B1B', '#F2FAF8', '#B1C5C3', '#75E3C4', '#213B38', '#07291F']
    : ['#F8FBFA', '#132D30', '#496263', '#006954', '#DEEFEB', '#F7FFFD'];
  const [tab, setTab] = useState(0);
  const player = tab === 1;
  const [hz, setHz] = useState<number | null>(null);
  const [storedSong, setSong] = useState<Song>();
  const [lesson, setLesson] = useState<number | null>(0);
  const song = lesson === null && storedSong ? storedSong : lessons[lesson ?? 0];
  const [entries, setEntries] = useState<library.Entry[]>([]);
  const [showLibrary, setShowLibrary] = useState(false);
  const [practice, setPractice] = useState<Settings>({ clicks: false, speed: 1.5, meter: '4/4' });
  const [settings, setSettings] = useState(original);
  const [count, setCount] = useState(1);
  const [volume, setVolume] = useState(() => percentage('metronomeVolume', 70));
  const [sensitivity, setSensitivity] = useState(() => percentage('pitchSensitivity', 65));
  const response = useRef(sensitivity);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [micError, setMicError] = useState('');
  const retry = useRef(false);
  const released = useRef(Promise.resolve());
  const level = useRef(volume);
  const standalone = useRef<Awaited<ReturnType<typeof play>> | null>(null);
  const sample = useRef<ReturnType<typeof play> | null>(null);
  const [preview, setPreview] = useState(0);
  const [time, setTime] = useState(0);
  const [active, setActive] = useState(false);
  const [opening, setOpening] = useState(false);
  const [solo, setSolo] = useState<SymbolEvent | null>(null);
  const playback = useRef<Awaited<ReturnType<typeof play>> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const current = useRef<Promise<Stop> | null>(null);
  const generation = useRef(0);
  const filterClicks = useRef(false);
  const pulses = useMemo(() => !song ? [] : !settings.meter ? song.pulses :
    pulseGrid(song.tempos, [{ start: 0, end: song.quarters, signature: settings.meter }]), [song, settings.meter]);
  const timing = useMemo(() => ({ ...settings, pulses }), [settings, pulses]);

  function changeVolume(value: number) {
    level.current = value;
    setVolume(value);
    if (sample.current) {
      const pending = sample.current;
      void pending.then(engine => {
        if (sample.current === pending) engine.setVolume(value);
      }, () => undefined);
    } else {
      standalone.current?.setVolume(value);
      playback.current?.setVolume(value);
    }
    try {
      saveSetting('metronomeVolume', value);
    } catch (error) {
      console.error(error);
      setError('Hlasitost se nepodařilo uložit pro příští spuštění.');
    }
  }

  function changeSensitivity(value: number) {
    response.current = value;
    setSensitivity(value);
    try {
      saveSetting('pitchSensitivity', value);
    } catch (error) {
      console.error(error);
      setError('Citlivost se nepodařilo uložit pro příští spuštění.');
    }
  }

  function stopPreview() {
    const pending = sample.current;
    if (!pending) return;
    sample.current = null;
    setPreview(0);
    void pending.then(engine => engine.stop(), () => undefined).catch(console.error);
    standalone.current?.setVolume(level.current);
    playback.current?.setVolume(level.current);
    filterClicks.current = practice.clicks;
  }

  function audition() {
    if (sample.current) return;
    const signature = pulse?.signature ?? practice.meter;
    const [beats, denominator] = signature.split('/').map(Number);
    const interval = 60 / (base * (scoreMode ? settings : practice).speed) * 4 / denominator;
    const length = Math.min(beats, 8, Math.ceil(5 / interval));
    const demo = Array.from({ length }, (_, i) => ({ at: interval * i, number: i + 1, signature }));
    const end = demo[length - 1].at + 0.11;
    setPreview(1);
    filterClicks.current = true;
    standalone.current?.setVolume(0);
    playback.current?.setVolume(0);
    function failed() {
      if (sample.current !== pending) return;
      stopPreview();
      setError('Ukázku metronomu se nepodařilo přehrát.');
    }
    const pending = play([], 0, position => {
      if (sample.current !== pending) return;
      if (position >= end) stopPreview();
      else setPreview(currentAt(demo, position, p => p.at).number);
    }, failed, { speed: 1, clicks: true, pulses: demo, preview: true });
    sample.current = pending;
    pending.then(engine => {
      if (sample.current === pending) engine.setVolume(level.current);
    }).catch(error => { console.error(error); failed(); });
  }

  useEffect(() => {
    if (!solo) playback.current?.configure(timing);
  }, [timing, solo]);

  useEffect(() => {
    filterClicks.current = practice.clicks;
    if (!practice.clicks || player) return;
    const [beats, denominator] = practice.meter.split('/').map(Number);
    let disposed = false;
    function failed() {
      if (disposed) return;
      setPractice(prev => ({ ...prev, clicks: false }));
      setError('Metronom se nepodařilo spustit.');
    }
    const engine = play([], 0, position => {
      if (!disposed) setCount(Math.floor(position) % beats + 1);
    }, failed, { clicks: true, speed: practice.speed * denominator / 4, standalone: beats, pulses: [] });
    engine.then(audio => {
      if (disposed) return;
      standalone.current = audio;
      audio.setVolume(sample.current ? 0 : level.current);
    }).catch(error => { console.error(error); failed(); });
    return () => {
      disposed = true;
      standalone.current = null;
      void engine.then(audio => audio.stop(), () => undefined).catch(console.error);
    };
  }, [practice, player]);

  async function stop() {
    const token = ++generation.current;
    const pending = current.current;
    current.current = null;
    playback.current = null;
    setSolo(null);
    setActive(false);
    setOpening(false);
    setHz(null);
    if (!pending) return;
    setBusy(true);
    try {
      await (await pending)();
    } catch (e) {
      console.error(e);
      setError('Zvuk se nepodařilo ukončit.');
    } finally {
      if (token === generation.current) setBusy(false);
    }
  }

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      setForeground(state === 'active');
      if (state === 'background') stopPreview();
      if (state === 'background' && current.current) void stop();
      if (state === 'background') setPractice(prev => prev.clicks ? { ...prev, clicks: false } : prev);
    });
    setForeground(AppState.currentState === 'active');
    return () => { sub.remove(); stopPreview(); void stop(); };
  }, []);

  useEffect(() => {
    if (!foreground) return;
    const tag = `trumpet-${Date.now()}`;
    let disposed = false;
    const lock = isAvailableAsync().then(async available => {
      if (!available || disposed) return false;
      await activateKeepAwakeAsync(tag);
      return true;
    }).catch(error => { console.warn(error); return false; });
    return () => {
      disposed = true;
      void lock.then(held => held ? deactivateKeepAwake(tag) : undefined).catch(console.warn);
    };
  }, [foreground]);

  useEffect(() => {
    if (tab !== 0 || !foreground) {
      setMicError('');
      return;
    }
    if (micError) return;
    const controller = new AbortController();
    const { signal } = controller;
    let pending: Promise<Stop> | undefined;
    let previous: number | null = null;
    let consistent = 0;
    const fail = (message: string) => {
      if (!signal.aborted) setMicError(message);
    };
    async function connect() {
      await released.current;
      if (signal.aborted) return;
      const manual = retry.current;
      retry.current = false;
      await requestMicrophone(manual, signal);
      if (signal.aborted || AppState.currentState !== 'active') return;
      pending = listen(value => {
        if (signal.aborted) return;
        setOpening(false);
        setActive(true);
        consistent = value && previous && Math.abs(value / previous - 1) < 0.05 ? consistent + 1 : 1;
        if (!filterClicks.current || !value || consistent >= 3) {
          const sensitivity = response.current;
          setHz(last => smoothPitch(last, value, sensitivity));
        }
        previous = value;
      }, fail, signal);
      await pending;
    }
    setOpening(true);
    void connect().catch(error => {
      console.error(error);
      fail(error instanceof Error ? error.message : 'Mikrofon se nepodařilo spustit.');
    });
    return () => {
      controller.abort();
      if (pending) released.current = pending.then(close => close(), () => undefined).catch(error => {
        console.error(error);
        setError('Mikrofon se nepodařilo ukončit.');
      });
      setOpening(false);
      setActive(false);
      setHz(null);
    };
  }, [foreground, tab, micError]);

  async function start(selected?: SymbolEvent) {
    if (busy || !song || !player) return;
    if (current.current) {
      if (!selected && !solo) return stop();
      await stop();
      if (AppState.currentState === 'background') return;
    }
    setError('');
    setBusy(true);
    const token = ++generation.current;
    const fail = (message: string) => {
      if (token !== generation.current) return;
      setError(message);
      void stop();
    };
    try {
      await released.current;
      if (token !== generation.current || AppState.currentState !== 'active') return;
      const single = selected && selected.midi !== null
        ? { midi: selected.midi, at: 0, duration: Math.min(2, Math.max(0.25, selected.duration)) } : null;
      const offset = single || time >= song.seconds ? 0 : time;
      if (selected) setSolo(selected);
      else setTime(offset);
      current.current = play(single ? [single] : song.notes, offset, position => {
        if (token !== generation.current) return;
        if (position >= (single?.duration ?? song.seconds)) {
          if (!single) setTime(0);
          void stop();
        } else if (!single) setTime(position);
      }, () => fail('Zvuk byl přerušen. Zkuste to znovu.'), single ? undefined : timing).then(engine => {
        if (token === generation.current) {
          playback.current = engine;
          engine.setVolume(sample.current ? 0 : level.current);
        }
        return engine.stop;
      });
      await current.current;
      if (token === generation.current) setActive(!selected);
    } catch (e) {
      if (token !== generation.current) return;
      if (AppState.currentState === 'background') setPractice(prev => ({ ...prev, clicks: false }));
      current.current = null;
      setOpening(false);
      setActive(false);
      setHz(null);
      setSolo(null);
      setError('Zvuk se nepodařilo spustit.');
      console.error(e);
    } finally {
      if (token === generation.current) setBusy(false);
    }
  }

  function seek(position: number) {
    if (!song || busy) return;
    const next = Math.max(0, Math.min(song.seconds, position));
    setTime(next);
    if (solo || next >= song.seconds) {
      void stop();
    } else {
      playback.current?.seek(next);
    }
  }

  function selectSource(next: number | null) {
    setLesson(next);
    setTime(0);
    setSettings(original);
    setError('');
    try {
      saveSetting('practiceSource', next ?? 'library');
    } catch (error) {
      console.error(error);
      setError('Výběr se nepodařilo uložit.');
    }
  }

  function load(entry: library.Entry, score: Score) {
    setSong({ ...score, ...entry });
    selectSource(null);
    setPractice(prev => ({ ...prev, clicks: false }));
    setShowLibrary(false);
  }

  const restored = useRef(false);
  useEffect(() => {
    if (!player || restored.current) return;
    restored.current = true;
    void manage(async () => {
      const stored = await library.list();
      setEntries(stored);
      const source = readSetting('practiceSource');
      if (stored.length) {
        setSong({ ...parseScore(await library.read(stored[0].id)), ...stored[0] });
        if (source === null || source === 'library') setLesson(null);
      }
      if (source && lessons[Number(source)]) setLesson(Number(source));
    });
  }, [player]);

  async function manage(task: () => Promise<void>) {
    if (busy) return false;
    if (current.current) await stop();
    setError('');
    setBusy(true);
    try {
      await task();
      return true;
    } catch (e) {
      console.error(e);
      setError(e instanceof ScoreError ? e.message : 'Knihovnu se nepodařilo načíst nebo změnit. Zkontrolujte volné místo.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function open() {
    if (current.current) await stop();
    setShowLibrary(false);
    setError('');
    setBusy(true);
    try {
      const result = await getDocumentAsync({ copyToCacheDirectory: true });
      if (result.canceled) return;
      const file = result.assets[0];
      if ((file.size ?? 0) > maxBytes) throw new ScoreError('Soubor přesahuje 4 MiB.');
      const bytes = await readBytes(file.uri);
      const score = parseScore(bytes);
      const id = Date.now();
      const entry = { id, name: file.name, opened: id };
      try {
        await library.save(entry, bytes);
      } catch (error) {
        console.error(error);
        throw new ScoreError('Skladbu nelze uložit do knihovny. Zkontrolujte volné místo.');
      }
      setEntries(prev => [entry, ...prev]);
      load(entry, score);
    } catch (e) {
      console.error(e);
      setError(e instanceof ScoreError
        ? e.message : 'Soubor se nepodařilo načíst. Zkontrolujte jeho formát.');
    } finally {
      setBusy(false);
    }
  }

  const reading = hz ? describe(hz) : null;
  const waiting = Platform.OS === 'web' && opening;
  const denied = Platform.OS !== 'web' && micError.startsWith('Povolte mikrofon');
  const colors = { ink, muted, tint, accent, paper };
  const scoreMode = player;
  const pulse = scoreMode && pulses.length ? currentAt(pulses, time, p => p.at) : null;
  const base = scoreMode ? currentAt(song.tempos, time, t => t.at).bpm : 60;
  const metronome = <Metronome colors={colors} settings={scoreMode ? settings : practice}
    volume={volume} setVolume={changeVolume} preview={preview} audition={audition} stopPreview={stopPreview}
    change={scoreMode ? setSettings : setPractice}
    base={base}
    signature={pulse?.signature ?? practice.meter} beat={pulse?.number ?? count}
    playing={scoreMode ? active : practice.clicks} song={scoreMode} disabled={busy} />;
  async function showFiles() {
    if (current.current) await stop();
    setError('');
    setShowLibrary(true);
  }
  const props = { ink, muted, accent, reading };
  const prompt = active ? 'Poslouchám…' : waiting ? 'Povolte mikrofon v prohlížeči.' : 'Spouštím mikrofon…';
  const label = reading ? `${reading.name}${reading.octave}` : prompt;
  const action = (name: ComponentProps<typeof Icon>['name'], title: string, press: () => void, secondary = false) =>
    <Pressable accessibilityRole="button" disabled={busy} onPress={press}
      style={({ pressed }) => [s.action, { backgroundColor: secondary ? tint : accent, opacity: pressed || busy ? 0.65 : 1 }]}>
      <Icon name={name} size={23} color={secondary ? accent : inverse} />
      <Text style={[s.button, { color: secondary ? accent : inverse, flexShrink: 1 }]}>{title}</Text>
    </Pressable>;

  return <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
    <StatusBar style={dark ? 'light' : 'dark'} />
    {showLibrary && <Library colors={colors} entries={entries} busy={busy} error={error} open={open}
      close={() => { setShowLibrary(false); setError(''); }}
      choose={entry => manage(async () => {
        const score = parseScore(await library.read(entry.id));
        const next = { ...entry, opened: Date.now() };
        await library.save(next);
        setEntries([next, ...entries.filter(item => item.id !== next.id)]);
        load(next, score);
      })}
      rename={entry => manage(async () => {
        await library.save(entry);
        setEntries(entries.map(item => item.id === entry.id ? entry : item));
        if (storedSong?.id === entry.id) setSong({ ...storedSong, name: entry.name });
      })}
      remove={entry => manage(async () => {
        await library.remove(entry.id);
        const remaining = entries.filter(item => item.id !== entry.id);
        setEntries(remaining);
        if (storedSong?.id === entry.id) {
          setSong(undefined);
          if (lesson === null) selectSource(0);
          if (remaining.length) {
            const next = remaining[0];
            setSong({ ...parseScore(await library.read(next.id)), ...next });
            if (lesson === null) selectSource(null);
          }
        }
      })} />}
    {player ? <Exercises colors={colors} foreground={foreground} released={released}
      index={lesson} selectSource={selectSource} songName={storedSong?.name} showFiles={showFiles}
      score={song} speed={settings.speed} position={time} metronome={metronome} playbackError={error}
      {...{ active, busy, solo, start, stop, seek }} /> : <ScrollView contentContainerStyle={s.scroll}
      onLayout={event => setAvailable(event.nativeEvent.layout.height)}>
      <View style={[s.main, { minHeight: available, paddingVertical: compact ? 4 : 10, gap: compact ? 4 : 8 }]}>
        <View style={s.header}>
          <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit
            style={[s.title, { color: ink, flex: 1 }, compact && { fontSize: 26 }]}>Ladička</Text>
          {metronome}
        </View>
        <View onLayout={event => setBodyHeight(event.nativeEvent.layout.height)}
          style={[s.body, { minHeight: 170 + 90 * Math.max(1, fontScale), gap: micError ? 8 : 0 }]}>
          {micError ? <>
            <Text accessibilityRole="alert" style={[s.caption, { color: dark ? '#FFACA9' : '#A01F26' }]}>{micError}</Text>
            {Platform.OS === 'web' && <>
              <Text style={[s.caption, { color: ink }]}>Pokud se žádost nezobrazí, otevřete adresu přímo v Safari, Edge nebo Chromu:</Text>
              <Text selectable accessibilityRole="link" onPress={() => Linking.openURL(window.location.href)}
                style={[s.caption, { color: accent, textDecorationLine: 'underline', paddingVertical: 10 }]}>{window.location.href}</Text>
            </>}
            {denied ? action('cog', 'Otevřít nastavení', () => void Linking.openSettings().catch(console.error)) :
              action('refresh', 'Zkusit znovu', () => { retry.current = true; setMicError(''); })}
          </> : <View style={s.readout}>
            <View style={{ width: '100%', height: size * 0.4 }}><Scale {...props} /></View>
            <View accessible accessibilityLiveRegion="polite"
              accessibilityLabel={reading ? `${label}, ${reading.cents} centů, ${hz?.toFixed(1)} Hz` : label}
              style={{ width: '100%', height: size * 0.32 }}>
              <View style={s.readout}>
                {reading ? <Text numberOfLines={1} adjustsFontSizeToFit
                  maxFontSizeMultiplier={1.15} style={[s.pitch, { fontSize: size * 0.18, color: ink }]}>
                  {reading.name}<Text style={{ fontSize: size * 0.085, color: muted }}>{reading.octave}</Text>
                </Text> : <View style={{ alignItems: 'center' }}>
                  <Icon name="microphone-outline" color={muted} size={micSize}
                    allowFontScaling={false} style={{ lineHeight: micSize, includeFontPadding: false }} />
                  <Text maxFontSizeMultiplier={1.4} style={[s.caption, { color: muted }]}>{prompt}</Text>
                </View>}
              </View>
            </View>
            <Staff {...props} height={size * 0.28} />
          </View>}
        </View>
        {!!error && <Text accessibilityRole="alert" style={[s.caption, { color: dark ? '#FFACA9' : '#A01F26' }]}>{error}</Text>}
        {waiting ? action('close', 'Zrušit čekání', () => setMicError('Čekání na mikrofon bylo zrušeno.'), true) :
          <View style={[s.row, { alignItems: 'center', gap: 10, height: 56 }]}>
            <Text style={{ color: muted, fontSize: 15, fontWeight: '600' }}>Citlivost</Text>
            <View style={{ flex: 1 }}>
              <Timeline percentLabel="Citlivost ladění" time={sensitivity} seconds={100} seek={changeSensitivity}
                disabled={false} accent={accent} muted={muted} />
            </View>
            <Text style={{ color: ink, width: 52, textAlign: 'right', fontVariant: ['tabular-nums'] }}>{sensitivity} %</Text>
          </View>}
      </View>
    </ScrollView>}
    <View style={[s.row, { borderTopWidth: 1, borderColor: tint, paddingTop: 6 }]}>
      {['Ladička', 'Cvičení'].map((title, i) => {
        const selected = tab === i;
        const color = selected ? accent : muted;
        return <Pressable key={title} accessibilityRole="tab" accessibilityState={{ selected }}
          disabled={busy || selected} style={s.choice} onPress={async () => {
            setError('');
            setPractice(prev => ({ ...prev, clicks: false }));
            await stop();
            setTab(i);
          }}>
          <Icon name={i ? 'school-outline' : 'tune-vertical'} size={25} color={color} />
          <Text style={{ fontWeight: '600', fontSize: 14, color }}>{title}</Text>
        </Pressable>;
      })}
    </View>
  </SafeAreaView>;
}

export default function App() {
  return <SafeAreaProvider><Screen /></SafeAreaProvider>;
}

const s = StyleSheet.create({
  readout: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  pitch: {
    fontWeight: '700', includeFontPadding: false, textAlign: 'center',
    ...Platform.select({ web: { textBoxTrim: 'trim-both', textBoxEdge: 'cap alphabetic' } }),
  },
  scroll: { flexGrow: 1, alignItems: 'center' },
  main: { flexGrow: 1, width: '100%', maxWidth: 520, paddingHorizontal: 22, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  title: { fontSize: 32, fontWeight: '700', letterSpacing: -1 },
  caption: { fontSize: 16, lineHeight: 24, textAlign: 'center' },
  row: { flexDirection: 'row', justifyContent: 'center' },
  small: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  choice: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', padding: 8, borderRadius: 13 },
  body: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 8 },
  action: { minHeight: 56, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, padding: 12, borderRadius: 18, flexShrink: 1, flexGrow: 0 },
  button: { fontWeight: '600', fontSize: 16, textAlign: 'center' },
});
