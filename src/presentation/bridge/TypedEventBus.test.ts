import { describe, expect, it, vi } from 'vitest';
import { TypedEventBus } from './TypedEventBus.ts';

interface TestEvents extends Record<string, unknown> {
  scored: { points: number };
  paused: Record<string, never>;
}

describe('TypedEventBus', () => {
  it('delivers payloads only to listeners of the emitted event', () => {
    const bus = new TypedEventBus<TestEvents>();
    const onScored = vi.fn();
    const onPaused = vi.fn();
    bus.on('scored', onScored);
    bus.on('paused', onPaused);
    bus.emit('scored', { points: 100 });
    expect(onScored).toHaveBeenCalledWith({ points: 100 });
    expect(onPaused).not.toHaveBeenCalled();
  });

  it('stops delivering after unsubscribe', () => {
    const bus = new TypedEventBus<TestEvents>();
    const listener = vi.fn();
    const unsubscribe = bus.on('scored', listener);
    unsubscribe();
    bus.emit('scored', { points: 1 });
    expect(listener).not.toHaveBeenCalled();
  });

  it('lets a listener unsubscribe itself while the event is being dispatched', () => {
    const bus = new TypedEventBus<TestEvents>();
    const second = vi.fn();
    const unsubscribeFirst = bus.on('scored', () => {
      unsubscribeFirst();
    });
    bus.on('scored', second);
    bus.emit('scored', { points: 5 });
    bus.emit('scored', { points: 6 });
    expect(second).toHaveBeenCalledTimes(2);
  });

  it('removes every listener on clear', () => {
    const bus = new TypedEventBus<TestEvents>();
    const listener = vi.fn();
    bus.on('paused', listener);
    bus.clear();
    bus.emit('paused', {});
    expect(listener).not.toHaveBeenCalled();
  });
});
