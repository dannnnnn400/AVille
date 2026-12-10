class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureCtx(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.08, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  playCollect() {
    this.tone(587.33, 0.09, 'triangle', 0.09, 0);
    this.tone(880, 0.14, 'sine', 0.08, 0.055);
  }

  playBuild() {
    this.tone(180, 0.08, 'triangle', 0.1, 0);
    this.tone(320, 0.11, 'sine', 0.07, 0.04);
  }

  playError() {
    this.tone(190, 0.12, 'sawtooth', 0.05, 0);
    this.tone(145, 0.14, 'sawtooth', 0.05, 0.08);
  }

  playUpgrade() {
    this.tone(440, 0.1, 'triangle', 0.08, 0);
    this.tone(554.37, 0.1, 'triangle', 0.08, 0.07);
    this.tone(659.25, 0.18, 'sine', 0.09, 0.14);
  }

  playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, 0.22, 'triangle', 0.09, idx * 0.09);
    });
  }

  playDisaster() {
    this.tone(310, 0.18, 'sawtooth', 0.06, 0);
    this.tone(240, 0.22, 'sawtooth', 0.06, 0.18);
  }

  playRocket() {
    this.tone(110, 0.4, 'sawtooth', 0.07, 0);
    this.tone(220, 0.35, 'triangle', 0.07, 0.12);
    this.tone(660, 0.3, 'sine', 0.08, 0.28);
  }
}

export const soundFX = new SoundEngine();
