// Procedural Web Audio API SFX engine — zero external files, zero 404s.

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensure(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensure();
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.08,
    delay = 0,
  ) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public slash() {
    this.playTone(520, 140, 0.12, 'sawtooth', 0.06);
    this.playTone(880, 260, 0.08, 'triangle', 0.04);
  }

  public shot() {
    this.playTone(280, 55, 0.16, 'square', 0.07);
    this.playTone(900, 180, 0.06, 'sawtooth', 0.04);
  }

  public hit(crit = false) {
    if (crit) {
      this.playTone(420, 110, 0.18, 'sawtooth', 0.09);
      this.playTone(720, 960, 0.14, 'triangle', 0.06);
    } else {
      this.playTone(240, 90, 0.1, 'triangle', 0.06);
    }
  }

  public skill(element = false) {
    if (element) {
      this.playTone(220, 680, 0.28, 'sawtooth', 0.07);
      this.playTone(440, 190, 0.34, 'sine', 0.06, 0.05);
    } else {
      this.playTone(340, 120, 0.22, 'sawtooth', 0.07);
      this.playTone(560, 280, 0.18, 'triangle', 0.05, 0.04);
    }
  }

  public coin() {
    this.playTone(880, 1320, 0.09, 'sine', 0.05);
    this.playTone(1320, 1760, 0.12, 'sine', 0.04, 0.05);
  }

  public heal() {
    this.playTone(440, 660, 0.18, 'sine', 0.06);
    this.playTone(660, 880, 0.22, 'sine', 0.05, 0.08);
  }

  public upgradeOk() {
    this.playTone(523, 523, 0.12, 'triangle', 0.08);
    this.playTone(659, 659, 0.14, 'triangle', 0.08, 0.1);
    this.playTone(784, 1046, 0.28, 'triangle', 0.09, 0.22);
  }

  public upgradeFail() {
    this.playTone(220, 150, 0.18, 'sawtooth', 0.07);
    this.playTone(165, 95, 0.26, 'sawtooth', 0.06, 0.14);
  }

  public levelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone(f, f * 1.01, 0.22, 'triangle', 0.075, i * 0.09);
    });
  }

  public splash() {
    this.playTone(320, 110, 0.24, 'sine', 0.06);
    this.playTone(180, 70, 0.28, 'triangle', 0.04, 0.05);
  }
}

export const soundEngine = new SoundEngine();
