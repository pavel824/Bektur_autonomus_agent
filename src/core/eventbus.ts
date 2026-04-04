export type EventType = 
  | "agent:message_received"
  | "agent:response_generated"
  | "agent:tool_called"
  | "agent:tool_executed"
  | "agent:error_occurred"
  | "persistence:snapshot_created"
  | "persistence:conversation_saved"
  | "custom:*";

export interface Event {
  type: EventType;
  timestamp: number;
  source: string;
  data: Record<string, any>;
  metadata?: Record<string, any>;
}

export type EventListener = (event: Event) => void | Promise<void>;

export class EventBus {
  private listeners: Map<EventType, Set<EventListener>> = new Map();
  private eventHistory: Event[] = [];
  private maxHistorySize = 1000;

  subscribe(eventType: EventType, listener: EventListener): () => void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }

    this.listeners.get(eventType)!.add(listener);

    // Return unsubscribe function
    return () => {
      const listeners = this.listeners.get(eventType);
      if (listeners) {
        listeners.delete(listener);
      }
    };
  }

  subscribeOnce(eventType: EventType, listener: EventListener): void {
    const wrappedListener = async (event: Event) => {
      unsubscribe();
      await listener(event);
    };

    const unsubscribe = this.subscribe(eventType, wrappedListener);
  }

  async emit(event: Event): Promise<void> {
    this.recordEvent(event);

    const listeners = this.listeners.get(event.type);
    if (listeners && listeners.size > 0) {
      const promises = Array.from(listeners).map((listener) =>
        Promise.resolve(listener(event)).catch((error) => {
          console.error(`Error in event listener for ${event.type}:`, error);
        })
      );

      await Promise.all(promises);
    }
  }

  private recordEvent(event: Event): void {
    this.eventHistory.push(event);

    // Keep history size manageable
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory = this.eventHistory.slice(-this.maxHistorySize);
    }
  }

  getEventHistory(eventType?: EventType): Event[] {
    if (eventType) {
      return this.eventHistory.filter((e) => e.type === eventType);
    }
    return this.eventHistory;
  }

  getRecentEvents(count: number = 10): Event[] {
    return this.eventHistory.slice(-count);
  }

  clearHistory(): void {
    this.eventHistory = [];
  }

  getListenerCount(eventType: EventType): number {
    return this.listeners.get(eventType)?.size || 0;
  }

  removeAllListeners(eventType?: EventType): void {
    if (eventType) {
      this.listeners.delete(eventType);
    } else {
      this.listeners.clear();
    }
  }
}

// Global event bus instance
export const globalEventBus = new EventBus();
