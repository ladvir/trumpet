import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import type { Entry } from './library';
import { Timeline } from './Timeline';

export type Colors = { ink: string; paper: string; muted: string; accent: string; tint: string };
type PanelProps = { colors: Colors; close: () => void; title: string; children: ReactNode };

export function Panel({ colors, close, title, children }: PanelProps) {
  return <Modal transparent visible onRequestClose={close}>
    <SafeAreaView style={{ flex: 1, justifyContent: 'center', backgroundColor: '#061A1DB0', paddingHorizontal: 12 }}>
      <View style={[s.panel, { backgroundColor: colors.paper }]}>
        <View style={s.row}>
          <Text accessibilityRole="header" style={[s.heading, { color: colors.ink }]}>{title}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Zavřít" style={s.target} onPress={close}>
            <Icon name="close" size={24} color={colors.ink} />
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 12 }}>
          {children}
        </ScrollView>
      </View>
    </SafeAreaView>
  </Modal>;
}

export function Button({ colors, title, press, selected, disabled }: {
  colors: Colors; title: string; press: () => void; selected?: boolean; disabled?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }}
    disabled={disabled} onPress={press} style={[s.target, { paddingHorizontal: 10, borderRadius: 12,
      opacity: disabled ? 0.5 : 1, backgroundColor: selected ? colors.accent : colors.tint }]}>
    <Text style={{ fontWeight: '600', fontSize: 16, color: selected ? colors.paper : colors.accent }}>{title}</Text>
  </Pressable>;
}

export type Settings = { clicks: boolean; speed: number; meter: string };

export function Metronome({ colors, settings, change, base, signature, beat, playing, song, disabled, volume, setVolume,
  preview, audition, stopPreview }: {
  colors: Colors; settings: Settings; change: (next: Settings) => void; base: number;
  signature: string; beat: number; playing: boolean; song: boolean; disabled: boolean;
  volume: number; setVolume: (level: number) => void;
  preview: number; audition: () => void; stopPreview: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const { clicks, speed, meter } = settings;
  const bpm = Math.round(base * speed);
  const min = song ? Math.max(1, Math.ceil(base / 4)) : 30;
  const max = song ? Math.round(base * 3) : 300;
  const beats = Number(signature.split('/')[0]);
  const current = preview || (clicks && playing ? beat : 0);
  return <>
    <View style={[s.row, { gap: 0 }]}>
      <View accessible accessibilityLabel={current ? `Doba ${current} z ${beats}` : `Takt ${signature}`}
        style={[s.row, { width: 54, height: 24, gap: 2, justifyContent: 'center' }]}>
        {beats <= 6 ? Array.from({ length: beats }, (_, i) =>
          <View key={i} style={{ width: 7, height: current === i + 1 ? 20 : i ? 7 : 12, borderRadius: 4,
            backgroundColor: current === i + 1 ? colors.accent : colors.muted, opacity: current === i + 1 ? 1 : 0.4 }} />) :
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: colors.accent }}>{current}/{beats}</Text>}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Nastavení metronomu, ${bpm} BPM, ${signature}`}
        disabled={disabled} onPress={() => setVisible(true)} style={[s.target, { width: 58 }]}>
        <Icon name="metronome" size={22} allowFontScaling={false} color={colors.accent} />
        <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}
          style={{ color: colors.accent, fontSize: 12, fontWeight: '600' }}>{bpm} BPM</Text>
      </Pressable>
      <Pressable accessibilityRole="switch" accessibilityLabel="Metronom" aria-checked={clicks} accessibilityState={{ checked: clicks, disabled }}
        disabled={disabled} style={s.target} onPress={() => change({ ...settings, clicks: !clicks })}>
        <View style={{ width: 42, height: 26, borderRadius: 13, padding: 3, justifyContent: 'center',
          alignItems: clicks ? 'flex-end' : 'flex-start', backgroundColor: clicks ? colors.accent : colors.muted }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: colors.paper }} />
        </View>
      </Pressable>
    </View>
    {visible && <Panel colors={colors} close={() => { stopPreview(); setVisible(false); }} title="Metronom">
      <Text style={{ color: colors.ink, fontSize: 26, fontWeight: '700', textAlign: 'center' }}>{bpm} BPM</Text>
      <View style={[s.row, { justifyContent: 'center' }]}>
        {[-10, -1, 1, 10].map(n => <Button key={n} colors={colors} title={n > 0 ? `+${n}` : String(n)}
          disabled={n < 0 ? bpm <= min : bpm >= max}
          press={() => { stopPreview(); change({ ...settings, speed: Math.max(min, Math.min(max, bpm + n)) / base }); }} />)}
      </View>
      <Text style={{ color: colors.muted, textAlign: 'center' }}>
        {song ? `Rychlost ${Math.round(speed * 100)} % · ` : ''}Takt {signature}{current ? ` · Doba ${current}` : ''}
      </Text>
      <View style={[s.row, { justifyContent: 'center', flexWrap: 'wrap' }]}>
        {['2/4', '3/4', '4/4', '6/8'].map(value => <Button key={value} colors={colors} title={value}
          selected={signature === value} press={() => { stopPreview(); change({ ...settings, meter: value }); }} />)}
      </View>
      <View>
        <Text style={{ color: colors.ink, fontSize: 16, fontWeight: '600' }}>Hlasitost metronomu: {volume} %</Text>
        <Timeline percentLabel="Hlasitost metronomu" time={volume} seconds={100} seek={setVolume} disabled={false} accent={colors.accent} muted={colors.muted} />
      </View>
      <Button colors={colors} selected title={preview ? 'Zastavit ukázku' : 'Vyzkoušet zvuk'}
        press={preview ? stopPreview : audition} />
      {song && <Button colors={colors} title="Podle skladby" disabled={!meter && speed === 1}
        press={() => { stopPreview(); change({ ...settings, speed: 1, meter: '' }); }} />}
    </Panel>}
  </>;
}

export function Library({ colors, entries, close, choose, rename, remove, open, busy, error }: {
  colors: Colors; entries: Entry[]; close: () => void; choose: (entry: Entry) => void;
  rename: (entry: Entry) => Promise<boolean>; remove: (entry: Entry) => Promise<boolean>;
  open: () => void; busy: boolean; error: string;
}) {
  const [edit, setEdit] = useState<Entry>();
  const [deleting, setDeleting] = useState(false);
  return <Panel colors={colors} title="Knihovna" close={() => { if (!busy) close(); }}>
    {!!error && <Text accessibilityRole="alert" style={{ color: colors.ink }}>{error}</Text>}
    {edit ? <>
      {deleting ? <Text style={{ color: colors.ink }}>Odebrat „{edit.name}“ z knihovny? Původní soubor zůstane zachovaný.</Text> :
        <TextInput accessibilityLabel="Název skladby" value={edit.name} maxLength={180} autoFocus selectTextOnFocus
          onChangeText={name => setEdit({ ...edit, name })} style={[s.input, { color: colors.ink, borderColor: colors.accent }]} />}
      <Button colors={colors} disabled={busy || !edit.name.trim()} selected title={deleting ? 'Odebrat' : 'Uložit'}
        press={async () => {
          if (await (deleting ? remove(edit) : rename({ ...edit, name: edit.name.trim() }))) setEdit(undefined);
        }} />
      <Button colors={colors} title="Zrušit" disabled={busy} press={() => setEdit(undefined)} />
    </> : <>
      <Button colors={colors} title="Otevřít soubor" disabled={busy} press={open} />
      {!entries.length && <Text style={{ color: colors.muted }}>Otevřené skladby se sem uloží automaticky.</Text>}
      {entries.map(entry => <View key={entry.id} style={[s.row, { borderBottomWidth: 1, borderColor: colors.tint }]}>
        <Pressable style={{ flex: 1, minHeight: 48, justifyContent: 'center' }} accessibilityRole="button"
          disabled={busy} onPress={() => choose(entry)}>
          <Text style={{ color: colors.ink, fontSize: 16 }}>{entry.name}</Text>
        </Pressable>
        {[false, true].map(del => <Pressable key={String(del)} disabled={busy} style={s.target} accessibilityRole="button"
          accessibilityLabel={`${del ? 'Odebrat' : 'Přejmenovat'}: ${entry.name}`} onPress={() => { setDeleting(del); setEdit(entry); }}>
          <Icon name={del ? 'trash-can-outline' : 'pencil-outline'} size={22} color={colors.accent} />
        </Pressable>)}
      </View>)}
    </>}
  </Panel>;
}

const s = StyleSheet.create({
  target: { minWidth: 48, minHeight: 48, justifyContent: 'center', alignItems: 'center' },
  panel: { width: '100%', alignSelf: 'center', maxWidth: 460, maxHeight: '96%', padding: 14, borderRadius: 20, gap: 12 },
  heading: { flex: 1, fontWeight: '700', fontSize: 23 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  input: { fontSize: 18, borderWidth: 1, padding: 12, borderRadius: 12, minHeight: 48 },
});
