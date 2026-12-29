// Retro 8-bit / 16-bit Web Audio API synthesizer + ambient BGM (pueblo, mar, jefe)

class RetroAudio {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public masterVolume = 0.85;
  public bgmEnabled = true;
  public sfxEnabled = true;
  private bgmMode: 'pueblo' | 'mar' | 'jefe' | null = null;
  private bgmTimer: number | null = null;
  private step = 0;

  private ensure(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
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
    if (!this.enabled) {
      this.stopBgm();
    } else if (this.bgmMode) {
      const m = this.bgmMode;
      this.bgmMode = null;
      this.setBgm(m);
    }
    return this.enabled;
  }

  public applyAudioSettings(cfg: { masterVolume: number; bgmEnabled: boolean; sfxEnabled: boolean }) {
    this.masterVolume = Math.max(0, Math.min(1, cfg.masterVolume));
    this.bgmEnabled = cfg.bgmEnabled;
    this.sfxEnabled = cfg.sfxEnabled;
    this.enabled = cfg.bgmEnabled || cfg.sfxEnabled;
    if (!this.bgmEnabled || !this.enabled) {
      this.stopBgmTimer();
    } else if (this.bgmMode && this.bgmTimer === null) {
      const m = this.bgmMode;
      this.bgmMode = null;
      this.setBgm(m);
    }
  }

  private tone(
    freq: number,
    freqEnd: number,
    dur: number,
    type: OscillatorType,
    vol = 0.06,
    delay = 0,
    isBgm = false
  ) {
    if (isBgm && !this.bgmEnabled) return;
    if (!isBgm && !this.sfxEnabled) return;
    const finalVol = vol * this.masterVolume;
    if (finalVol <= 0.0005) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + dur);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(finalVol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  public setBgm(mode: 'pueblo' | 'mar' | 'jefe') {
    if (this.bgmMode === mode) return;
    this.bgmMode = mode;
    this.stopBgmTimer();
    if (!this.enabled) return;

    const puebloNotes = [262, 330, 392, 523, 392, 330, 294, 392, 440, 392, 330, 262, 294, 330, 262, 196];
    const marNotes = [196, 247, 294, 392, 330, 294, 247, 220, 262, 330, 392, 330, 294, 247, 220, 196];
    const jefeNotes = [147, 147, 175, 220, 208, 175, 147, 131, 165, 196, 233, 220, 196, 175, 165, 147];

    const intervalMs = mode === 'jefe' ? 190 : mode === 'mar' ? 300 : 280;
    this.bgmTimer = window.setInterval(() => {
      if (!this.enabled || !this.bgmEnabled) return;
      const list = mode === 'jefe' ? jefeNotes : mode === 'mar' ? marNotes : puebloNotes;
      const note = list[this.step % list.length];
      this.tone(
        note,
        note * 0.99,
        intervalMs / 1150,
        mode === 'jefe' ? 'sawtooth' : 'square',
        mode === 'jefe' ? 0.022 : 0.015,
        0,
        true
      );
      if (this.step % 4 === 0) {
        this.tone(note * 0.5, note * 0.5, (intervalMs * 3) / 1100, 'triangle', 0.025, 0, true);
      }
      this.step++;
    }, intervalMs);
  }

  private stopBgmTimer() {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public stopBgm() {
    this.stopBgmTimer();
  }

  public jump() {
    this.tone(240, 480, 0.11, 'square', 0.045);
  }
  public sword() {
    this.tone(580, 140, 0.11, 'sawtooth', 0.055);
    this.tone(920, 260, 0.07, 'triangle', 0.035);
  }
  public shot() {
    this.tone(320, 65, 0.14, 'square', 0.065);
  }
  public hit(crit = false) {
    if (crit) {
      this.tone(440, 120, 0.16, 'sawtooth', 0.075);
      this.tone(660, 990, 0.12, 'square', 0.045);
    } else {
      this.tone(220, 90, 0.09, 'triangle', 0.05);
    }
  }
  public boom() {
    this.tone(160, 45, 0.3, 'sawtooth', 0.08);
    this.tone(100, 40, 0.34, 'square', 0.05, 0.03);
  }
  public freeze() {
    this.tone(1100, 520, 0.2, 'sine', 0.055);
    this.tone(1480, 880, 0.22, 'triangle', 0.04, 0.04);
  }
  public coin() {
    this.tone(988, 1319, 0.09, 'square', 0.04);
    this.tone(1319, 1568, 0.12, 'square', 0.035, 0.06);
  }
  public levelUp() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f * 1.01, 0.18, 'square', 0.05, i * 0.08));
  }
  public haki() {
    this.tone(120, 380, 0.28, 'sawtooth', 0.07);
    this.tone(600, 180, 0.32, 'sine', 0.05, 0.06);
  }
  public heal() {
    this.tone(440, 660, 0.15, 'sine', 0.05);
    this.tone(660, 880, 0.18, 'sine', 0.04, 0.07);
  }
  public upgrade(ok: boolean) {
    if (ok) {
      [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.14, 'triangle', 0.065, i * 0.08));
    } else {
      this.tone(220, 110, 0.24, 'sawtooth', 0.06);
    }
  }
}

export const retroAudio = new RetroAudio();
