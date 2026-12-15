import Phaser from 'phaser';
import { applyDocumentLocale, LocaleCode } from '../../i18n/strings';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public create(): void {
    const initialLocale: LocaleCode =
      (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';
    this.game.registry.set('locale', initialLocale);
    applyDocumentLocale(initialLocale);

    this.scene.start('PreloadScene');
  }
}
