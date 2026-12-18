import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { FlatList, Pressable, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path } from 'react-native-svg';
import { describe, fingering, frequency } from './pitch';
import type { SymbolEvent } from './score';
import { currentSystem, readingPosition, sounding, systems, type System } from './systems';

type Palette = { ink: string; muted: string; accent: string; tint: string; paper: string };
type CellProps = Palette & {
  note: SymbolEvent; on: boolean; cursor: boolean; onSelect?: (note: SymbolEvent) => void;
};

const Cell = memo(function Cell({ note, on, cursor, onSelect, ink, muted, accent, tint, paper }: CellProps) {
  const pitch = note.midi === null ? null : describe(frequency(note.midi));
  const valves = note.midi === null ? '' : fingering(note.midi);
  const label = pitch ? `${pitch.name}${pitch.octave}` : 'Pauza';
  const color = on ? accent : ink;
  const bg = on ? tint : paper;
  const { beats, dots } = note;
  const rest = beats >= 4 ? 'music-rest-whole' : beats >= 2 ? 'music-rest-half' :
    beats >= 1 ? 'music-rest-quarter' : beats >= 0.5 ? 'music-rest-eighth' : 'music-rest-sixteenth';
  let step = pitch?.step ?? 6;
  while (step < -5) step += 7;
  while (step > 17) step -= 7;
  const shift = ((pitch?.step ?? 6) - step) / 7;
  const y = 80 - step * 4;
  const direction = step < 6 ? -1 : 1;
  const x = 27 - direction * 6;
  const end = y + direction * 27;
  const ledgers = [];
  for (let i = 0; i >= step; i -= 2) ledgers.push(i);
  for (let i = 12; i <= step; i += 2) ledgers.push(i);
  const spoken = valves === '0' ? 'bez ventilů' : valves === 'mimo' ? 'mimo rozsah' : valves.split('').join(', ');
  return <Pressable accessible accessibilityRole={pitch && onSelect ? 'button' : 'text'} disabled={!pitch || !onSelect}
    onPress={() => onSelect?.(note)} accessibilityHint={pitch && onSelect ? 'Přehrát samostatně' : undefined}
    accessibilityLabel={`${on ? 'Právě zní: ' : cursor ? 'Pozice: ' : ''}${label}${pitch ? `, ${spoken}` : ''}`}
    style={({ pressed }) => ({ flex: 1, alignItems: 'center', borderRadius: 10, backgroundColor: on || pressed ? tint : undefined })}>
    <Svg height={108} width="100%" viewBox="0 0 54 108">
      {pitch && <>
        {ledgers.map(i => <Line key={i} x1={16} x2={38} y1={80 - i * 4} y2={80 - i * 4} stroke={color} />)}
        {beats < 4 && <Line x1={x} x2={x} y1={y} y2={end} stroke={color} strokeWidth={1.6} />}
        {Array.from({ length: Math.min(5, Math.max(0, Math.round(-Math.log2(beats)))) }, (_, i) =>
          <Path key={i} d={`M${x} ${end - i * direction * 5} q12 ${-direction * 6} 7 ${-direction * 14}`}
            fill="none" stroke={color} strokeWidth={2.3} />)}
        <Ellipse cx={27} cy={y} rx={6} ry={4} fill={beats >= 2 ? bg : color} stroke={color}
          strokeWidth={beats >= 2 ? 2.4 : 1} transform={`rotate(-18 27 ${y})`} />
      </>}
      {Array.from({ length: dots }, (_, i) =>
        <Circle key={i} cx={37 + i * 4} cy={y - (step % 2 ? 0 : 4)} r={1.6} fill={color} />)}
    </Svg>
    {!pitch && <Icon name={rest} size={34} allowFontScaling={false} color={color}
      style={{ position: 'absolute', top: 39, lineHeight: 34 }} />}
    {pitch?.accidental && <Icon name={pitch.accidental === '♭' ? 'music-accidental-flat' : 'music-accidental-sharp'}
      size={20} allowFontScaling={false} color={color} style={{ position: 'absolute', top: y - 11, lineHeight: 20, left: '50%', marginLeft: -24 }} />}
    {!!shift && <Text allowFontScaling={false} style={{ position: 'absolute', top: shift > 0 ? 84 : 0, color, fontSize: 11 }}>
      {shift > 0 ? '+' : ''}{shift} okt.
    </Text>}
    <Text style={{ color, fontSize: 16, fontWeight: '700', lineHeight: 22 }}>{label}</Text>
    {!!valves && <Text style={{ color: on ? accent : muted, fontSize: 15, fontWeight: '600', lineHeight: 21 }}>{valves}</Text>}
    {(on || cursor) && <View style={{ height: 3, width: 24, borderRadius: 2, backgroundColor: accent, marginTop: 2 }} />}
  </Pressable>;
});

type Props = Palette & {
  symbols: SymbolEvent[]; time: number; active: boolean; solo: SymbolEvent | null; onSelect?: CellProps['onSelect'];
};

export function Sheet({ symbols, time, active, solo, onSelect, ...colors }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const list = useRef<FlatList<System>>(null);
  const select = useRef(onSelect);
  useLayoutEffect(() => { select.current = onSelect; }, [onSelect]);
  const playNote = useCallback((note: SymbolEvent) => select.current?.(note), []);
  const columns = Math.max(1, Math.floor((Math.min(780, width) - 92) / (56 * Math.max(fontScale, 1))));
  const lines = useMemo(() => systems(symbols, columns), [symbols, columns]);
  const rowHeight = 120 + Math.ceil(43 * fontScale);
  const headerHeight = 12 + Math.ceil(20 * fontScale);
  const layout = useMemo(() => {
    let offset = 0;
    return lines.map((line, index) => {
      const length = headerHeight + rowHeight * line.rows.length;
      const item = { length, offset, index };
      offset += length;
      return item;
    });
  }, [lines, rowHeight, headerHeight]);
  const index = currentSystem(lines, time);
  const previous = useRef({ index: -1, layout });
  useEffect(() => {
    if (active || previous.current.index !== index || previous.current.layout !== layout) {
      list.current?.scrollToOffset({ offset: layout[index].offset, animated: false });
    }
    previous.current = { index, layout };
  }, [index, layout, active]);
  return <FlatList ref={list} style={{ flex: 1 }} data={lines} extraData={{ time, active, solo, colors }}
    getItemLayout={(_, i) => layout[i]} keyExtractor={(_, i) => String(i)} initialNumToRender={4} windowSize={5}
    renderItem={({ item, index: i }) => <View style={{ height: layout[i].length }}>
      <View style={{ height: headerHeight, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text style={{ color: colors.muted, fontSize: 14, fontWeight: '600' }}>
          Takt {item.barLabel}{item.first ? '' : ' (pokračování)'}
        </Text>
        {item.first && <View style={{ flex: 1, height: 1, backgroundColor: colors.muted, opacity: 0.45 }} />}
        <Text style={{ color: colors.muted, fontSize: 14 }}>{item.signature}</Text>
      </View>
      {item.rows.map((row, j) => <View key={j} style={{ flexDirection: 'row', height: rowHeight }}>
        <View style={{ width: 48, alignItems: 'center' }}>
          <Icon name="music-clef-treble" size={62} allowFontScaling={false} color={colors.ink} style={{ marginTop: 25, lineHeight: 62 }} />
          {item.rows.length > 1 && <Text style={{ color: colors.muted, marginTop: 20, fontSize: 12 }}>{row.label}</Text>}
        </View>
        {row.cells.map((note, k) => note
          ? <Cell key={k} note={note} onSelect={onSelect ? playNote : undefined} on={solo ? note === solo : active && sounding(note, time)}
            cursor={!active && !solo && time > 0 && sounding(note, time)} {...colors} />
          : <View key={k} style={{ flex: 1 }} />)}
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 40, height: 33,
          borderLeftWidth: item.first ? 2 : 0, borderRightWidth: item.last ? 2 : 0, borderColor: colors.ink }}>
          {i === lines.length - 1 && <View style={{ position: 'absolute', right: 3, width: 1, height: 33, backgroundColor: colors.ink }} />}
          {[0, 8, 16, 24, 32].map(top => <View key={top} style={{
            position: 'absolute', top, width: '100%', height: 1, backgroundColor: colors.ink, opacity: 0.42,
          }} />)}
        </View>
        {!solo && i === index && (active || time > 0) &&
          <View pointerEvents="none" style={{ position: 'absolute', left: 48, right: 0, top: 31, height: 51 }}>
            <View testID="reading-line" style={{ left: `${100 * readingPosition(item, time)}%`, marginLeft: -1,
              width: 2, height: 51, backgroundColor: '#e83238' }} />
          </View>}
      </View>)}
    </View>} />;
}
