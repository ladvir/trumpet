import { AudioContext, AudioManager, AudioRecorder } from 'react-native-audio-api';
import { PermissionsAndroid, Platform } from 'react-native';
import { File } from 'expo-file-system';
import { Storage } from 'expo-sqlite/kv-store';
import { detect } from './pitch';

export const readBytes = (uri: string) => new File(uri).bytes();
export const readSetting = (key: string) => Storage.getItemSync(key);
export const saveSetting = (key: string, value: number | string) => Storage.setItemSync(key, String(value));

export function createContext(duplex = false) {
  AudioManager.setSystemOptions({ ios: duplex ? { category: 'playAndRecord', options: ['defaultToSpeaker'] } : { category: 'playback' } });
  return new AudioContext();
}

let permissionRequest: Promise<boolean> | undefined;

export async function requestMicrophone(_retry: boolean, signal: AbortSignal) {
  const denied = 'Povolte mikrofon v nastavení telefonu.';
  if (Platform.OS !== 'android') {
    if (await AudioManager.requestRecordingPermissions() !== 'Granted') throw Error(denied);
    return;
  }
  const permission = PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;
  if (await PermissionsAndroid.check(permission) || signal.aborted) return;
  // The system dialog can pause and resume the activity before returning its result.
  permissionRequest ??= PermissionsAndroid.request(permission).then(result => result === PermissionsAndroid.RESULTS.GRANTED);
  if (!await permissionRequest || !await PermissionsAndroid.check(permission)) throw Error(denied);
}

export async function listen(update: (hz: number | null) => void, fail: (message: string) => void, signal: AbortSignal) {
  AudioManager.setSystemOptions({ ios: { category: 'playAndRecord', mode: 'measurement', options: ['defaultToSpeaker'] } });
  const recorder = new AudioRecorder({ androidInputPreset: 'generic' });
  let watchdog: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const noInput = 'Z mikrofonu nepřichází zvuk. Zkontrolujte přístup k mikrofonu v telefonu a zavřete jiné aplikace, které ho používají.';
  function monitor() {
    clearTimeout(watchdog);
    watchdog = setTimeout(() => fail(noInput), 5000);
  }
  async function stop() {
    stopped = true;
    clearTimeout(watchdog);
    recorder.clearOnAudioReady();
    recorder.clearOnError();
    try {
      if (recorder.isRecording()) {
        const result = await recorder.stop();
        if (result.status === 'error') throw Error('Mikrofon se nepodařilo zastavit.');
      }
    } finally {
      await AudioManager.setAudioSessionActivity(false);
    }
  }
  try {
    recorder.onError(error => {
      console.error(error);
      fail('Mikrofon byl odpojen nebo přerušen. Zkuste ladění spustit znovu.');
    });
    const registration = recorder.onAudioReady(
      { sampleRate: 48000, bufferLength: 2048, channelCount: 1 },
      ({ buffer, numFrames }) => {
        if (stopped) return;
        try {
          const samples = buffer.getChannelData(0).subarray(0, numFrames);
          if (!(buffer.sampleRate > 0) || samples.length < 2 * Math.floor(buffer.sampleRate / 100)) return;
          // Android can supply digital zeros when the global microphone switch is off.
          if (samples.some(value => value !== 0)) monitor();
          update(detect(samples, buffer.sampleRate));
        } catch (error) {
          console.error(error);
          fail('Zvuk z mikrofonu se nepodařilo přečíst. Zkuste ladění spustit znovu.');
        }
      },
    );
    if (registration.status === 'error') throw Error(registration.message);
    await AudioManager.setAudioSessionActivity(true);
    if (signal.aborted) return stop;
    const result = await recorder.start();
    if (result.status === 'error') throw Error(result.message);
    monitor();
    return stop;
  } catch (error) {
    console.error(error);
    await stop();
    throw Error('Mikrofon nelze spustit. Zkontrolujte, zda jej nepoužívá jiná aplikace.');
  }
}
