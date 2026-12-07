import { execFileSync } from 'node:child_process';

const SAMPLE_RATE = 44100;
const WINDOW_SECONDS = 0.05;
const TAIL_DROP = 0.5;
const CROSSFADE_SECONDS = 1.2;

export interface LoopPoints {
  readonly end: number;
  readonly crossfade: number;
}

const decodeMono = (source: string): Float32Array => {
  const bytes = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', source, '-ac', '1', '-ar', String(SAMPLE_RATE), '-f', 'f32le', '-'],
    { maxBuffer: 1024 * 1024 * 512 },
  );
  return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
};

const windowLevels = (samples: Float32Array): number[] => {
  const size = Math.round(SAMPLE_RATE * WINDOW_SECONDS);
  const levels: number[] = [];
  for (let start = 0; start + size <= samples.length; start += size) {
    let sum = 0;
    for (let index = start; index < start + size; index += 1) {
      const value = samples[index] ?? 0;
      sum += value * value;
    }
    levels.push(Math.sqrt(sum / size));
  }
  return levels;
};

export const findLoopPoints = (source: string): LoopPoints => {
  const levels = windowLevels(decodeMono(source));
  const sorted = [...levels].sort((left, right) => left - right);
  const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
  let last = levels.length - 1;
  while (last > 0 && (levels[last] ?? 0) < median * TAIL_DROP) last -= 1;
  return { end: (last + 1) * WINDOW_SECONDS, crossfade: CROSSFADE_SECONDS };
};

export const writeSeamlessLoop = (source: string, target: string): LoopPoints => {
  const points = findLoopPoints(source);
  const { end, crossfade } = points;
  const seconds = (value: number): string => value.toFixed(4);
  const graph = [
    `[0:a]atrim=0:${seconds(end)},asetpts=N/SR/TB,asplit=3[a][b][c]`,
    `[a]atrim=${seconds(crossfade)}:${seconds(end - crossfade)},asetpts=N/SR/TB[body]`,
    `[b]atrim=${seconds(end - crossfade)}:${seconds(end)},asetpts=N/SR/TB,afade=t=out:d=${seconds(crossfade)}:curve=qsin[tail]`,
    `[c]atrim=0:${seconds(crossfade)},asetpts=N/SR/TB,afade=t=in:d=${seconds(crossfade)}:curve=qsin[head]`,
    '[tail][head]amix=inputs=2:normalize=0[joint]',
    '[body][joint]concat=n=2:v=0:a=1[out]',
  ].join(';');
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-i',
    source,
    '-filter_complex',
    graph,
    '-map',
    '[out]',
    '-c:a',
    'libmp3lame',
    '-b:a',
    '192k',
    target,
  ]);
  return points;
};
