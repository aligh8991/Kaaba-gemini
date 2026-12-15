import Phaser from 'phaser';
import { LocaleCode } from '../../i18n/strings';

export const GameEvents = {
  LOCALE_CHANGED: 'locale:changed',
  START_WORLD: 'world:start',
  RETURN_MENU: 'menu:return'
} as const;

class TypedEventBus extends Phaser.Events.EventEmitter {
  public emitLocaleChanged(locale: LocaleCode): void {
    this.emit(GameEvents.LOCALE_CHANGED, locale);
  }
}

export const EventBus = new TypedEventBus();
