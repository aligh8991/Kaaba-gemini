import Phaser from 'phaser';
import { getStrings, LocaleCode } from '../../i18n/strings';
import { EventBus, GameEvents } from '../events/EventBus';

export class WorldPlaceholderScene extends Phaser.Scene {
  constructor() {
    super({ key: 'WorldPlaceholderScene' });
  }

  public create(): void {
    const { width, height } = this.scale;
    const locale = (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';
    const strings = getStrings(locale);

    this.cameras.main.setBackgroundColor('#0f1b2d');

    this.add
      .image(width / 2, height * 0.38, 'kaaba_micro_emblem')
      .setScale(2)
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.56, strings.placeholderNotice, {
        fontSize: '15px',
        color: '#f8fafc',
        align: 'center',
        wordWrap: { width: width - 56 }
      })
      .setOrigin(0.5);

    const btnW = 140;
    const btnH = 44;
    const btnX = (width - btnW) / 2;
    const btnY = height * 0.7;

    const bg = this.add.graphics();
    bg.fillStyle(0x1e314d, 1);
    bg.fillRoundedRect(btnX, btnY, btnW, btnH, 10);
    bg.lineStyle(1, 0xd4af37, 0.6);
    bg.strokeRoundedRect(btnX, btnY, btnW, btnH, 10);

    this.add
      .text(btnX + btnW / 2, btnY + btnH / 2, strings.backToMenu, {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#e5c158'
      })
      .setOrigin(0.5);

    const hit = this.add
      .zone(btnX + btnW / 2, btnY + btnH / 2, btnW, btnH)
      .setInteractive({ useHandCursor: true });

    hit.on('pointerup', () => {
      EventBus.emit(GameEvents.RETURN_MENU);
      this.scene.start('MenuScene');
    });
  }
}
