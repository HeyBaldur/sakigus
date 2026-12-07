import Phaser from 'phaser';

interface Trigger {
  readonly area: Phaser.Geom.Rectangle;
  readonly onTouch: () => void;
}

export class TouchTriggers {
  private triggers: Trigger[] = [];

  add(area: Phaser.Geom.Rectangle, onTouch: () => void): void {
    this.triggers.push({ area, onTouch });
  }

  fireTouched(bounds: Phaser.Geom.Rectangle): void {
    const touched = this.triggers.filter((trigger) =>
      Phaser.Geom.Intersects.RectangleToRectangle(bounds, trigger.area),
    );
    if (touched.length === 0) return;
    this.triggers = this.triggers.filter((trigger) => !touched.includes(trigger));
    for (const trigger of touched) trigger.onTouch();
  }
}
