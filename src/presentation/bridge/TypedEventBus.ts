export type EventMap = Record<string, unknown>;

export type EventListener<Payload> = (payload: Payload) => void;

export type Unsubscribe = () => void;

export class TypedEventBus<Events extends EventMap> {
  private readonly listeners = new Map<keyof Events, Set<EventListener<never>>>();

  on<Name extends keyof Events>(name: Name, listener: EventListener<Events[Name]>): Unsubscribe {
    const listenersForEvent = this.listeners.get(name) ?? new Set();
    listenersForEvent.add(listener);
    this.listeners.set(name, listenersForEvent);
    return () => {
      listenersForEvent.delete(listener);
    };
  }

  emit<Name extends keyof Events>(name: Name, payload: Events[Name]): void {
    const listenersForEvent = this.listeners.get(name);
    if (listenersForEvent === undefined) return;
    for (const listener of [...listenersForEvent]) {
      (listener as EventListener<Events[Name]>)(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
