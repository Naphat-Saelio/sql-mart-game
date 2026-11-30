class SoundManager {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainLevel = 0.08,
    delaySec = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playSuccess(): void {
    // Pleasant cash-register chime
    this.playTone(587.33, 0.12, 'triangle', 0.1, 0);
    this.playTone(880, 0.18, 'triangle', 0.1, 0.09);
    this.playTone(1174.66, 0.25, 'sine', 0.09, 0.18);
  }

  playError(): void {
    this.playTone(220, 0.16, 'sawtooth', 0.05, 0);
    this.playTone(185, 0.2, 'sawtooth', 0.05, 0.12);
  }

  playWarning(): void {
    this.playTone(440, 0.12, 'square', 0.06, 0);
    this.playTone(349.23, 0.18, 'square', 0.06, 0.13);
  }

  playComplete(): void {
    this.playTone(523.25, 0.12, 'triangle', 0.09, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.09, 0.1);
    this.playTone(783.99, 0.14, 'triangle', 0.09, 0.2);
    this.playTone(1046.5, 0.3, 'triangle', 0.1, 0.32);
  }
}

export const soundManager = new SoundManager();
