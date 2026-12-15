import Phaser from 'phaser';
import { applyDocumentLocale, getStrings, LocaleCode } from '../../i18n/strings';
import {
  AttireDetail,
  CharacterAppearanceConfig,
  DEFAULT_APPEARANCE,
  generateCharacterSprites,
  HeadwearStyle,
  SKIN_TONES,
  SkinToneId
} from '../character/characterAppearance';
import { EventBus, GameEvents } from '../events/EventBus';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  public create(): void {
    if (!this.game.registry.get('appearance')) {
      this.game.registry.set('appearance', { ...DEFAULT_APPEARANCE });
    }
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

  private getAppearance(): CharacterAppearanceConfig {
    return (
      (this.game.registry.get('appearance') as CharacterAppearanceConfig | undefined) ?? {
        ...DEFAULT_APPEARANCE
      }
    );
  }

  private updateAppearance(partial: Partial<CharacterAppearanceConfig>): void {
    const next: CharacterAppearanceConfig = { ...this.getAppearance(), ...partial };
    this.game.registry.set('appearance', next);
    this.handleResize();
  }

  private handleResize(): void {
    const locale = this.getCurrentLocale();
    this.children.removeAll(true);
    this.buildMenu(locale);
  }

  private buildMenu(locale: LocaleCode): void {
    const { width, height } = this.scale;
    const strings = getStrings(locale);
    const appearance = this.getAppearance();
    const isRtl = locale === 'ar';

    this.cameras.main.setBackgroundColor('#0b1320');

    const panelW = Math.min(460, width - 28);
    const panelH = Math.min(880, height - 28);
    const panelX = (width - panelW) / 2;
    const panelY = (height - panelH) / 2;

    const frame = this.add.graphics();
    frame.fillStyle(0x132033, 0.94);
    frame.fillRoundedRect(panelX, panelY, panelW, panelH, 18);
    frame.lineStyle(1.5, 0xd4af37, 0.35);
    frame.strokeRoundedRect(panelX, panelY, panelW, panelH, 18);

    // Language toggle button
    const langBtnW = 104;
    const langBtnH = 36;
    const langBtnX = isRtl ? panelX + 16 : panelX + panelW - langBtnW - 16;
    const langBtnY = panelY + 14;

    const langBg = this.add.graphics();
    langBg.fillStyle(0x1e314d, 1);
    langBg.fillRoundedRect(langBtnX, langBtnY, langBtnW, langBtnH, 8);
    langBg.lineStyle(1, 0xd4af37, 0.5);
    langBg.strokeRoundedRect(langBtnX, langBtnY, langBtnW, langBtnH, 8);

    this.add
      .text(langBtnX + langBtnW / 2, langBtnY + langBtnH / 2, strings.languageButton, {
        fontSize: '13px',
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

    // Title
    this.add
      .text(width / 2, panelY + 64, strings.appTitle, {
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#e5c158',
        align: 'center'
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, panelY + 90, strings.subtitle, {
        fontSize: '13px',
        color: '#cbd5e1',
        align: 'center'
      })
      .setOrigin(0.5);

    // Character preview box
    const previewY = panelY + 150;
    const sprites = generateCharacterSprites(this, appearance, 'preview');
    const previewSprite = this.add
      .sprite(width / 2, previewY, sprites.idleKey)
      .setScale(3)
      .setOrigin(0.5, 0.65);

    let animStep = 0;
    const frames = [sprites.idleKey, sprites.walkAKey, sprites.idleKey, sprites.walkBKey];
    this.time.addEvent({
      delay: 220,
      loop: true,
      callback: () => {
        animStep = (animStep + 1) % frames.length;
        previewSprite.setTexture(frames[animStep]);
      }
    });

    // Customization rows
    let rowY = panelY + 215;
    const rowGap = 54;

    // 1. Gender
    this.add
      .text(width / 2, rowY - 12, strings.genderLabel, {
        fontSize: '12px',
        color: '#94a3b8'
      })
      .setOrigin(0.5);

    this.createOptionButtons(width / 2, rowY + 8, [
      {
        label: strings.maleLabel,
        active: appearance.gender === 'male',
        onClick: () => this.updateAppearance({ gender: 'male' })
      },
      {
        label: strings.femaleLabel,
        active: appearance.gender === 'female',
        onClick: () => this.updateAppearance({ gender: 'female' })
      }
    ]);
    rowY += rowGap;

    // 2. Skin Tone
    this.add
      .text(width / 2, rowY - 12, strings.skinLabel, {
        fontSize: '12px',
        color: '#94a3b8'
      })
      .setOrigin(0.5);

    const skinIds: SkinToneId[] = ['light', 'olive', 'tan', 'brown', 'deep'];
    const swatchGap = 44;
    const startSwatchX = width / 2 - ((skinIds.length - 1) * swatchGap) / 2;
    skinIds.forEach((sid, idx) => {
      const sx = startSwatchX + idx * swatchGap;
      const sy = rowY + 8;
      const isSelected = appearance.skinTone === sid;
      const hexNum = Number.parseInt(SKIN_TONES[sid].base.replace('#', ''), 16);

      const g = this.add.graphics();
      g.fillStyle(hexNum, 1);
      g.fillCircle(sx, sy, 13);
      if (isSelected) {
        g.lineStyle(2.5, 0xe5c158, 1);
        g.strokeCircle(sx, sy, 16);
      }

      const hit = this.add.zone(sx, sy, 32, 32).setInteractive({ useHandCursor: true });
      hit.on('pointerup', () => this.updateAppearance({ skinTone: sid }));
    });
    rowY += rowGap;

    // 3. Headwear / Cover style
    this.add
      .text(width / 2, rowY - 12, strings.headwearLabel, {
        fontSize: '12px',
        color: '#94a3b8'
      })
      .setOrigin(0.5);

    const headwearOptions: Array<{ id: HeadwearStyle; label: string }> = [
      { id: 'natural', label: locale === 'ar' ? 'طبيعي' : 'Natural' },
      { id: 'cap_or_scarf_soft', label: locale === 'ar' ? 'ناعم' : 'Soft' },
      { id: 'hood_or_shawl_gold', label: locale === 'ar' ? 'مطرز' : 'Trimmed' }
    ];
    this.createOptionButtons(
      width / 2,
      rowY + 8,
      headwearOptions.map((opt) => ({
        label: opt.label,
        active: appearance.headwear === opt.id,
        onClick: () => this.updateAppearance({ headwear: opt.id })
      })),
      92
    );
    rowY += rowGap;

    // 4. Attire detail style
    this.add
      .text(width / 2, rowY - 12, strings.attireLabel, {
        fontSize: '12px',
        color: '#94a3b8'
      })
      .setOrigin(0.5);

    const attireOptions: Array<{ id: AttireDetail; label: string }> = [
      { id: 'classic', label: locale === 'ar' ? 'كلاسيكي' : 'Classic' },
      { id: 'bordered', label: locale === 'ar' ? 'بحافة' : 'Bordered' },
      { id: 'layered', label: locale === 'ar' ? 'بطيات' : 'Layered' }
    ];
    this.createOptionButtons(
      width / 2,
      rowY + 8,
      attireOptions.map((opt) => ({
        label: opt.label,
        active: appearance.attireDetail === opt.id,
        onClick: () => this.updateAppearance({ attireDetail: opt.id })
      })),
      92
    );

    // Primary enter button
    const ctaW = Math.min(280, panelW - 48);
    const ctaH = 48;
    const ctaX = (width - ctaW) / 2;
    const ctaY = panelY + panelH - 68;

    const ctaBg = this.add.graphics();
    ctaBg.fillStyle(0xd4af37, 1);
    ctaBg.fillRoundedRect(ctaX, ctaY, ctaW, ctaH, 12);

    this.add
      .text(ctaX + ctaW / 2, ctaY + ctaH / 2, strings.enterWorld, {
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#0b1320'
      })
      .setOrigin(0.5);

    const ctaHit = this.add
      .zone(ctaX + ctaW / 2, ctaY + ctaH / 2, ctaW, ctaH)
      .setInteractive({ useHandCursor: true });

    ctaHit.on('pointerup', () => {
      EventBus.emit(GameEvents.START_WORLD);
      this.scene.start('WorldScene');
    });
  }

  private createOptionButtons(
    centerX: number,
    y: number,
    items: Array<{ label: string; active: boolean; onClick: () => void }>,
    btnW = 144
  ): void {
    const gap = 8;
    const totalW = items.length * btnW + (items.length - 1) * gap;
    const startX = centerX - totalW / 2;
    const btnH = 32;

    items.forEach((item, idx) => {
      const bx = startX + idx * (btnW + gap);
      const bg = this.add.graphics();
      bg.fillStyle(item.active ? 0xd4af37 : 0x1e314d, item.active ? 0.95 : 0.85);
      bg.fillRoundedRect(bx, y - btnH / 2, btnW, btnH, 8);
      if (!item.active) {
        bg.lineStyle(1, 0xd4af37, 0.35);
        bg.strokeRoundedRect(bx, y - btnH / 2, btnW, btnH, 8);
      }

      this.add
        .text(bx + btnW / 2, y, item.label, {
          fontSize: '12px',
          fontStyle: 'bold',
          color: item.active ? '#0b1320' : '#f8fafc'
        })
        .setOrigin(0.5);

      const hit = this.add.zone(bx + btnW / 2, y, btnW, btnH).setInteractive({ useHandCursor: true });
      hit.on('pointerup', item.onClick);
    });
  }
}
