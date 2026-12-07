import type { SoundCue } from '../../application/ports/AudioPlayer.ts';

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

const DEBRIS_CLICKS: readonly (readonly [start: number, band: number, gain: number])[] = [
  [0.09, 3400, 0.22],
  [0.14, 2200, 0.2],
  [0.2, 4100, 0.16],
  [0.27, 2700, 0.15],
  [0.33, 3600, 0.12],
  [0.41, 2400, 0.1],
  [0.5, 3900, 0.08],
  [0.6, 3000, 0.06],
];

export const SOUND_VARIATION: Partial<Readonly<Record<SoundCue, number>>> = {
  breakBlock: 0.12,
  stomp: 0.06,
};

export const SOUND_DESIGN: Readonly<Record<SoundCue, readonly ToneStep[]>> = {
  jump: [tone('square', 330, 760, 0, 0.16, 0.14)],
  gem: [
    tone('triangle', 1318, 1318, 0, 0.07, 0.25),
    tone('triangle', 1975, 1975, 0.06, 0.22, 0.22),
  ],
  stomp: [tone('square', 520, 140, 0, 0.12, 0.2), tone('noise', 800, 300, 0, 0.08, 0.15)],
  bump: [tone('square', 160, 90, 0, 0.1, 0.25)],
  breakBlock: [
    tone('noise', 2800, 900, 0, 0.08, 0.6),
    tone('triangle', 420, 110, 0, 0.16, 0.35),
    tone('sine', 150, 55, 0, 0.22, 0.35),
    tone('noise', 1400, 350, 0.01, 0.4, 0.45),
    ...DEBRIS_CLICKS.map(([start, band, gain]) =>
      tone('noise', band, band * 0.6, start, 0.035, gain),
    ),
  ],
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
