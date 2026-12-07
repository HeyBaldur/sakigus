export type Attributes = Readonly<Record<string, string | number>>;

const formatNumber = (value: number): string => String(Math.round(value * 100) / 100);

const renderAttributes = (attributes: Attributes): string =>
  Object.entries(attributes)
    .map(([name, value]) => `${name}="${typeof value === 'number' ? formatNumber(value) : value}"`)
    .join(' ');

export const element = (name: string, attributes: Attributes, children: readonly string[] = []): string =>
  children.length === 0
    ? `<${name} ${renderAttributes(attributes)}/>`
    : `<${name} ${renderAttributes(attributes)}>${children.join('')}</${name}>`;

export const group = (attributes: Attributes, children: readonly string[]): string =>
  element('g', attributes, children);

export const rect = (x: number, y: number, width: number, height: number, attributes: Attributes): string =>
  element('rect', { x, y, width, height, ...attributes });

export const circle = (cx: number, cy: number, r: number, attributes: Attributes): string =>
  element('circle', { cx, cy, r, ...attributes });

export const ellipse = (cx: number, cy: number, rx: number, ry: number, attributes: Attributes): string =>
  element('ellipse', { cx, cy, rx, ry, ...attributes });

export const path = (d: string, attributes: Attributes): string => element('path', { d, ...attributes });

export interface GradientStop {
  readonly offset: number;
  readonly color: string;
  readonly opacity?: number;
}

const renderStops = (stops: readonly GradientStop[]): string[] =>
  stops.map((stop) =>
    element('stop', {
      offset: stop.offset,
      'stop-color': stop.color,
      'stop-opacity': stop.opacity ?? 1,
    }),
  );

export const linearGradient = (
  id: string,
  stops: readonly GradientStop[],
  direction: Attributes = { x1: 0, y1: 0, x2: 0, y2: 1 },
): string => element('linearGradient', { id, ...direction }, renderStops(stops));

export const radialGradient = (id: string, stops: readonly GradientStop[]): string =>
  element('radialGradient', { id, cx: 0.5, cy: 0.5, r: 0.5 }, renderStops(stops));

export const blurFilter = (id: string, deviation: number): string =>
  element('filter', { id, x: '-50%', y: '-50%', width: '200%', height: '200%' }, [
    element('feGaussianBlur', { stdDeviation: deviation }),
  ]);

export const glowFilter = (id: string, deviation: number): string =>
  element('filter', { id, x: '-50%', y: '-50%', width: '200%', height: '200%' }, [
    element('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: deviation, result: 'blurred' }),
    element('feMerge', {}, [
      element('feMergeNode', { in: 'blurred' }),
      element('feMergeNode', { in: 'blurred' }),
      element('feMergeNode', { in: 'SourceGraphic' }),
    ]),
  ]);

export const svgDocument = (
  width: number,
  height: number,
  definitions: readonly string[],
  body: readonly string[],
): string =>
  [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    element('defs', { id: 'definitions' }, definitions),
    ...body,
    '</svg>',
    '',
  ].join('\n');
