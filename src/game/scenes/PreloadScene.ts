import Phaser from 'phaser';
import { getStrings, LocaleCode } from '../../i18n/strings';
import { MicroPixelGenerator } from '../art/microPixelGenerator';

export class PreloadScene extends Phaser.Scene {
  private statusText?: Phaser.GameObjects.Text;
  private barFill?: Phaser.GameObjects.Graphics;

  constructor() {
    super({ key: 'PreloadScene' });
  }

  public create(): void {
    const { width, height } = this.scale;
    const locale = (this.game.registry.get('locale') as LocaleCode) ?? 'en';
    const strings = getStrings(locale);

    this.cameras.main.setBackgroundColor('#0b1320');

    const title = this.add
      .text(width / 2, height * 0.38, strings.appTitle, {
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#e5c158',
        align: 'center'
      })
      .setOrigin(0.5);

    this.statusText = this.add
      .text(width / 2, height * 0.5, strings.loading, {
        fontSize: '15px',
        color: '#cbd5e1',
        align: 'center',
        wordWrap: { width: width - 64 }
      })
      .setOrigin(0.5);

    const barWidth = Math.min(320, width - 80);
    const barHeight = 14;
    const barX = (width - barWidth) / 2;
    const barY = height * 0.57;

    const barFrame = this.add.graphics();
    barFrame.lineStyle(2, 0xd4af37, 0.7);
    barFrame.strokeRoundedRect(barX, barY, barWidth, barHeight, 6);

    this.barFill = this.add.graphics();
    this.drawProgress(0.35, barX, barY, barWidth, barHeight);

    // Generate initial code-drawn micro-pixel art
    MicroPixelGenerator.generateMenuEmblem(this);

    this.time.delayedCall(250, () => {
      this.drawProgress(0.8, barX, barY, barWidth, barHeight);
    });

    this.time.delayedCall(550, () => {
      this.drawProgress(1, barX, barY, barWidth, barHeight);
      title.setAlpha(1);
      this.scene.start('MenuScene');
    });
  }

  private drawProgress(
    ratio: number,
    x: number,
    y: number,
    w: number,
    h: number
  ): void {
    if (!this.barFill) return;
    this.barFill.clear();
    this.barFill.fillStyle(0xd4af37, 1);
    const innerW = Math.max(4, (w - 6) * Phaser.Math.Clamp(ratio, 0, 1));
    this.barFill.fillRoundedRect(x + 3, y + 3, innerW, h - 6, 4);
  }
}
