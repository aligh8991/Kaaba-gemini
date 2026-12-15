import Phaser from 'phaser';
import { BootScene } from '../scenes/BootScene';
import { PreloadScene } from '../scenes/PreloadScene';
import { MenuScene } from '../scenes/MenuScene';
import { WorldPlaceholderScene } from '../scenes/WorldPlaceholderScene';
import { WorldScene } from '../scenes/WorldScene';

export const PORTRAIT_BASE_WIDTH = 540;
export const PORTRAIT_BASE_HEIGHT = 960;

export function createGameConfig(parentId = 'game-container'): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent: parentId,
    width: PORTRAIT_BASE_WIDTH,
    height: PORTRAIT_BASE_HEIGHT,
    backgroundColor: '#0b1320',
    pixelArt: true,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [BootScene, PreloadScene, MenuScene, WorldScene, WorldPlaceholderScene]
  };
}
