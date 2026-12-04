import type { AudioPlayer, MusicTrack, SoundCue } from '../../application/ports/AudioPlayer.ts';
import {
  MUSIC_SCORES,
  SOUND_DESIGN,
  midiToFrequency,
  type MusicScore,
  type ToneStep,
} from './soundDesign.ts';

interface Voice {
  readonly source: AudioScheduledSourceNode;
  readonly output: AudioNode;
}

const LOOKAHEAD_SECONDS = 0.15;
const SCHEDULER_INTERVAL_MS = 40;
const MASTER_GAIN = 0.6;
const RECORDED_MUSIC_GAIN = 0.55;

export type TrackLoader = (track: MusicTrack) => Promise<ArrayBuffer | undefined>;

export interface RecordedEffects {
  readonly cues: readonly SoundCue[];
  readonly load: (cue: SoundCue) => Promise<ArrayBuffer | undefined>;
}

const RECORDED_EFFECT_GAIN = 0.9;

const noRecordedTracks: TrackLoader = () => Promise.resolve(undefined);

const noRecordedEffects: RecordedEffects = { cues: [], load: () => Promise.resolve(undefined) };

export class WebAudioPlayer implements AudioPlayer {
  private context: AudioContext | undefined;
  private master: GainNode | undefined;
  private musicBus: GainNode | undefined;
  private noise: AudioBuffer | undefined;
  private muted = false;
  private currentTrack: MusicTrack | undefined;
  private schedulerHandle: ReturnType<typeof setInterval> | undefined;
  private nextStepTime = 0;
  private stepIndex = 0;
  private musicSource: AudioBufferSourceNode | undefined;
  private musicGain: GainNode | undefined;
  private readonly recorded = new Map<MusicTrack, AudioBuffer | null>();
  private readonly loading = new Set<MusicTrack>();
  private readonly createContext: () => AudioContext;
  private readonly loadTrack: TrackLoader;
  private readonly effects: RecordedEffects;
  private readonly effectBuffers = new Map<SoundCue, AudioBuffer>();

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
      this.master.connect(context.destination);
      this.musicBus = context.createGain();
      this.musicBus.gain.value = 0.8;
      this.musicBus.connect(this.master);
      this.noise = this.buildNoise(context);
      this.loadEffects(context);
      if (this.currentTrack !== undefined) this.startMusic();
    }
    if (this.context.state === 'suspended') void this.context.resume();
  }

  play(cue: SoundCue): void {
    const context = this.context;
    const master = this.master;
    if (context === undefined || master === undefined) return;
    const recorded = this.effectBuffers.get(cue);
    if (recorded !== undefined) {
      this.playRecordedEffect(context, master, recorded);
      return;
    }
    const now = context.currentTime;
    for (const step of SOUND_DESIGN[cue]) this.playTone(context, master, step, now);
  }

  private loadEffects(context: AudioContext): void {
    for (const cue of this.effects.cues) {
      this.effects
        .load(cue)
        .then((bytes) => (bytes === undefined ? undefined : context.decodeAudioData(bytes)))
        .then(
          (buffer) => {
            if (buffer !== undefined) this.effectBuffers.set(cue, buffer);
          },
          () => undefined,
        );
    }
  }

  private playRecordedEffect(
    context: AudioContext,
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
    if (this.schedulerHandle !== undefined) clearInterval(this.schedulerHandle);
    this.schedulerHandle = undefined;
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
    if (buffer === null) {
      this.startScheduler();
      return;
    }
    this.startRecorded(buffer);
  }

  private requestTrack(track: MusicTrack): void {
    const context = this.context;
    if (context === undefined || this.loading.has(track)) return;
    this.loading.add(track);
    const remember = (buffer: AudioBuffer | null): void => {
      this.loading.delete(track);
      this.recorded.set(track, buffer);
      if (
        this.currentTrack === track &&
        this.musicSource === undefined &&
        this.schedulerHandle === undefined
      ) {
        this.startMusic();
      }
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
    if (context === undefined || bus === undefined) return;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.setTargetAtTime(RECORDED_MUSIC_GAIN, context.currentTime, 0.3);
    gain.connect(bus);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    source.start();
    this.musicSource = source;
    this.musicGain = gain;
  }

  private startScheduler(): void {
    const context = this.context;
    if (context === undefined || this.currentTrack === undefined) return;
    if (this.schedulerHandle !== undefined) clearInterval(this.schedulerHandle);
    const score = MUSIC_SCORES[this.currentTrack];
    this.stepIndex = 0;
    this.nextStepTime = context.currentTime + 0.05;
    this.schedulerHandle = setInterval(() => {
      this.scheduleAhead(score);
    }, SCHEDULER_INTERVAL_MS);
  }

  private scheduleAhead(score: MusicScore): void {
    const context = this.context;
    const bus = this.musicBus;
    if (context === undefined || bus === undefined) return;
    const stepSeconds = 60 / score.tempo / 4;
    while (this.nextStepTime < context.currentTime + LOOKAHEAD_SECONDS) {
      for (const voice of score.voices) {
        for (const [step, midi, length] of voice.notes) {
          if (step !== this.stepIndex) continue;
          const frequency = midiToFrequency(midi);
          this.playTone(
            context,
            bus,
            {
              wave: voice.wave,
              from: frequency,
              to: frequency,
              start: 0,
              duration: length * stepSeconds * 0.92,
              gain: voice.gain,
            },
            this.nextStepTime,
          );
        }
      }
      this.nextStepTime += stepSeconds;
      this.stepIndex = (this.stepIndex + 1) % score.steps;
    }
  }

  private playTone(
    context: AudioContext,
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

  private toneVoice(context: AudioContext, step: ToneStep, start: number, end: number): Voice {
    const oscillator = context.createOscillator();
    oscillator.type = step.wave === 'noise' ? 'square' : step.wave;
    oscillator.frequency.setValueAtTime(step.from, start);
    if (step.to !== step.from) oscillator.frequency.exponentialRampToValueAtTime(step.to, end);
    return { source: oscillator, output: oscillator };
  }

  private noiseVoice(context: AudioContext, step: ToneStep, start: number, end: number): Voice {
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
