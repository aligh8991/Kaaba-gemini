import Phaser from 'phaser';
import {
  CharacterAppearanceConfig,
  SkinToneId
} from '../../types/project';

export const DEFAULT_APPEARANCE: CharacterAppearanceConfig = {
  gender: 'male',
  skinTone: 'olive',
  headwear: 'natural',
  attireDetail: 'classic'
};

const SKIN_COLORS: Record<SkinToneId, number> = {
  light: 0xf3d2b3,
  olive: 0xd9a87c,
  tan: 0xc28b5e,
  brown: 0x8d5b38,
  deep: 0x563520
};

export interface GeneratedCharacterSpriteKeys {
  idleKey: string;
  walkAKey: string;
  walkBKey: string;
}

export function generateCharacterSprites(
  scene: Phaser.Scene,
  config: CharacterAppearanceConfig,
  prefix: string
): GeneratedCharacterSpriteKeys {
  const idleKey = `${prefix}_idle`;
  const walkAKey = `${prefix}_walkA`;
  const walkBKey = `${prefix}_walkB`;

  const frames: Array<{ key: string; leftLegDy: number; rightLegDy: number }> = [
    { key: idleKey, leftLegDy: 0, rightLegDy: 0 },
    { key: walkAKey, leftLegDy: -2, rightLegDy: 1 },
    { key: walkBKey, leftLegDy: 1, rightLegDy: -2 }
  ];

  const skin = SKIN_COLORS[config.skinTone];
  const garmentPrimary = config.gender === 'male' ? 0xf8fafc : 0xf1f5f9;
  const garmentAccent =
    config.attireDetail === 'bordered'
      ? 0xd4af37
      : config.attireDetail === 'layered'
        ? 0xe2e8f0
        : 0xcbd5e1;

  for (const frame of frames) {
    if (scene.textures.exists(frame.key)) continue;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);

    // Shadow
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(12, 27, 14, 5);

    // Feet / legs
    g.fillStyle(skin, 1);
    g.fillRect(8, 21 + frame.leftLegDy, 3, 5);
    g.fillRect(13, 21 + frame.rightLegDy, 3, 5);

    // Garment body
    g.fillStyle(garmentPrimary, 1);
    g.fillRect(7, 11, 10, 11);

    if (config.attireDetail === 'bordered' || config.attireDetail === 'layered') {
      g.fillStyle(garmentAccent, 1);
      g.fillRect(7, 15, 10, 2);
    }

    // Head
    g.fillStyle(skin, 1);
    g.fillRect(8, 4, 8, 7);

    // Modest headwear / cover options
    if (config.headwear === 'cap_or_scarf_soft') {
      g.fillStyle(config.gender === 'female' ? 0xf8fafc : 0xe2e8f0, 1);
      g.fillRect(7, 3, 10, config.gender === 'female' ? 9 : 4);
    } else if (config.headwear === 'hood_or_shawl_gold') {
      g.fillStyle(0xf8fafc, 1);
      g.fillRect(7, 3, 10, config.gender === 'female' ? 11 : 4);
      g.fillStyle(0xd4af37, 1);
      g.fillRect(7, 3, 10, 2);
    }

    g.generateTexture(frame.key, 24, 30);
    g.destroy();
  }

  return { idleKey, walkAKey, walkBKey };
}
