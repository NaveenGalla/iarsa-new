import { arcadeAudio } from "../audio";
import type { Chart, Note } from "./songs";

const AHEAD = 0.2;
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/**
 * The band. It follows the game clock, so what you see and hear cannot drift apart.
 * The lead tune is left out: the player performs it with `lead`.
 */
export class Music {
  private ctx = arcadeAudio.context();
  private out: GainNode | null = null;
  private tone: BiquadFilterNode | null = null;
  private echo: DelayNode | null = null;
  private hiss: AudioBuffer | null = null;
  private held = new Map<number, GainNode>();
  private offset: number | null = null;
  private nextStep: number;
  private chart: Chart;
  private echoTime: number;
  private venue: number;

  constructor(chart: Chart, venue: number) {
    this.chart = chart;
    this.venue = venue;
    this.nextStep = -16;
    this.echoTime = chart.beat * 0.75;
    const { ctx } = this;
    if (!ctx) return;

    this.out = ctx.createGain();
    this.out.gain.value = arcadeAudio.isMuted() ? 0 : 0.8;
    this.tone = ctx.createBiquadFilter();
    this.tone.type = "lowpass";
    this.tone.frequency.value = 18000;
    const squash = ctx.createDynamicsCompressor();
    this.tone.connect(squash).connect(this.out).connect(ctx.destination);

    this.echo = ctx.createDelay(1);
    this.echo.delayTime.value = this.echoTime;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.28;
    const wet = ctx.createGain();
    wet.gain.value = 0.3;
    this.echo.connect(feedback).connect(this.echo);
    this.echo.connect(wet).connect(this.tone);

    this.hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = this.hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  /** Queue everything due soon. Call every frame with the game clock. */
  update(time: number, { fever, crowd }: { fever: boolean; crowd: number }) {
    const { ctx, chart } = this;
    if (!ctx || !this.out || !this.tone) return;
    this.out.gain.setTargetAtTime(arcadeAudio.isMuted() ? 0 : 0.8, ctx.currentTime, 0.03);
    // A bored crowd hears the band through a wall.
    this.tone.frequency.setTargetAtTime(crowd < 30 ? 1100 : 18000, ctx.currentTime, 0.15);

    const now = ctx.currentTime - time;
    if (this.offset === null || Math.abs(now - this.offset) > 0.04) this.offset = now;
    else this.offset += (now - this.offset) * 0.05;

    const sixteenth = chart.beat / 4;
    const lag = Math.min(0.1, ctx.outputLatency || 0);
    while (this.nextStep * sixteenth < time + AHEAD) {
      const at = this.offset + this.nextStep * sixteenth - lag;
      const last = chart.bars.length * 16;
      if (ctx.state === "running" && at > ctx.currentTime - 0.03 && this.nextStep <= last) {
        this.playStep(this.nextStep, Math.max(at, ctx.currentTime), fever);
      }
      this.nextStep++;
    }
  }

  private playStep(index: number, at: number, fever: boolean) {
    const { chart } = this;
    if (index < 0) {
      if (index % 4 === 0) this.note(at, index === -4 ? 96 : 84, 0.06, "square", 0.05);
      return;
    }
    const bar = chart.bars[Math.floor(index / 16)];
    if (!bar) {
      // One last hit to close the song.
      const end = chart.bars[0];
      this.kick(at);
      this.noise(at, 1.4, 5000, 0.12);
      end.chord.forEach((n) => this.note(at, n, 1.6, "sawtooth", 0.05, 2400));
      this.note(at, end.root - 12, 1.6, "triangle", 0.25);
      return;
    }
    const s = index % 16;
    const { energy } = bar;

    if (energy >= 3 || fever ? s % 4 === 0 : energy >= 1 ? s === 0 || s === 8 || (energy === 2 && s === 10) : s === 0) {
      this.kick(at);
    }
    if (energy >= 1 && (s === 4 || s === 12)) {
      this.noise(at, 0.16, 1900, energy >= 2 ? 0.17 : 0.09);
      if (energy >= 2) this.note(at, 55, 0.09, "triangle", 0.12);
    }
    // Fill into the next section.
    const following = chart.bars[Math.floor(index / 16) + 1];
    if (following && following.energy !== energy && s >= 12) this.noise(at, 0.07, 1500 + s * 120, 0.12);
    if (energy >= 1 ? s % 2 === 0 : s % 4 === 2) this.noise(at, 0.035, 8500, s % 4 === 2 ? 0.075 : 0.04);
    if ((energy >= 3 || fever) && s % 4 === 2) this.noise(at, 0.11, 7000, 0.05);
    if (fever && (s === 4 || s === 12)) this.noise(at + 0.012, 0.13, 1100, 0.16);

    // The city plays off the beat like a dance floor. The arena adds stomps and big chords.
    if (this.venue === 2 && energy >= 2) {
      if (s % 4 === 2) this.note(at, bar.root, chart.beat * 0.3, "square", 0.05, 900);
      if (s === 7 || s === 15) this.noise(at, 0.05, 3200, 0.07);
    }
    if (this.venue === 3 && energy >= 1) {
      if (s === 0 || s === 3 || s === 8 || s === 11) this.note(at, 38, 0.16, "sine", 0.22);
      if (s === 0 && energy >= 2) bar.chord.forEach((n) => this.note(at, n, chart.beat * 1.6, "sawtooth", 0.026, 1800));
    }

    const bass = energy === 0 ? s === 0 : energy === 1 ? s % 8 === 0 : s % 4 === 0 || s === 6 || s === 14;
    if (bass) {
      const jump = energy >= 2 && s % 8 === 6 ? 12 : 0;
      const length = energy === 0 ? chart.beat * 3.6 : chart.beat * 0.55;
      this.note(at, bar.root - 12 + jump, length, "sawtooth", 0.17, 420);
      this.note(at, bar.root - 12 + jump, length, "sine", 0.17);
    }
    if (s === 0 && energy <= 1) {
      bar.chord.forEach((n) => this.pad(at, n, chart.beat * 4));
    }
    if (energy >= 2 && (s === 2 || s === 6 || s === 10 || s === 13)) {
      bar.chord.forEach((n) => this.note(at, n, 0.13, "sawtooth", 0.034, 2600));
    }
    if (energy >= 3 || fever) {
      const run = [0, 1, 2, 1];
      if (s % 2 === 0 || fever) {
        this.note(at, bar.chord[run[s % 4]] + (s % 8 < 4 ? 12 : 24), 0.1, "triangle", fever ? 0.05 : 0.03);
      }
    }
  }

  /** The player's own note. A hold rings until `endHold`. */
  lead(note: Note, clean: boolean) {
    const { ctx } = this;
    if (!ctx || ctx.state !== "running") return;
    const ring = note.hold || 0.26;
    const gain = this.note(ctx.currentTime, note.midi, ring, this.venue === 2 ? "sawtooth" : "square", clean ? 0.085 : 0.06, clean ? 3800 : 1700, true);
    if (this.venue === 3) this.note(ctx.currentTime, note.midi - 12, ring, "sawtooth", 0.045, 2200, true);
    this.note(ctx.currentTime, note.midi + 12, Math.min(ring, 0.2), "triangle", clean ? 0.09 : 0.03, undefined, true);
    this.noise(ctx.currentTime, 0.03, 3800, 0.09);
    if (note.hold && gain) this.held.set(note.id, gain);
  }

  endHold(id: number) {
    const gain = this.held.get(id);
    this.held.delete(id);
    if (!gain || !this.ctx) return;
    gain.gain.cancelScheduledValues(this.ctx.currentTime);
    gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
  }

  /** The coach's version of the tune: round and bell-like, so it stands apart. */
  coach(midi: number) {
    const { ctx } = this;
    if (!ctx || ctx.state !== "running") return;
    this.note(ctx.currentTime, midi + 12, 0.4, "sine", 0.16, undefined, true);
    this.note(ctx.currentTime, midi + 24, 0.16, "sine", 0.06, undefined, true);
  }

  miss() {
    if (!this.ctx) return;
    this.note(this.ctx.currentTime, 45, 0.12, "sawtooth", 0.09, 500);
  }

  cheer(size: number) {
    const { ctx } = this;
    if (!ctx) return;
    this.noise(ctx.currentTime, 0.7 + size * 0.7, 1300, 0.05 + size * 0.07, 0.18);
    this.noise(ctx.currentTime + 0.05, 0.6 + size * 0.6, 2500, 0.03 + size * 0.04, 0.22);
  }

  fever() {
    const { ctx } = this;
    if (!ctx) return;
    const { chord } = this.chart.bars[0];
    [...chord, chord[0] + 12, chord[1] + 12, chord[2] + 12].forEach((n, i) =>
      this.note(ctx.currentTime + i * 0.045, n + 12, 0.3, "sawtooth", 0.06, 5000, true),
    );
    this.noise(ctx.currentTime, 0.9, 4000, 0.13, 0.25);
  }

  /** After a pause the clock has moved on, so line up again. */
  resync() {
    this.offset = null;
  }

  silence() {
    for (const id of [...this.held.keys()]) this.endHold(id);
  }

  stop() {
    const { ctx, out } = this;
    if (!ctx || !out) return;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    window.setTimeout(() => out.disconnect(), 900);
    this.ctx = null;
  }

  private note(
    at: number,
    midi: number,
    length: number,
    type: OscillatorType,
    level: number,
    cutoff?: number,
    echo = false,
  ): GainNode | null {
    const { ctx, tone } = this;
    if (!ctx || !tone) return null;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = hz(midi);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + 0.006);
    gain.gain.setValueAtTime(level, at + 0.006);
    gain.gain.exponentialRampToValueAtTime(level * 0.55, at + Math.max(0.02, length * 0.6));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length + 0.03);
    if (cutoff) {
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = cutoff;
      osc.connect(filter).connect(gain);
    } else osc.connect(gain);
    gain.connect(tone);
    if (echo && this.echo) gain.connect(this.echo);
    osc.start(at);
    osc.stop(at + length + 0.05);
    return gain;
  }

  private pad(at: number, midi: number, length: number) {
    const { ctx, tone } = this;
    if (!ctx || !tone) return;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.03, at + length * 0.25);
    gain.gain.linearRampToValueAtTime(0, at + length * 1.1);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1500;
    filter.connect(gain).connect(tone);
    for (const detune of [-7, 7]) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = hz(midi);
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start(at);
      osc.stop(at + length * 1.15);
    }
  }

  private kick(at: number) {
    const { ctx, tone } = this;
    if (!ctx || !tone) return;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(155, at);
    osc.frequency.exponentialRampToValueAtTime(44, at + 0.11);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.55, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
    osc.connect(gain).connect(tone);
    osc.start(at);
    osc.stop(at + 0.26);
  }

  private noise(at: number, length: number, freq: number, level: number, swell = 0) {
    const { ctx, tone, hiss } = this;
    if (!ctx || !tone || !hiss) return;
    const source = ctx.createBufferSource();
    source.buffer = hiss;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(swell ? 0.0001 : level, at);
    if (swell) gain.gain.exponentialRampToValueAtTime(level, at + swell);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain).connect(tone);
    source.start(at, Math.random() * 0.5);
    source.stop(at + length + 0.02);
  }
}
