let context: AudioContext | undefined;

export function playSynthTone(frequency: number, durationMs = 120): void {
  if (typeof window === 'undefined' || !window.AudioContext) return;
  context ??= new window.AudioContext();

  if (context.state === 'suspended') {
    void context.resume().catch((error: unknown) => {
      console.warn('[audio] Could not resume the synth context.', error);
    });
  }

  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.12, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + durationMs / 1000);
  oscillator.addEventListener('ended', () => {
    oscillator.disconnect();
    gain.disconnect();
  }, { once: true });
}
