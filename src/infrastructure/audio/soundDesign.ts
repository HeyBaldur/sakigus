import type { MusicTrack, SoundCue } from '../../application/ports/AudioPlayer.ts';

export interface ToneStep {
  readonly wave: OscillatorType | 'noise';
  readonly from: number;
  readonly to: number;
  readonly start: number;
  readonly duration: number;
  readonly gain: number;
}

const tone = (
  wave: ToneStep['wave'],
  from: number,
  to: number,
  start: number,
  duration: number,
  gain = 0.3,
): ToneStep => ({ wave, from, to, start, duration, gain });

const arpeggio = (
  wave: OscillatorType,
  notes: readonly number[],
  spacing: number,
  duration: number,
  gain: number,
): ToneStep[] =>
  notes.map((frequency, index) =>
    tone(wave, frequency, frequency, index * spacing, duration, gain),
  );

export const SOUND_DESIGN: Readonly<Record<SoundCue, readonly ToneStep[]>> = {
  jump: [tone('square', 330, 760, 0, 0.16, 0.14)],
  gem: [
    tone('triangle', 1318, 1318, 0, 0.07, 0.25),
    tone('triangle', 1975, 1975, 0.06, 0.22, 0.22),
  ],
  stomp: [tone('square', 520, 140, 0, 0.12, 0.2), tone('noise', 800, 300, 0, 0.08, 0.15)],
  bump: [tone('square', 160, 90, 0, 0.1, 0.25)],
  breakBlock: [tone('noise', 1200, 200, 0, 0.3, 0.35), tone('square', 200, 60, 0, 0.18, 0.2)],
  powerAppear: arpeggio('triangle', [392, 523, 659, 784, 1046], 0.05, 0.1, 0.2),
  powerUp: arpeggio('square', [262, 330, 392, 523, 659, 784, 1046], 0.045, 0.09, 0.13),
  hurt: [tone('square', 880, 220, 0, 0.35, 0.18), tone('square', 660, 165, 0.08, 0.3, 0.12)],
  defeat: [
    ...arpeggio('square', [784, 740, 698, 659], 0.11, 0.1, 0.16),
    tone('triangle', 330, 82, 0.5, 0.7, 0.28),
  ],
  checkpoint: arpeggio('triangle', [523, 784, 1046, 1568], 0.07, 0.18, 0.2),
  relic: arpeggio('triangle', [659, 831, 988, 1319, 1661, 1976], 0.06, 0.25, 0.18),
  levelClear: [
    ...arpeggio('square', [523, 659, 784, 1046], 0.12, 0.12, 0.13),
    ...arpeggio('triangle', [587, 740, 880, 1175], 0.12, 0.12, 0.13).map((step) => ({
      ...step,
      start: step.start + 0.5,
    })),
    tone('square', 1319, 1319, 1.0, 0.6, 0.14),
    tone('triangle', 659, 659, 1.0, 0.6, 0.18),
  ],
  gameOver: arpeggio('triangle', [523, 392, 330, 262, 196], 0.22, 0.3, 0.22),
  pause: [tone('square', 988, 988, 0, 0.05, 0.12), tone('square', 1319, 1319, 0.07, 0.08, 0.12)],
  cast: [tone('triangle', 1400, 500, 0, 0.14, 0.18), tone('noise', 3000, 900, 0, 0.1, 0.08)],
  start: arpeggio('triangle', [392, 587, 784, 1175], 0.06, 0.2, 0.2),
};

export interface MusicVoice {
  readonly wave: OscillatorType;
  readonly gain: number;
  readonly notes: readonly (readonly [step: number, midi: number, length: number])[];
}

export interface MusicScore {
  readonly tempo: number;
  readonly steps: number;
  readonly voices: readonly MusicVoice[];
}

const CHORDS: readonly (readonly number[])[] = [
  [57, 60, 64],
  [53, 57, 60],
  [48, 55, 60, 64],
  [55, 59, 62],
  [57, 60, 64],
  [53, 57, 60],
  [55, 59, 62],
  [52, 56, 59],
];

const bassLine = CHORDS.flatMap((chord, bar) => {
  const root = (chord[0] ?? 48) - 12;
  const base = bar * 16;
  return [
    [base, root, 3],
    [base + 4, root + 7, 2],
    [base + 6, root + 12, 2],
    [base + 8, root, 3],
    [base + 12, root + 7, 2],
    [base + 14, root + 10, 2],
  ] as const;
});

const arpLine = CHORDS.flatMap((chord, bar) =>
  Array.from({ length: 16 }, (_, step) => {
    const note = chord[step % chord.length] ?? 60;
    return [bar * 16 + step, note + 12, 1] as const;
  }),
);

const melody: readonly (readonly [number, number, number])[] = [
  [0, 76, 4],
  [4, 74, 2],
  [6, 72, 2],
  [8, 74, 4],
  [12, 76, 4],
  [16, 77, 6],
  [22, 76, 2],
  [24, 74, 4],
  [28, 72, 4],
  [32, 72, 4],
  [36, 74, 2],
  [38, 76, 2],
  [40, 79, 6],
  [46, 76, 2],
  [48, 74, 8],
  [56, 71, 4],
  [60, 74, 4],
  [64, 76, 4],
  [68, 79, 2],
  [70, 81, 2],
  [72, 79, 4],
  [76, 76, 4],
  [80, 77, 4],
  [84, 76, 2],
  [86, 74, 2],
  [88, 72, 4],
  [92, 69, 4],
  [96, 71, 4],
  [100, 72, 2],
  [102, 74, 2],
  [104, 76, 4],
  [108, 74, 4],
  [112, 71, 8],
  [120, 68, 4],
  [124, 71, 4],
];

const padLine = CHORDS.flatMap((chord, bar) => chord.map((note) => [bar * 16, note, 16] as const));

const bellLine = CHORDS.flatMap((chord, bar) => [
  [bar * 16, (chord[2] ?? 64) + 12, 6] as const,
  [bar * 16 + 8, (chord[1] ?? 60) + 12, 6] as const,
]);

export const MUSIC_SCORES: Readonly<Record<MusicTrack, MusicScore>> = {
  forest: {
    tempo: 118,
    steps: 128,
    voices: [
      { wave: 'triangle', gain: 0.2, notes: bassLine },
      { wave: 'sine', gain: 0.045, notes: arpLine },
      { wave: 'square', gain: 0.045, notes: melody },
    ],
  },
  title: {
    tempo: 76,
    steps: 128,
    voices: [
      { wave: 'sine', gain: 0.05, notes: padLine },
      { wave: 'triangle', gain: 0.07, notes: bellLine },
    ],
  },
};

export const midiToFrequency = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
