import {
  SOUND_CUES,
  type AudioPlayer,
  type MusicTrack,
  type SoundCue,
} from '../../application/ports/AudioPlayer.ts';
import { SOUND_DESIGN, SOUND_VARIATION, type ToneStep } from './soundDesign.ts';

interface Voice {
  readonly source: AudioScheduledSourceNode;
  readonly output: AudioNode;
}

const MASTER_GAIN = 1;
const RECORDED_MUSIC_GAIN = 0.9;

export type TrackLoader = (track: MusicTrack) => Promise<ArrayBuffer | undefined>;

export interface RecordedEffects {
  readonly cues: readonly SoundCue[];
  readonly load: (cue: SoundCue) => Promise<ArrayBuffer | undefined>;
}

const RECORDED_EFFECT_GAIN = 0.75;
const EFFECTS_GAIN = 1.8;

const SILENCE_THRESHOLD = 0.001;

const isAudible = (buffer: AudioBuffer, index: number): boolean => {
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    if (Math.abs(buffer.getChannelData(channel)[index] ?? 0) > SILENCE_THRESHOLD) return true;
  }
  return false;
};

export const audibleBounds = (buffer: AudioBuffer): { start: number; end: number } => {
  let first = 0;
  while (first < buffer.length - 1 && !isAudible(buffer, first)) first += 1;
  let last = buffer.length - 1;
  while (last > first && !isAudible(buffer, last)) last -= 1;
  return { start: first / buffer.sampleRate, end: (last + 1) / buffer.sampleRate };
};

const REFERENCE_CUE: SoundCue = 'gem';
const LOUDNESS_WINDOW_SECONDS = 0.05;
const CALIBRATION_SECONDS = 2;
const MIN_CUE_GAIN = 0.2;
const MAX_CUE_GAIN = 8;

export const peakLoudness = (buffer: AudioBuffer): number => {
  const size = Math.max(1, Math.round(buffer.sampleRate * LOUDNESS_WINDOW_SECONDS));
  let loudest = 0;
  for (let start = 0; start < buffer.length; start += size) {
    let sum = 0;
    let count = 0;
    for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
      const data = buffer.getChannelData(channel);
      for (let index = start; index < Math.min(start + size, buffer.length); index += 1) {
        const value = data[index] ?? 0;
        sum += value * value;
        count += 1;
      }
    }
    loudest = Math.max(loudest, Math.sqrt(sum / Math.max(1, count)));
  }
  return loudest;
};

const noRecordedTracks: TrackLoader = () => Promise.resolve(undefined);

const noRecordedEffects: RecordedEffects = { cues: [], load: () => Promise.resolve(undefined) };

export class WebAudioPlayer implements AudioPlayer {
  private context: AudioContext | undefined;
  private master: GainNode | undefined;
  private musicBus: GainNode | undefined;
  private effectsBus: GainNode | undefined;
  private noise: AudioBuffer | undefined;
  private muted = false;
  private currentTrack: MusicTrack | undefined;
  private musicSource: AudioBufferSourceNode | undefined;
  private musicGain: GainNode | undefined;
  private readonly recorded = new Map<MusicTrack, AudioBuffer | null>();
  private readonly loading = new Set<MusicTrack>();
  private readonly createContext: () => AudioContext;
  private readonly loadTrack: TrackLoader;
  private readonly effects: RecordedEffects;
  private readonly effectBuffers = new Map<SoundCue, AudioBuffer>();
  private readonly cueGains = new Map<SoundCue, number>();
  private referenceLoudness: number | undefined;

  constructor(
    createContext: () => AudioContext = () => new AudioContext(),
    loadTrack: TrackLoader = noRecordedTracks,
    effects: RecordedEffects = noRecordedEffects,
  ) {
    this.createContext = createContext;
    this.loadTrack = loadTrack;
    this.effects = effects;
  }

  unlock(): void {
    if (this.context === undefined) {
      const context = this.createContext();
      this.context = context;
      this.master = context.createGain();
      this.master.gain.value = this.muted ? 0 : MASTER_GAIN;
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 6;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.2;
      this.master.connect(limiter);
      limiter.connect(context.destination);
      this.musicBus = context.createGain();
      this.musicBus.gain.value = 1;
      this.musicBus.connect(this.master);
      this.effectsBus = context.createGain();
      this.effectsBus.gain.value = EFFECTS_GAIN;
      this.effectsBus.connect(this.master);
      this.noise = this.buildNoise(context);
      this.loadEffects(context);
      void this.matchCueLoudness(context.sampleRate);
      if (this.currentTrack !== undefined) this.startMusic();
    }
    if (this.context.state === 'suspended') void this.context.resume();
  }

  play(cue: SoundCue): void {
    const context = this.context;
    if (context === undefined || this.effectsBus === undefined) return;
    const master = context.createGain();
    master.gain.value = this.cueGains.get(cue) ?? 1;
    master.connect(this.effectsBus);
    setTimeout(() => {
      master.disconnect();
    }, CALIBRATION_SECONDS * 4000);
    const recorded = this.effectBuffers.get(cue);
    if (recorded !== undefined) {
      this.playRecordedEffect(context, master, recorded);
      return;
    }
    const now = context.currentTime;
    const spread = SOUND_VARIATION[cue] ?? 0;
    const pitch = 1 + (Math.random() * 2 - 1) * spread;
    for (const step of SOUND_DESIGN[cue]) {
      this.playTone(
        context,
        master,
        { ...step, from: step.from * pitch, to: step.to * pitch },
        now,
      );
    }
  }

  private loadEffects(context: AudioContext): void {
    for (const cue of this.effects.cues) {
      this.effects
        .load(cue)
        .then((bytes) => (bytes === undefined ? undefined : context.decodeAudioData(bytes)))
        .then(
          (buffer) => {
            if (buffer === undefined) return;
            this.effectBuffers.set(cue, buffer);
            if (typeof OfflineAudioContext === 'undefined') return;
            void this.measureWeightedLoudness(context.sampleRate, cue).then((loudness) => {
              this.balanceCue(cue, loudness);
            });
          },
          () => undefined,
        );
    }
  }

  private async matchCueLoudness(sampleRate: number): Promise<void> {
    if (typeof OfflineAudioContext === 'undefined') return;
    this.referenceLoudness = await this.measureWeightedLoudness(sampleRate, REFERENCE_CUE);
    for (const cue of SOUND_CUES) {
      this.balanceCue(cue, await this.measureWeightedLoudness(sampleRate, cue));
    }
  }

  private async measureWeightedLoudness(sampleRate: number, cue: SoundCue): Promise<number> {
    const offline = new OfflineAudioContext(1, sampleRate * CALIBRATION_SECONDS, sampleRate);
    const lowCut = offline.createBiquadFilter();
    lowCut.type = 'highpass';
    lowCut.frequency.value = 250;
    const presence = offline.createBiquadFilter();
    presence.type = 'highshelf';
    presence.frequency.value = 1500;
    presence.gain.value = 4;
    lowCut.connect(presence);
    presence.connect(offline.destination);
    const recorded = this.effectBuffers.get(cue);
    if (recorded === undefined) {
      for (const step of SOUND_DESIGN[cue]) this.playTone(offline, lowCut, step, 0);
    } else {
      this.playRecordedEffect(offline, lowCut, recorded);
    }
    return peakLoudness(await offline.startRendering());
  }

  private balanceCue(cue: SoundCue, loudness: number): void {
    const reference = this.referenceLoudness;
    if (reference === undefined || loudness <= 0) return;
    this.cueGains.set(cue, Math.min(MAX_CUE_GAIN, Math.max(MIN_CUE_GAIN, reference / loudness)));
  }

  private playRecordedEffect(
    context: BaseAudioContext,
    destination: AudioNode,
    buffer: AudioBuffer,
  ): void {
    const gain = context.createGain();
    gain.gain.value = RECORDED_EFFECT_GAIN;
    gain.connect(destination);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    source.onended = () => {
      gain.disconnect();
    };
    source.start();
  }

  playMusic(track: MusicTrack): void {
    if (this.currentTrack === track) return;
    this.stopMusic();
    this.currentTrack = track;
    if (this.context !== undefined) this.startMusic();
  }

  stopMusic(): void {
    this.currentTrack = undefined;
    const source = this.musicSource;
    const gain = this.musicGain;
    this.musicSource = undefined;
    this.musicGain = undefined;
    if (source !== undefined && gain !== undefined && this.context !== undefined) {
      const now = this.context.currentTime;
      gain.gain.setTargetAtTime(0.0001, now, 0.08);
      source.stop(now + 0.4);
      source.onended = () => {
        gain.disconnect();
      };
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master !== undefined && this.context !== undefined) {
      this.master.gain.setTargetAtTime(muted ? 0 : MASTER_GAIN, this.context.currentTime, 0.02);
    }
  }

  dispose(): void {
    this.stopMusic();
    const context = this.context;
    this.context = undefined;
    if (context !== undefined && context.state !== 'closed') void context.close();
  }

  private startMusic(): void {
    const track = this.currentTrack;
    if (track === undefined || this.context === undefined) return;
    const buffer = this.recorded.get(track);
    if (buffer === undefined) {
      this.requestTrack(track);
      return;
    }
    if (buffer !== null) this.startRecorded(buffer);
  }

  private requestTrack(track: MusicTrack): void {
    const context = this.context;
    if (context === undefined || this.loading.has(track)) return;
    this.loading.add(track);
    const remember = (buffer: AudioBuffer | null): void => {
      this.loading.delete(track);
      this.recorded.set(track, buffer);
      if (this.currentTrack === track && this.musicSource === undefined) this.startMusic();
    };
    this.loadTrack(track)
      .then((bytes) => (bytes === undefined ? null : context.decodeAudioData(bytes)))
      .then(remember, () => {
        remember(null);
      });
  }

  private startRecorded(buffer: AudioBuffer): void {
    const context = this.context;
    const bus = this.musicBus;
    if (context === undefined || bus === undefined || this.musicSource !== undefined) return;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.setTargetAtTime(RECORDED_MUSIC_GAIN, context.currentTime, 0.3);
    gain.connect(bus);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const bounds = audibleBounds(buffer);
    source.loopStart = bounds.start;
    source.loopEnd = bounds.end;
    source.connect(gain);
    source.start(0, bounds.start);
    this.musicSource = source;
    this.musicGain = gain;
  }

  private playTone(
    context: BaseAudioContext,
    destination: AudioNode,
    step: ToneStep,
    origin: number,
  ): void {
    const start = origin + step.start;
    const end = start + step.duration;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(
      step.gain,
      start + Math.min(0.012, step.duration / 4),
    );
    envelope.gain.exponentialRampToValueAtTime(0.0001, end);
    envelope.connect(destination);
    const voice =
      step.wave === 'noise'
        ? this.noiseVoice(context, step, start, end)
        : this.toneVoice(context, step, start, end);
    voice.output.connect(envelope);
    voice.source.start(start);
    voice.source.stop(end + 0.02);
    voice.source.onended = () => {
      envelope.disconnect();
    };
  }

  private toneVoice(context: BaseAudioContext, step: ToneStep, start: number, end: number): Voice {
    const oscillator = context.createOscillator();
    oscillator.type = step.wave === 'noise' ? 'square' : step.wave;
    oscillator.frequency.setValueAtTime(step.from, start);
    if (step.to !== step.from) oscillator.frequency.exponentialRampToValueAtTime(step.to, end);
    return { source: oscillator, output: oscillator };
  }

  private noiseVoice(context: BaseAudioContext, step: ToneStep, start: number, end: number): Voice {
    const source = context.createBufferSource();
    source.buffer = this.noise ?? null;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(step.from, start);
    filter.frequency.exponentialRampToValueAtTime(step.to, end);
    source.connect(filter);
    return { source, output: filter };
  }

  private buildNoise(context: AudioContext): AudioBuffer {
    const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const channel = buffer.getChannelData(0);
    let seed = 1;
    for (let index = 0; index < channel.length; index += 1) {
      seed = (seed * 16807) % 2147483647;
      channel[index] = (seed / 2147483647) * 2 - 1;
    }
    return buffer;
  }
}
