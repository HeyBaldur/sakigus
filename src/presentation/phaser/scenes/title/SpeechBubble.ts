import type Phaser from 'phaser';
import { CUTE_FONT_FAMILY } from '../../../gameFont.ts';
import { onViewResize } from '../forest/ForestBackdrop.ts';

const WIDTH = 430;
const HEIGHT = 124;
const CORNER = 30;
const BOW = 9;
const BORDER = 6;
const TEXT_PADDING = 34;
const GRADIENT_BANDS = 8;
const VIEW_MARGIN = 20;
const TYPE_DELAY_MS = 42;
const POP_DELAY_MS = 900;
const TAIL = { baseTop: 74, baseBottom: 104, tipX: -46, tipY: 112 } as const;
const COLORS = {
  rim: 0xfffbea,
  shade: 0x0a2116,
  body: 0x1b4a35,
  bodyTop: 0x2c6b4f,
  gloss: 0xffffff,
  text: '#FFFFFF',
  textShadow: '#0B2418',
  sparkles: [0x7ff2e0, 0xffd36b, 0xc8ff8f],
} as const;

const SPARKLES = [
  { x: WIDTH + 6, y: -10, size: 22 },
  { x: WIDTH - 40, y: -26, size: 12 },
  { x: -14, y: -16, size: 16 },
  { x: WIDTH + 22, y: HEIGHT - 20, size: 13 },
] as const;

const REACH = WIDTH - TAIL.tipX + 36;

interface Point {
  readonly x: number;
  readonly y: number;
}

const fillShape = (graphics: Phaser.GameObjects.Graphics, points: readonly Point[]): void => {
  const [first, ...rest] = points;
  if (first === undefined) return;
  graphics.beginPath();
  graphics.moveTo(first.x, first.y);
  for (const point of rest) graphics.lineTo(point.x, point.y);
  graphics.closePath();
  graphics.fillPath();
};

const bowedPanel = (width: number, height: number, corner: number, bow: number): Point[] => {
  const points: Point[] = [];
  const steps = 18;
  const arc = (cx: number, cy: number, from: number): void => {
    for (let index = 0; index <= 6; index += 1) {
      const angle = from + (index / 6) * (Math.PI / 2);
      points.push({ x: cx + Math.cos(angle) * corner, y: cy + Math.sin(angle) * corner });
    }
  };
  const edge = (fromX: number, toX: number, y: number, direction: number): void => {
    for (let index = 1; index < steps; index += 1) {
      const t = index / steps;
      points.push({ x: fromX + (toX - fromX) * t, y: y + direction * bow * Math.sin(Math.PI * t) });
    }
  };
  arc(corner, corner, Math.PI);
  edge(corner, width - corner, 0, 1);
  arc(width - corner, corner, -Math.PI / 2);
  points.push({ x: width, y: height - corner });
  arc(width - corner, height - corner, 0);
  edge(width - corner, corner, height, -1);
  arc(corner, height - corner, Math.PI / 2);
  return points;
};

const tail = (inset: number): Point[] => [
  { x: inset + 2, y: TAIL.baseTop + inset },
  { x: TAIL.tipX + inset * 2.2, y: TAIL.tipY - inset * 0.6 },
  { x: inset + 2, y: TAIL.baseBottom - inset },
];

const sparkleShape = (size: number): Point[] => {
  const points: Point[] = [];
  for (let index = 0; index < 8; index += 1) {
    const radius = index % 2 === 0 ? size : size * 0.28;
    const angle = (index / 8) * Math.PI * 2 - Math.PI / 2;
    points.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
  }
  return points;
};

export class SpeechBubble {
  private readonly scene: Phaser.Scene;
  private readonly root: Phaser.GameObjects.Container;
  private readonly bubble: Phaser.GameObjects.Container;
  private readonly label: Phaser.GameObjects.Text;
  private readonly arrow: Phaser.GameObjects.Text;
  private typing?: Phaser.Time.TimerEvent;
  private message = '';
  private shown = false;
  private fitScale = 1;

  constructor(scene: Phaser.Scene, tipX: number, tipY: number, viewCenterX: number) {
    this.scene = scene;
    this.root = scene.add.container(tipX, tipY);
    this.bubble = scene.add.container(-TAIL.tipX, -TAIL.tipY);
    this.bubble.add(this.drawPanel());
    this.label = scene.add.text(TEXT_PADDING, 0, '', {
      fontFamily: CUTE_FONT_FAMILY,
      fontSize: '26px',
      fontStyle: '600',
      color: COLORS.text,
      lineSpacing: 2,
      wordWrap: { width: WIDTH - TEXT_PADDING * 2 },
      shadow: { offsetX: 0, offsetY: 2, color: COLORS.textShadow, blur: 0, fill: true },
    });
    this.arrow = scene.add
      .text(WIDTH - 30, HEIGHT - 26, '▼', {
        fontFamily: CUTE_FONT_FAMILY,
        fontSize: '16px',
        color: '#C8FF8F',
      })
      .setOrigin(0.5)
      .setAlpha(0);
    this.bubble.add([this.label, this.arrow]);
    this.root.add(this.bubble);
    this.bubble.add(SPARKLES.map((sparkle, index) => this.addSparkle(sparkle, index)));
    this.root.setScale(0).setAlpha(0);
    onViewResize(scene, (frame) => {
      const room = viewCenterX + frame.width / 2 - VIEW_MARGIN - tipX;
      this.fitScale = Math.min(1, room / REACH);
      if (this.root.alpha > 0) this.root.setScale(this.fitScale);
    });
    this.scene.tweens.add({
      targets: this.arrow,
      y: HEIGHT - 20,
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  say(message: string): void {
    this.message = message;
    if (this.shown) {
      this.typeMessage();
      return;
    }
    this.shown = true;
    this.scene.tweens.add({
      targets: this.root,
      scale: this.fitScale,
      alpha: 1,
      delay: POP_DELAY_MS,
      duration: 420,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.typeMessage();
        this.scene.tweens.add({
          targets: this.bubble,
          y: this.bubble.y - 6,
          duration: 1600,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      },
    });
  }

  private typeMessage(): void {
    this.typing?.remove();
    this.arrow.setAlpha(0);
    const lines = this.label.getWrappedText(this.message).join('\n');
    this.label.setText(lines);
    this.label.setY((HEIGHT - this.label.height) / 2);
    let shownCharacters = 0;
    this.label.setText('');
    this.typing = this.scene.time.addEvent({
      delay: TYPE_DELAY_MS,
      repeat: lines.length - 1,
      callback: () => {
        shownCharacters += 1;
        this.label.setText(lines.slice(0, shownCharacters));
        if (shownCharacters >= lines.length) this.arrow.setAlpha(1);
      },
    });
  }

  private drawPanel(): Phaser.GameObjects.Graphics {
    const graphics = this.scene.add.graphics();
    const outline = bowedPanel(WIDTH, HEIGHT, CORNER, BOW);
    graphics.fillStyle(COLORS.shade, 0.45);
    fillShape(
      graphics,
      outline.map((point) => ({ x: point.x, y: point.y + 7 })),
    );
    graphics.fillStyle(COLORS.rim, 1);
    fillShape(graphics, outline);
    fillShape(graphics, tail(0));
    const inner = bowedPanel(WIDTH - BORDER * 2, HEIGHT - BORDER * 2, CORNER - BORDER, BOW).map(
      (point) => ({ x: point.x + BORDER, y: point.y + BORDER }),
    );
    graphics.fillStyle(COLORS.body, 1);
    fillShape(graphics, inner);
    fillShape(graphics, tail(BORDER));
    for (let band = 1; band <= GRADIENT_BANDS; band += 1) {
      const floor = HEIGHT * (1 - band / (GRADIENT_BANDS + 1));
      graphics.fillStyle(COLORS.bodyTop, 1 / GRADIENT_BANDS);
      fillShape(
        graphics,
        inner.map((point) => ({ x: point.x, y: Math.min(point.y, floor) })),
      );
    }
    graphics.fillStyle(COLORS.gloss, 0.16);
    graphics.fillRoundedRect(CORNER, BORDER + 6, WIDTH - CORNER * 2, 16, 8);
    return graphics;
  }

  private addSparkle(
    sparkle: (typeof SPARKLES)[number],
    index: number,
  ): Phaser.GameObjects.Graphics {
    const tint = COLORS.sparkles[index % COLORS.sparkles.length] ?? COLORS.sparkles[0];
    const graphics = this.scene.add.graphics({ x: sparkle.x, y: sparkle.y });
    graphics.fillStyle(tint, 0.35);
    graphics.fillCircle(0, 0, sparkle.size * 0.7);
    graphics.fillStyle(tint, 1);
    fillShape(graphics, sparkleShape(sparkle.size));
    graphics.fillStyle(0xffffff, 0.9);
    fillShape(graphics, sparkleShape(sparkle.size * 0.45));
    this.scene.tweens.add({
      targets: graphics,
      scale: { from: 0.7, to: 1.15 },
      angle: { from: -12, to: 12 },
      alpha: { from: 0.6, to: 1 },
      duration: 900 + index * 230,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      delay: index * 180,
    });
    return graphics;
  }
}
