import {
  ActivePanelId,
  CharacterAppearanceConfig,
  LocaleCode,
  WorldInteractionRecord
} from '../../types/project';

type EventHandler<T = unknown> = (payload: T) => void;

export const GameEvents = {
  LOCALE_CHANGED: 'locale:changed',
  APPEARANCE_CHANGED: 'appearance:changed',
  START_WORLD: 'world:start',
  RETURN_MENU: 'world:return_menu',
  NEARBY_INTERACTION_CHANGED: 'world:nearby_interaction',
  INTERACTION_ACTIVATED: 'world:interaction_activated',
  PANEL_REQUESTED: 'ui:panel_requested',
  PANEL_CLOSED: 'ui:panel_closed',
  TOGGLE_DAY_NIGHT: 'world:toggle_day_night'
} as const;

export interface PayloadMap {
  [GameEvents.LOCALE_CHANGED]: LocaleCode;
  [GameEvents.APPEARANCE_CHANGED]: CharacterAppearanceConfig;
  [GameEvents.START_WORLD]: undefined;
  [GameEvents.RETURN_MENU]: undefined;
  [GameEvents.NEARBY_INTERACTION_CHANGED]: WorldInteractionRecord | null;
  [GameEvents.INTERACTION_ACTIVATED]: WorldInteractionRecord;
  [GameEvents.PANEL_REQUESTED]: ActivePanelId;
  [GameEvents.PANEL_CLOSED]: undefined;
  [GameEvents.TOGGLE_DAY_NIGHT]: undefined;
}

class TypedEventBus {
  private listeners = new Map<string, Set<EventHandler<any>>>();

  public on<K extends keyof PayloadMap>(
    event: K,
    handler: EventHandler<PayloadMap[K]>
  ): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler);
    return () => this.off(event, handler);
  }

  public off<K extends keyof PayloadMap>(
    event: K,
    handler: EventHandler<PayloadMap[K]>
  ): void {
    this.listeners.get(event)?.delete(handler);
  }

  public emit<K extends keyof PayloadMap>(
    event: K,
    ...args: PayloadMap[K] extends undefined ? [] : [PayloadMap[K]]
  ): void {
    const payload = args[0];
    this.listeners.get(event)?.forEach((handler) => handler(payload));
  }
}

export const EventBus = new TypedEventBus();
