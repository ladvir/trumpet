import Slider from '@react-native-community/slider';

export type TimelineProps = {
  time: number; seconds: number; accent: string; muted: string; disabled: boolean;
  seek: (position: number) => void;
  percentLabel?: string;
};

export function Timeline({ time, seconds, accent, muted, disabled, seek, percentLabel }: TimelineProps) {
  return <Slider style={{ height: 48, width: '100%' }} accessibilityLabel={percentLabel ?? 'Pozice ve skladbě'}
    step={percentLabel ? 1 : 0} accessibilityRole="adjustable"
    accessibilityValue={{ min: 0, max: seconds, now: time, text: percentLabel ? `${time} %` : `${time.toFixed(1)} s` }}
    value={time} maximumValue={seconds} tapToSeek disabled={disabled}
    onValueChange={seek} minimumTrackTintColor={accent} maximumTrackTintColor={muted} thumbTintColor={accent} />;
}
