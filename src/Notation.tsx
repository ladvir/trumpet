import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Text } from 'react-native-svg';
import { gauge, type describe } from './pitch';

type Reading = ReturnType<typeof describe> | null;
type Props = { reading: Reading; ink: string; accent: string; muted: string };

export function Scale({ reading, accent, muted }: Props) {
  const { limit, threshold } = gauge;
  function point(hz: number, r: number) {
    const angle = hz / limit * 1.08;
    return { x: 170 + r * Math.sin(angle), y: 188 - r * Math.cos(angle) };
  }
  const marker = point(reading?.delta ?? 0, 160);
  const left = point(-threshold, 154);
  const right = point(threshold, 154);
  return <Svg width="100%" height="100%" viewBox="0 0 340 203" accessible={false}>
    <Path d={`M170 188 L${left.x} ${left.y} A154 154 0 0 1 ${right.x} ${right.y} Z`}
      fill={accent} fillOpacity={0.2} stroke={accent} strokeWidth={1.3} />
    {Array.from({ length: 2 * limit + 1 }, (_, i) => {
      const hz = i - limit;
      const a = point(hz, 154);
      const b = point(hz, hz % 5 ? 146 : 137);
      return <Line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
        stroke={Math.abs(hz) <= threshold ? accent : muted} strokeLinecap="round"
        strokeWidth={hz % 5 ? 1.2 : 2} />;
    })}
    {[-limit, -25, -threshold, 0, threshold, 25, limit].map(value => {
      const p = point(value, 175);
      return <Text key={value} x={p.x} y={p.y + 5} textAnchor="middle" fill={Math.abs(value) <= threshold ? accent : muted}
        fontSize={15} fontFamily="sans-serif" fontWeight="600">{value > 0 ? '+' : ''}{value}</Text>;
    })}
    <Text x={52} y={178} textAnchor="middle" fill={muted} fontSize={15} fontFamily="sans-serif">Hz</Text>
    {reading && <Line x1={170} y1={188} x2={marker.x} y2={marker.y} stroke={accent} strokeWidth={3.5} strokeLinecap="round" />}
    <Circle cx={170} cy={188} r={8} fill={accent} />
  </Svg>;
}

export function Staff({ reading, accent, ink, height }: Props & { height: number }) {
  const unit = height / 176;
  const step = reading?.step ?? 6;
  const y = (124 - step * 6) * unit;
  const up = step < 6;
  const ledgers = [];
  for (let i = 0; i >= step; i -= 2) ledgers.push(i);
  for (let i = 12; i <= step; i += 2) ledgers.push(i);
  return <View accessible={false} style={{ width: '100%', maxWidth: 330, height }}>
    <Svg width="100%" height={height}>
      {[64, 76, 88, 100, 112].map(h =>
        <Line key={h} x1="0" x2="100%" y1={h * unit} y2={h * unit} stroke={ink} opacity={0.66} />)}
      {reading && <>
        {ledgers.map(i => <Line key={i} x1="45%" x2="55%" y1={(124 - i * 6) * unit} y2={(124 - i * 6) * unit} stroke={ink} />)}
        <Ellipse cx="50%" cy={y} rx={9 * unit} ry={6.5 * unit} fill={accent} />
        <Line x1="50%" x2="50%" translateX={(up ? 8 : -8) * unit} y1={y} y2={y + (up ? -40 : 40) * unit} strokeWidth={1.5} stroke={accent} />
      </>}
    </Svg>
    <Icon name="music-clef-treble" size={92 * unit} color={ink} allowFontScaling={false}
      style={{ position: 'absolute', left: -12 * unit, top: 42 * unit, lineHeight: 92 * unit, includeFontPadding: false }} />
    {reading?.accidental && <Icon name={reading.accidental === '♭' ? 'music-accidental-flat' : 'music-accidental-sharp'}
      color={accent} size={28 * unit} allowFontScaling={false} style={{ position: 'absolute', left: '50%', marginLeft: -35 * unit, top: y - 15 * unit, lineHeight: 28 * unit, includeFontPadding: false }} />}
  </View>;
}
