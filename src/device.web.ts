import { detect } from './pitch';

export async function readBytes(uri: string) {
  return new Uint8Array(await (await fetch(uri)).arrayBuffer());
}

export const createContext = () => new AudioContext();
export const readSetting = (key: string) => localStorage.getItem(key);
export const saveSetting = (key: string, value: number | string) => localStorage.setItem(key, String(value));

let requested = false;
export async function requestMicrophone(retry: boolean, _signal: AbortSignal) {
  if (!window.isSecureContext) throw Error('Mikrofon vyžaduje HTTPS nebo localhost.');
  if (!navigator.mediaDevices?.getUserMedia) throw Error('Tento prohlížeč neposkytuje přístup k mikrofonu.');
  if (requested && !retry) {
    const status = await navigator.permissions?.query({ name: 'microphone' as PermissionName }).catch(console.warn);
    if (status?.state !== 'granted') throw Error('Pro pokračování povolte mikrofon v prohlížeči.');
  }
}

function microphoneError(error: unknown) {
  switch (error instanceof Error ? error.name : '') {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Přístup k mikrofonu je blokovaný. Povolte ho v nastavení webu u adresního řádku a v systému.';
    case 'NotFoundError':
      return 'Prohlížeč nenašel mikrofon. Připojte ho a zkuste to znovu.';
    case 'NotReadableError':
    case 'AbortError':
      return 'Mikrofon nelze otevřít. Zavřete ostatní aplikace, které ho používají, a zkuste to znovu.';
    default:
      return 'Zvukový vstup se nepodařilo spustit. Zkontrolujte mikrofon a zkuste to znovu.';
  }
}

export async function listen(update: (hz: number | null) => void, fail: (message: string) => void, signal: AbortSignal) {
  let stopped = false;
  let stream: MediaStream | undefined;
  let context: AudioContext | undefined;
  let timer: ReturnType<typeof setInterval> | undefined;
  const timeout = setTimeout(() => {
    if (!stopped) fail(stream ? 'Zvuk se nespustil. Zkontrolujte nastavení zvuku v prohlížeči.' :
      'Prohlížeč neodpověděl na žádost o mikrofon. Při dalším pokusu zvolte Povolit.');
  }, 12000);

  // getUserMedia has no abort signal. Return the stop handle without waiting for the dialog.
  async function connect() {
    requested = true;
    const input = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (stopped || signal.aborted) {
      input.getTracks().forEach(track => track.stop());
      return;
    }
    stream = input;
    requested = false;
    const track = input.getAudioTracks()[0];
    if (!track || track.readyState === 'ended') return fail('Mikrofon není dostupný.');
    track.onended = () => fail('Mikrofon byl odpojen.');
    const audio = createContext();
    context = audio;
    if (audio.state === 'suspended' && navigator.userActivation && !navigator.userActivation.hasBeenActive) {
      return fail('Prohlížeč vyžaduje klepnutí pro spuštění zvuku.');
    }
    await audio.resume();
    if (stopped) return;
    const analyser = audio.createAnalyser();
    analyser.fftSize = 4096;
    const samples = new Float32Array(analyser.fftSize);
    audio.createMediaStreamSource(input).connect(analyser);
    clearTimeout(timeout);
    timer = setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      update(detect(samples, audio.sampleRate));
    }, 90);
  }
  void connect().catch(error => {
    if (!stopped) {
      console.error(error);
      fail(microphoneError(error));
    }
  });
  return async () => {
    stopped = true;
    clearTimeout(timeout);
    clearInterval(timer);
    stream?.getTracks().forEach(track => { track.onended = null; track.stop(); });
    if (context && context.state !== 'closed') await context.close();
  };
}
