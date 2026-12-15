// src/game/phaserBridge.ts
import Phaser from 'phaser';
import {
  CharacterAppearanceConfig,
  LocaleCode
} from '../types/project';
import { DEFAULT_APPEARANCE } from './character/characterAppearance';
import { WorldScene } from './scenes/WorldScene';

export class KaabaGameController {
  private game: Phaser.Game | null = null;

  public mount(
    container: HTMLElement,
    initialLocale: LocaleCode,
    initialAppearance: CharacterAppearanceConfig = DEFAULT_APPEARANCE
  ): void {
    if (this.game) return;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: container,
      backgroundColor: '#0b1320',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      render: {
        pixelArt: true,
        antialias: false,
        roundPixels: true
      },
      scene: [WorldScene]
    };

    this.game = new Phaser.Game(config);
    this.game.registry.set('locale', initialLocale);
    this.game.registry.set('appearance', initialAppearance);
  }

  public setLocale(locale: LocaleCode): void {
    this.game?.registry.set('locale', locale);
    const world = this.game?.scene.getScene('WorldScene') as WorldScene | undefined;
    if (world && world.scene.isActive()) {
      world.scene.restart();
    }
  }

  public setAppearance(appearance: CharacterAppearanceConfig): void {
    this.game?.registry.set('appearance', appearance);
    const world = this.game?.scene.getScene('WorldScene') as WorldScene | undefined;
    if (world && world.scene.isActive()) {
      world.scene.restart();
    }
  }

  public getWorldScene(): WorldScene | undefined {
    return this.game?.scene.getScene('WorldScene') as WorldScene | undefined;
  }

  public destroy(): void {
    if (this.game) {
      this.game.destroy(true);
      this.game = null;
    }
  }
}
