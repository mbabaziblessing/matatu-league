// Tiny synthesised cues, so there are no audio files to download.
let context: AudioContext | undefined;
const KEY = "matatu.muted";

export const isMuted = () => localStorage.getItem(KEY) === "1";
export const setMuted = (muted: boolean) => localStorage.setItem(KEY, muted ? "1" : "0");

export function beep(frequency: number, seconds = 0.08) {
  if (isMuted()) return;
  context ??= new AudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.12, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + seconds);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + seconds);
}
