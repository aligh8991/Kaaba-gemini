import Phaser from 'phaser';
import {
  AttireDetailId,
  CharacterAppearanceConfig,
  HeadwearId,
  PilgrimGender,
  SkinToneId
} from '../../types/project';

export interface GeneratedCharacterSpriteKeys {
  idleKey: string;
  walkAKey: string;
  walkBKey: string;
}

export const DEFAULT_APPEARANCE: CharacterAppearanceConfig = {
  gender: 'male',
  skinTone: 'olive',
  headwear: 'natural',
  attireDetail: 'classic'
};

const SKIN_HEX: Record<SkinToneId, number> = {
  light: 0xf4ccb0,
  olive: 0xe0ac7b,
  tan: 0xc68652,
  brown: 0x8d5524,
  deep: 0x5c3618
};

export const SKIN_CSS_SWATCH: Record<SkinToneId, string> = {
  light: '#f4ccb0',
  olive: '#e0ac7b',
  tan: '#c68652',
  brown: '#8d5524',
  deep: '#5c3618'
};

function drawCharacterFrame(
  scene: Phaser.Scene,
  key: string,
  config: CharacterAppearanceConfig,
  pose: 'idle' | 'walkA' | 'walkB'
): void {
  if (scene.textures.exists(key)) return;

  const w = 24;
  const h = 32;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const skin = SKIN_HEX[config.skinTone];

  // Ground shadow
  g.fillStyle(0x1e1810, 0.28);
  g.fillEllipse(12, 29, 14, 5);

  const bobY = pose === 'idle' ? 0 : -1;

  // Feet / sandals
  const leftFootX = pose === 'walkA' ? 7 : pose === 'walkB' ? 10 : 8;
  const rightFootX = pose === 'walkA' ? 13 : pose === 'walkB' ? 11 : 12;
  const footY = 26 + bobY;

  g.fillStyle(0x3b2f2f, 1);
  g.fillRect(leftFootX, footY, 3, 2);
  g.fillRect(rightFootX, footY, 3, 2);

  // Body / garment
  if (config.gender === 'male') {
    g.fillStyle(0xf8fafc, 1);
    g.fillRect(7, 15 + bobY, 10, 11);
    g.fillStyle(0xe2e8f0, 1);
    g.fillRect(15, 15 + bobY, 2, 11);

    if (config.attireDetail === 'bordered') {
      g.fillStyle(0xd4af37, 0.9);
      g.fillRect(7, 24 + bobY, 10, 2);
    } else if (config.attireDetail === 'layered') {
      g.fillStyle(0xffffff, 1);
      g.fillRect(6, 15 + bobY, 12, 6);
      g.fillStyle(0xcbd5e1, 1);
      g.fillRect(6, 20 + bobY, 12, 1);
    }
  } else {
    g.fillStyle(0xf1f5f9, 1);
    g.fillRect(6, 15 + bobY, 12, 11);
    g.fillStyle(0xcbd5e1, 1);
    g.fillRect(16, 15 + bobY, 2, 11);

    if (config.attireDetail === 'bordered') {
      g.fillStyle(0xd4af37, 0.9);
      g.fillRect(6, 24 + bobY, 12, 2);
    } else if (config.attireDetail === 'layered') {
      g.fillStyle(0xe2e8f0, 1);
      g.fillRect(5, 15 + bobY, 14, 7);
    }
  }

  // Arms
  const leftArmY = pose === 'walkA' ? 15 + bobY : 16 + bobY;
  const rightArmY = pose === 'walkB' ? 15 + bobY : 16 + bobY;
  g.fillStyle(skin, 1);
  g.fillRect(5, leftArmY, 2, 6);
  g.fillRect(17, rightArmY, 2, 6);

  // Head
  g.fillStyle(skin, 1);
  g.fillRect(8, 6 + bobY, 8, 8);
  // Subtle eye pixels
  g.fillStyle(0x0f172a, 1);
  g.fillRect(10, 9 + bobY, 1, 2);
  g.fillRect(14, 9 + bobY, 1, 2);

  // Headwear / covering
  if (config.gender === 'female') {
    const scarfColor =
      config.headwear === 'hood_or_shawl_gold'
        ? 0xfef08a
        : config.headwear === 'cap_or_scarf_soft'
          ? 0xe2e8f0
          : 0xf8fafc;
    g.fillStyle(scarfColor, 1);
    g.fillRect(7, 4 + bobY, 10, 4);
    g.fillRect(6, 7 + bobY, 2, 8);
    g.fillRect(16, 7 + bobY, 2, 8);
  } else {
    if (config.headwear === 'cap_or_scarf_soft') {
      g.fillStyle(0xe2e8f0, 1);
      g.fillRect(8, 4 + bobY, 8, 3);
    } else if (config.headwear === 'hood_or_shawl_gold') {
      g.fillStyle(0xeab308, 1);
      g.fillRect(7, 4 + bobY, 10, 3);
    } else {
      g.fillStyle(0x1e293b, 1);
      g.fillRect(8, 5 + bobY, 8, 2);
    }
  }

  g.generateTexture(key, w, h);
  g.destroy();
}

export function generateCharacterSprites(
  scene: Phaser.Scene,
  config: CharacterAppearanceConfig,
  prefix: string
): GeneratedCharacterSpriteKeys {
  const sig = `${config.gender}_${config.skinTone}_${config.headwear}_${config.attireDetail}`;
  const idleKey = `${prefix}_${sig}_idle`;
  const walkAKey = `${prefix}_${sig}_walkA`;
  const walkBKey = `${prefix}_${sig}_walkB`;

  drawCharacterFrame(scene, idleKey, config, 'idle');
  drawCharacterFrame(scene, walkAKey, config, 'walkA');
  drawCharacterFrame(scene, walkBKey, config, 'walkB');

  return { idleKey, walkAKey, walkBKey };
}

export const SKIN_OPTIONS: SkinToneId[] = ['light', 'olive', 'tan', 'brown', 'deep'];
export const HEADWEAR_OPTIONS: Array<{ id: HeadwearId; labelEn: string; labelAr: string }> = [
  { id: 'natural', labelEn: 'Natural', labelAr: 'طبيعي' },
  { id: 'cap_or_scarf_soft', labelEn: 'Soft', labelAr: 'ناعم' },
  { id: 'hood_or_shawl_gold', labelEn: 'Gold Trim', labelAr: 'حافة ذهبية' }
];
export const ATTIRE_OPTIONS: Array<{ id: AttireDetailId; labelEn: string; labelAr: string }> = [
  { id: 'classic', labelEn: 'Classic', labelAr: 'كلاسيكي' },
  { id: 'bordered', labelEn: 'Bordered', labelAr: 'مطرز' },
  { id: 'layered', labelEn: 'Layered', labelAr: 'متعدد الطبقات' }
];
export const GENDER_OPTIONS: PilgrimGender[] = ['male', 'female'];
