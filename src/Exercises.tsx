import { useEffect, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from 'react';
import { AppState, Linking, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { listen, readSetting, requestMicrophone, saveSetting } from './device';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { byLesson, evaluate, lessons, sections, type Frame, type Profile, type Result } from './lessons';
import { currentAt } from './score';
import type { Score, SymbolEvent } from './score';
import { Timeline } from './Timeline';
import { Sheet } from './Sheet';
import { Button, Panel, type Colors } from './Tools';

const key = 'trumpet.profiles.v1';
type Mode = 'idle' | 'opening' | 'count' | 'play';
type Props = {
  colors: Colors; foreground: boolean; released: RefObject<Promise<void>>;
  index: number | null; selectSource: (index: number | null) => void;
  songName?: string; showFiles: () => void; score: Score; speed: number; position: number;
  active: boolean; busy: boolean; solo: SymbolEvent | null; metronome: ReactNode; playbackError: string;
  start: (note?: SymbolEvent) => void; stop: () => Promise<void>; seek: (seconds: number) => void;
};
const clock = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;

function loadProfiles(): Profile[] | null {
  try {
    const profiles = JSON.parse(readSetting(key) ?? '[]');
    if (!Array.isArray(profiles) || !profiles.every(p => typeof p.name === 'string' && Array.isArray(p.history)
      && p.history.every((r: Result) => lessons[r.lesson] && lessons[r.next] && lessons[r.drill]))) {
      throw Error('Neplatné profily.');
    }
    return profiles;
  } catch (error) {
    console.error(error);
    return null;
  }
}

function Progress({ profile, colors, detail }: { profile: Profile; colors: Colors; detail: (item: Result) => void }) {
  const [expanded, setExpanded] = useState<number>();
  const groups = byLesson(profile.history);
  return <>
    <Text style={[s.heading, { color: colors.ink }]}>{profile.name}</Text>
    <Text style={{ color: colors.muted }}>Odehraná cvičení: {groups.length} · Hodnocené pokusy: {profile.history.length}</Text>
    {!groups.length && <Text style={{ color: colors.muted }}>Zatím žádné známky. Dokončete první pokus.</Text>}
    {groups.map(attempts => {
      const latest = attempts[0];
      const open = expanded === latest.lesson;
      return <View key={latest.lesson} style={{ gap: 6 }}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
          onPress={() => setExpanded(open ? undefined : latest.lesson)}
          style={[s.row, { padding: 12, backgroundColor: colors.tint, borderRadius: 12 }]}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 16 }}>{lessons[latest.lesson].title}</Text>
            <Text style={{ color: colors.ink }}>{new Date(latest.date).toLocaleDateString('cs-CZ')} · Poslední známka: {latest.grade}</Text>
          </View>
          <Icon name={open ? 'chevron-up' : 'chevron-down'} size={24} color={colors.accent} />
        </Pressable>
        {open && attempts.map((item, i) => <Button key={i} colors={colors}
          title={`${new Date(item.date).toLocaleString('cs-CZ')} · Známka ${item.grade}`} press={() => detail(item)} />)}
      </View>;
    })}
  </>;
}

export function Exercises({ colors, foreground, released, index, selectSource, songName, showFiles,
  score, speed, position, active, busy, solo, metronome, playbackError, start, stop, seek }: Props) {
  const [profiles, setProfiles] = useState(loadProfiles);
  const profile = profiles?.[0];
  const task = index === null ? null : lessons[index];
  const latest = profile?.history.find(item => item.lesson === index);
  const [section, setSection] = useState(0);
  const [modal, setModal] = useState<'profiles' | 'lessons' | 'history' | 'result' | 'help' | null>(null);
  const { height, fontScale } = useWindowDimensions();
  const compact = height < 680 * Math.max(fontScale, 1);
  const [name, setName] = useState('');
  const [edit, setEdit] = useState<'new' | 'rename' | 'delete'>('new');
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result>();
  const [mode, setMode] = useState<Mode>('idle');
  const [time, setTime] = useState(0);
  const frames = useRef<Frame[]>([]);
  const session = useRef<AbortController | null>(null);
  const pending = useRef<Promise<() => Promise<void>> | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const { ink, muted, accent, tint } = colors;
  const idle = mode === 'idle';

  function release() {
    clearInterval(timer.current);
    session.current?.abort();
    session.current = null;
    if (pending.current) {
      released.current = pending.current.then(stop => stop(), () => undefined).catch(error => {
        console.error(error);
        setError('Zvuk se nepodařilo ukončit.');
      });
      pending.current = null;
    }
  }

  function cancel() {
    release();
    frames.current = [];
    setMode('idle');
    setTime(0);
  }

  useEffect(() => {
    if (!foreground) cancel();
    return release;
  }, [foreground]);

  function save(list: Profile[]) {
    try {
      saveSetting(key, JSON.stringify(list));
      setProfiles(list);
      setError('');
      return true;
    } catch (error) {
      console.error(error);
      setError('Změny se nepodařilo uložit. Zkontrolujte volné místo a přístup k úložišti.');
      return false;
    }
  }

  async function choose(next: number | null) {
    if (!idle || busy) return;
    if (next !== index) {
      await stop();
      selectSource(next);
    }
    setModal(null);
    setError('');
  }

  function switchTo(list: Profile[]) {
    if (!save(list)) return;
    setModal(null);
    setResult(undefined);
    setEdit('new');
    setName('');
  }

  function submitName() {
    if (!profiles) return;
    const value = name.trim();
    if (!value || profiles.some(p => !(edit === 'rename' && p === profile) &&
      p.name.toLocaleLowerCase('cs') === value.toLocaleLowerCase('cs'))) {
      setError('Zadejte jméno, které ještě nemá jiný profil.');
      return;
    }
    if (edit === 'rename' && profile) switchTo([{ ...profile, name: value }, ...profiles.slice(1)]);
    else switchTo([{ name: value, history: [] }, ...profiles]);
  }

  async function begin() {
    if (session.current || !foreground || busy || !task || !profile) return;
    const controller = new AbortController();
    const { signal } = controller;
    session.current = controller;
    setError('');
    setTime(0);
    setMode('opening');
    const fail = (message: string) => {
      if (signal.aborted) return;
      cancel();
      setError(message);
    };
    try {
      await stop();
      if (signal.aborted) return;
      seek(0);
      await released.current;
      if (signal.aborted) return;
      await requestMicrophone(true, signal);
      if (signal.aborted || AppState.currentState !== 'active') return;
      frames.current = [];
      let firstBeat: number | undefined;
      const scoreTime = (now: number, start: number) => (now - start) * speed / 1000;
      const tick = () => {
        if (signal.aborted || firstBeat === undefined) return;
        if (AppState.currentState !== 'active') {
          cancel();
          return;
        }
        const now = performance.now();
        if (now < firstBeat) {
          setMode('count');
          setTime(Math.ceil((firstBeat - now) / 1000));
          return;
        };
        const elapsed = scoreTime(now, firstBeat);
        if (elapsed >= task.seconds) {
          finish();
          return;
        }
        setMode('play');
        setTime(elapsed);
      }
      // Start the fixed countdown only when the microphone delivers its first buffer.
      pending.current = listen(hz => {
        if (signal.aborted) return;
        const now = performance.now();
        if (firstBeat === undefined) {
          firstBeat = now + 5000;
          timer.current = setInterval(tick, 25);
          tick();
        }
        const at = scoreTime(now, firstBeat);
        if (at >= 0 && at < task.seconds) frames.current.push({ at, hz });
      }, fail, signal);
      await pending.current;
    } catch (error) {
      console.error(error);
      fail(error instanceof Error ? error.message : 'Zvuk se nepodařilo spustit.');
    }
  }

  function finish() {
    if (index === null || !session.current) return;
    const score = evaluate(index, frames.current, speed);
    cancel();
    if (!score || !profile || !profiles) {
      setError('Málo rozpoznatelného zvuku. Zkuste to znovu blíž k mikrofonu.');
      return;
    }
    save([{ ...profile, history: [score, ...profile.history] }, ...profiles.slice(1)]);
    setResult(score);
    setModal('result');
  }

  const warning = !!error && <Text accessibilityRole="alert" style={{ color: ink, fontSize: 15 }}>{error}</Text>;
  const status = mode === 'opening' ? 'Čekám na mikrofon…' : mode === 'count' ? `Připravte se: ${time}` :
    time < score.pulses[0].at ? 'Hrajte · předtaktí' : `Hrajte · doba ${currentAt(score.pulses, time, p => p.at).number}`;
  const icon = (name: ComponentProps<typeof Icon>['name'], label: string, press: () => void, disabled = false) =>
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={busy || disabled}
      onPress={press} style={[s.icon, { opacity: busy || disabled ? .35 : 1 }]}>
      <Icon name={name} size={25} color={accent} />
    </Pressable>;
  function manageProfiles() {
    setEdit('new'); setName(''); setError(''); setModal('profiles');
  }
  return <View style={[s.page, compact && { gap: 2, paddingVertical: 2 }]}>
    {idle ? <>
      <View style={s.row}>
        <Pressable accessibilityRole="button" accessibilityLabel="Spravovat profily" disabled={busy || !profiles}
          onPress={manageProfiles} style={[s.profile, { backgroundColor: tint }]}>
          <Text numberOfLines={1} style={{ color: accent, fontWeight: '700' }}>{profile?.name ?? 'Profily'}</Text>
        </Pressable>
        {metronome}
        {icon('bookshelf', 'Knihovna', showFiles)}
      </View>
      <View style={s.row}>
        {index !== null && icon('chevron-left', 'Předchozí cvičení', () => choose(index - 1), index === 0)}
        <Pressable accessibilityRole="button" accessibilityLabel="Vybrat cvičení nebo skladbu" disabled={busy}
          accessibilityValue={{ text: task?.title ?? songName }}
          onPress={() => { setSection(sections.filter(group => group.start <= (index ?? 0)).length - 1); setModal('lessons'); }}
          style={{ flex: 1, minHeight: 48, justifyContent: 'center', alignItems: 'center' }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: accent, fontSize: compact ? 16 : 18, fontWeight: '700', maxWidth: '100%' }}>
            {index === null ? songName : `${index + 1}. ${task?.title}`} ▾
          </Text>
        </Pressable>
        {index !== null && icon('chevron-right', 'Další cvičení', () => choose(index + 1), index === lessons.length - 1)}
      </View>
      {task && !compact && <Text style={[s.body, { color: ink }]}>{task.instruction}</Text>}
      {latest && <Pressable accessibilityRole="button" hitSlop={{ top: 7, bottom: 7 }} onPress={() => { setResult(latest); setModal('result'); }}
        style={{ minHeight: compact ? 28 : 44, justifyContent: 'center' }}>
        <Text style={{ color: accent, fontWeight: '600', textAlign: 'center' }}>Poslední známka: {latest.grade} · {new Date(latest.date).toLocaleDateString('cs-CZ')}</Text>
      </Pressable>}
    </> : <Text accessibilityLiveRegion="polite" style={[s.heading, { color: accent }]}>{status}</Text>}
    <Sheet key={index ?? songName} symbols={score.symbols} time={idle ? position : mode === 'play' ? time : 0} active={idle ? active : mode === 'play'}
      solo={idle ? solo : null} onSelect={idle && !busy ? start : undefined} {...colors} />
    {!!playbackError && <Text accessibilityRole="alert" style={{ color: ink }}>{playbackError}</Text>}
    {!profiles && <Text accessibilityRole="alert" style={{ color: ink }}>Profily nelze načíst. Zkontrolujte místní úložiště.</Text>}
    {!modal && warning}
    {error.startsWith('Povolte mikrofon v nastavení telefonu') &&
      <Button colors={colors} title="Otevřít nastavení" press={() => void Linking.openSettings().catch(console.error)} />}
    {idle ? <>
      <View style={s.row}>
        <Text style={{ color: muted, fontVariant: ['tabular-nums'] }}>{clock(position / speed)} / {clock(score.seconds / speed)}</Text>
        <View style={{ flex: 1 }}>
          <Timeline time={position / speed} seconds={score.seconds / speed}
            accent={accent} muted={muted} disabled={busy} seek={seconds => seek(seconds * speed)} />
        </View>
      </View>
      <View style={s.row}>
        {icon('skip-backward', 'Na začátek', () => seek(0), position === 0 && !solo)}
        {icon(active ? 'pause' : 'play', active ? 'Pozastavit' : position ? 'Pokračovat' : task ? 'Přehrát vzor' : 'Přehrát', () => start())}
        {task && icon('information-outline', 'Pokyny', () => setModal('help'))}
        {profile && icon('history', 'Historie', () => setModal('history'))}
        {task && <Button colors={colors} selected disabled={!profiles || busy} title={profile ? 'Začít pokus' : 'Zadat jméno'}
          press={() => profile ? void begin() : manageProfiles()} />}
      </View>
    </> : <Button colors={colors} selected title="Zrušit pokus" press={cancel} />}
    {modal && <Panel colors={colors} close={() => setModal(null)}
      title={{ profiles: 'Místní profily', lessons: 'Výběr skladby a cvičení', history: 'Historie', result: 'Výsledek', help: 'Pokyny' }[modal]}>
      {warning}
      {modal === 'help' && <Text style={[s.body, { color: ink }]}>{task?.instruction} Po pěti sekundách začněte hrát podle červené čáry. Vzor nezazní. Pokus se vyhodnotí automaticky.</Text>}
      {modal === 'profiles' && profiles && <>
        <Text style={[s.body, { color: muted }]}>Bez přihlášení. Pokrok zůstává jen v tomto zařízení. Smazáním dat o něj přijdete.</Text>
        {edit === 'delete' && profile ? <>
          <Text style={[s.body, { color: ink }]}>Smazat profil {profile.name} i všechny jeho známky?</Text>
          <Button colors={colors} title="Ano, smazat" press={() => switchTo(profiles.slice(1))} />
          <Button colors={colors} title="Zrušit" press={() => setEdit('new')} />
        </> : <>
          {profiles.map(item => <Button key={item.name} colors={colors} selected={item === profile}
            title={item.name} press={() => switchTo([item, ...profiles.filter(p => p !== item)])} />)}
          {profile && <Button colors={colors} title="Odehraná cvičení a výsledky" press={() => setModal('history')} />}
          {profile && <View style={s.row}>
            <Button colors={colors} title="Přejmenovat" press={() => { setEdit('rename'); setName(profile.name); }} />
            <Button colors={colors} title="Smazat" press={() => setEdit('delete')} />
          </View>}
          <Text style={{ color: ink }}>{edit === 'rename' ? 'Nové jméno' : 'Jméno nového hráče'}</Text>
          <TextInput accessibilityLabel="Jméno hráče" value={name} maxLength={30} onChangeText={setName}
            onSubmitEditing={submitName} style={[s.input, { color: ink, borderColor: muted }]} />
          <Button colors={colors} selected title={edit === 'rename' ? 'Uložit jméno' : 'Vytvořit profil'} press={submitName} />
        </>}
      </>}
      {modal === 'lessons' && <>
        <Button colors={colors} title="Knihovna a import" press={() => { setModal(null); showFiles(); }} />
        {songName && <Button colors={colors} title={songName} selected={!task} press={() => choose(null)} />}
        <View style={[s.row, { flexWrap: 'wrap', justifyContent: 'flex-start', gap: 5 }]}>
          {sections.map((group, i) => <Button key={group.start} colors={colors} title={group.title}
            selected={i === section} press={() => setSection(i)} />)}
        </View>
        {lessons.map((item, i) => i >= sections[section].start && i < (sections[section + 1]?.start ?? lessons.length) &&
          <Button key={item.title} colors={colors} selected={i === index} title={`${i + 1}. ${item.title}`} press={() => choose(i)} />)}
      </>}
      {modal === 'history' && profile && <Progress profile={profile} colors={colors}
        detail={item => { setResult(item); setModal('result'); }} />}
      {modal === 'result' && result && <>
        <Text style={[s.heading, { color: accent }]}>{lessons[result.lesson].title} · Známka {result.grade}</Text>
        <Text style={{ color: muted }}>{new Date(result.date).toLocaleString('cs-CZ')}</Text>
        <Text style={{ color: muted }}>1 je nejlepší, 5 znamená zkusit znovu.</Text>
        <Text style={[s.body, { color: ink }]}>{result.feedback}</Text>
        <Text style={[s.body, { color: ink }]}>{result.advice}</Text>
        <Button colors={colors} selected title={`Doporučení: ${lessons[result.next].title}`} press={() => choose(result.next)} />
        {result.drill !== result.next && result.drill !== result.lesson &&
          <Button colors={colors} title={`Procvičit: ${lessons[result.drill].title}`} press={() => choose(result.drill)} />}
        {result.next !== result.lesson && <Button colors={colors} title="Zopakovat cvičení" press={() => choose(result.lesson)} />}
        <Button colors={colors} title="Historie hráče" press={() => setModal('history')} />
      </>}
    </Panel>}
  </View>;
}

const s = StyleSheet.create({
  page: { flex: 1, width: '100%', maxWidth: 780, alignSelf: 'center', paddingHorizontal: 12, paddingVertical: 8, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 2 },
  icon: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  heading: { fontSize: 19, fontWeight: '700' },
  profile: { minHeight: 48, flexShrink: 1, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 12 },
  body: { fontSize: 16, lineHeight: 22 },
  input: { borderWidth: 1, borderRadius: 10, minHeight: 48, padding: 10, fontSize: 16 },
});
