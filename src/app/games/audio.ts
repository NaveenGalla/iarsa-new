import type { Medal } from "./types";

class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private noiseBuf: AudioBuffer | null = null;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    return this.muted ? null : this.context();
  }

  /** The shared audio context, even while muted, for music that must keep time. */
  public context(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = "sine",
    gainLevel = 0.14,
    delay = 0,
    endFreq?: number,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(30, endFreq),
        now + duration,
      );
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, filterFreq: number, gainLevel = 0.08) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.noiseBuf || this.noiseBuf.sampleRate !== ctx.sampleRate) {
      const length = Math.floor(ctx.sampleRate * 0.4);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buffer;
    }
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.4, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  public playEdgeGraze() {
    this.tone(660, 0.12, "triangle", 0.1, 0, 1180);
    this.noise(0.085, 2900, 0.045);
  }

  public playCarve(dir: -1 | 1) {
    this.noise(0.075, dir < 0 ? 1350 : 1650, 0.055);
  }

  public playStar(combo = 1) {
    const pitch = Math.min(1.6, 1 + Math.max(0, combo - 1) * 0.045);
    this.tone(740 * pitch, 0.11, "sine", 0.12);
    this.tone(1110 * pitch, 0.16, "triangle", 0.1, 0.045);
  }

  public playPowerup() {
    this.tone(523.25, 0.1, "triangle", 0.12, 0);
    this.tone(659.25, 0.1, "triangle", 0.12, 0.06);
    this.tone(1046.5, 0.22, "sine", 0.14, 0.12);
  }

  public playJump() {
    this.tone(240, 0.19, "sine", 0.13, 0, 560);
    this.noise(0.09, 950, 0.05);
  }

  public playConeHit() {
    this.tone(130, 0.16, "sawtooth", 0.13, 0, 55);
    this.noise(0.14, 620, 0.09);
  }

  public playStride(perfect: boolean) {
    if (perfect) {
      this.tone(420, 0.09, "triangle", 0.11, 0, 560);
      this.noise(0.05, 1900, 0.045);
    } else {
      this.tone(240, 0.07, "sine", 0.07, 0, 200);
      this.noise(0.05, 1100, 0.03);
    }
  }

  public playDraftSurge() {
    this.tone(392, 0.12, "triangle", 0.13, 0, 784);
    this.tone(587.33, 0.18, "sine", 0.11, 0.06, 880);
  }

  public playLapBell(finalLap: boolean) {
    this.tone(1174.66, 0.32, "sine", 0.14);
    this.tone(1760, 0.28, "triangle", 0.06);
    if (finalLap) {
      this.tone(1174.66, 0.34, "sine", 0.14, 0.16);
      this.tone(1760, 0.3, "triangle", 0.06, 0.16);
    }
  }

  public playFail() {
    this.tone(240, 0.14, "sawtooth", 0.11, 0, 150);
    this.tone(175, 0.24, "sawtooth", 0.11, 0.1, 95);
  }

  public playCountdown(go: boolean) {
    if (go) {
      this.tone(880, 0.26, "triangle", 0.16);
      this.tone(1318.5, 0.28, "sine", 0.11, 0.04);
    } else {
      this.tone(440, 0.12, "sine", 0.12);
    }
  }

  public playVictory(medal: Medal) {
    if (medal === "none") {
      this.tone(392, 0.15, "triangle", 0.11, 0);
      this.tone(493.88, 0.22, "triangle", 0.11, 0.12);
      return;
    }
    const notes =
      medal === "crown" || medal === "gold"
        ? [523.25, 659.25, 783.99, 1046.5]
        : [440, 554.37, 659.25];
    notes.forEach((n, idx) => {
      this.tone(n, 0.22, "triangle", 0.13, idx * 0.09);
    });
  }

  public playBadgeUnlock() {
    this.tone(659.25, 0.12, "sine", 0.12, 0);
    this.tone(987.77, 0.14, "sine", 0.12, 0.08);
    this.tone(1318.51, 0.28, "triangle", 0.13, 0.16);
  }
}

export const arcadeAudio = new ArcadeAudio();
