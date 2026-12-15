import {
  ActiveOverlayId,
  CharacterAppearanceConfig,
  EducationalModuleId,
  LocaleCode,
  NearbyPromptState
} from '../../types/project';

type EventHandler<T = unknown> = (payload: T) => void;

export const GameEvents = {
  LOCALE_CHANGED: 'locale:changed',
  APPEARANCE_CHANGED: 'appearance:changed',
  RETURN_MENU: 'world:return_menu',
  NEARBY_PROMPT_CHANGED: 'world:nearby_prompt',
  ACTIVATE_PROMPT: 'world:activate_prompt',
  OPEN_MODULE: 'ui:open_module',
  PANEL_REQUESTED: 'ui:panel_requested',
  TOGGLE_DAY_NIGHT: 'world:toggle_day_night'
} as const;

export interface PayloadMap {
  [GameEvents.LOCALE_CHANGED]: LocaleCode;
  [GameEvents.APPEARANCE_CHANGED]: CharacterAppearanceConfig;
  [GameEvents.RETURN_MENU]: undefined;
  [GameEvents.NEARBY_PROMPT_CHANGED]: NearbyPromptState | null;
  [GameEvents.ACTIVATE_PROMPT]: undefined;
  [GameEvents.OPEN_MODULE]: EducationalModuleId;
  [GameEvents.PANEL_REQUESTED]: ActiveOverlayId;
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
