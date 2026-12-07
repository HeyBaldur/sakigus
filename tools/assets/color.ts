const clampChannel = (value: number): number => Math.max(0, Math.min(255, Math.round(value)));

const toChannels = (hex: string): [number, number, number] => {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

const toHex = (channels: readonly number[]): string =>
  `#${channels.map((channel) => clampChannel(channel).toString(16).padStart(2, '0')).join('')}`;

export const mix = (from: string, to: string, amount: number): string => {
  const start = toChannels(from);
  const end = toChannels(to);
  return toHex(start.map((channel, index) => channel + ((end[index] ?? 0) - channel) * amount));
};

export const lighten = (hex: string, amount: number): string => mix(hex, '#ffffff', amount);

export const darken = (hex: string, amount: number): string => mix(hex, '#000000', amount);
