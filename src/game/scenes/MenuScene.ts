import Phaser from 'phaser';
import { applyDocumentLocale, getStrings, LocaleCode } from '../../i18n/strings';
import { EventBus, GameEvents } from '../events/EventBus';

export class MenuScene extends Phaser.Scene {
  private titleText?: Phaser.GameObjects.Text;
  private subtitleText?: Phaser.GameObjects.Text;
  private enterLabel?: Phaser.GameObjects.Text;
  private langLabel?: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'MenuScene' });
  }

  public create(): void {
    const locale = this.getCurrentLocale();
    applyDocumentLocale(locale);
    this.buildMenu(locale);

    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    });
  }

  private getCurrentLocale(): LocaleCode {
    return (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';
  }

  private handleResize(): void {
    const locale = this.getCurrentLocale();
    this.children.removeAll(true);
    this.buildMenu(locale);
  }

  private buildMenu(locale: LocaleCode): void {
    const { width, height } = this.scale;
    const strings = getStrings(locale);
    const isRtl = locale === 'ar';

    this.cameras.main.setBackgroundColor('#0b1320');

    // Subtle decorative frame
    const panelW = Math.min(440, width - 36);
    const panelH = Math.min(760, height - 36);
    const panelX = (width - panelW) / 2;
    const panelY = (height - panelH) / 2;

    const frame = this.add.graphics();
    frame.fillStyle(0x132033, 0.92);
    frame.fillRoundedRect(panelX, panelY, panelW, panelH, 20);
    frame.lineStyle(1.5, 0xd4af37, 0.35);
    frame.strokeRoundedRect(panelX, panelY, panelW, panelH, 20);

    // Language toggle button (top corner)
    const langBtnW = 112;
    const langBtnH = 40;
    const langBtnX = isRtl ? panelX + 20 : panelX + panelW - langBtnW - 20;
    const langBtnY = panelY + 20;

    const langBg = this.add.graphics();
    langBg.fillStyle(0x1e314d, 1);
    langBg.fillRoundedRect(langBtnX, langBtnY, langBtnW, langBtnH, 10);
    langBg.lineStyle(1, 0xd4af37, 0.5);
    langBg.strokeRoundedRect(langBtnX, langBtnY, langBtnW, langBtnH, 10);

    this.langLabel = this.add
      .text(langBtnX + langBtnW / 2, langBtnY + langBtnH / 2, strings.languageButton, {
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#f8fafc'
      })
      .setOrigin(0.5);

    const langHit = this.add
      .zone(langBtnX + langBtnW / 2, langBtnY + langBtnH / 2, langBtnW, langBtnH)
      .setInteractive({ useHandCursor: true });

    langHit.on('pointerup', () => {
      const nextLocale: LocaleCode = locale === 'en' ? 'ar' : 'en';
      this.game.registry.set('locale', nextLocale);
      applyDocumentLocale(nextLocale);
      EventBus.emitLocaleChanged(nextLocale);
      this.handleResize();
    });

    // Code-generated micro-pixel emblem
    const emblemScale = Math.max(2, Math.floor(Math.min(panelW, panelH) / 190));
    const emblem = this.add
      .image(width / 2, panelY + panelH * 0.34, 'kaaba_micro_emblem')
      .setScale(emblemScale);
    emblem.setOrigin(0.5);

    // Title & subtitle
    this.titleText = this.add
      .text(width / 2, panelY + panelH * 0.56, strings.appTitle, {
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#e5c158',
        align: 'center',
        wordWrap: { width: panelW - 40 }
      })
      .setOrigin(0.5);

    this.subtitleText = this.add
      .text(width / 2, panelY + panelH * 0.63, strings.subtitle, {
        fontSize: '15px',
        color: '#cbd5e1',
        align: 'center',
        wordWrap: { width: panelW - 48 }
      })
      .setOrigin(0.5);

    // Primary enter button (large mobile-friendly touch target)
    const ctaW = Math.min(280, panelW - 56);
    const ctaH = 52;
    const ctaX = (width - ctaW) / 2;
    const ctaY = panelY + panelH * 0.76;

    const ctaBg = this.add.graphics();
    ctaBg.fillStyle(0xd4af37, 1);
    ctaBg.fillRoundedRect(ctaX, ctaY, ctaW, ctaH, 12);

    this.enterLabel = this.add
      .text(ctaX + ctaW / 2, ctaY + ctaH / 2, strings.enterWorld, {
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#0b1320'
      })
      .setOrigin(0.5);

    const ctaHit = this.add
      .zone(ctaX + ctaW / 2, ctaY + ctaH / 2, ctaW, ctaH)
      .setInteractive({ useHandCursor: true });

    ctaHit.on('pointerup', () => {
      EventBus.emit(GameEvents.START_WORLD);
      this.scene.start('WorldPlaceholderScene');
    });
  }
}
