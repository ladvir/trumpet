import type { TimelineProps } from './Timeline';

export function Timeline({ time, seconds, accent, disabled, seek, percentLabel }: TimelineProps) {
  return <input type="range" aria-label={percentLabel ?? 'Pozice ve skladbě'}
    aria-valuetext={percentLabel ? `${time} %` : `${time.toFixed(1)} s`}
    min={0} max={seconds} step={percentLabel ? 1 : 0.01} value={time} disabled={disabled}
    style={{ accentColor: accent, width: '100%', margin: 0, height: 48, cursor: 'pointer' }}
    onChange={event => seek(event.currentTarget.valueAsNumber)} />;
}
