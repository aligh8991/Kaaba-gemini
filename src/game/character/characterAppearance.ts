import Phaser from 'phaser';

export type CharacterGender = 'male' | 'female';
export type SkinToneId = 'light' | 'olive' | 'tan' | 'brown' | 'deep';
export type HeadwearStyle = 'natural' | 'cap_or_scarf_soft' | 'hood_or_shawl_gold';
export type AttireDetail = 'classic' | 'bordered' | 'layered';

export interface CharacterAppearanceConfig {
  gender: CharacterGender;
  skinTone: SkinToneId;
  headwear: HeadwearStyle;
  attireDetail: AttireDetail;
}

export const DEFAULT_APPEARANCE: CharacterAppearanceConfig = {
  gender: 'male',
  skinTone: 'olive',
  headwear: 'natural',
  attireDetail: 'classic'
};

export const SKIN_TONES: Record<
  SkinToneId,
  { base: string; shadow: string; highlight: string }
> = {
  light: { base: '#f0cbb0', shadow: '#cfa182', highlight: '#fae0cc' },
  olive: { base: '#d9a679', shadow: '#b37e54', highlight: '#ebbf96' },
  tan: { base: '#c28859', shadow: '#9c663c', highlight: '#d9a173' },
  brown: { base: '#96613b', shadow: '#734627', highlight: '#b3784e' },
  deep: { base: '#5c3a24', shadow: '#3d2516', highlight: '#784e33' }
};

export function generateCharacterSprites(
  scene: Phaser.Scene,
  config: CharacterAppearanceConfig,
  prefix = 'player_custom'
): { idleKey: string; walkAKey: string; walkBKey: string } {
  const signature = `${prefix}_${config.gender}_${config.skinTone}_${config.headwear}_${config.attireDetail}`;
  const idleKey = `${signature}_idle`;
  const walkAKey = `${signature}_walkA`;
  const walkBKey = `${signature}_walkB`;

  if (
    scene.textures.exists(idleKey) &&
    scene.textures.exists(walkAKey) &&
    scene.textures.exists(walkBKey)
  ) {
    return { idleKey, walkAKey, walkBKey };
  }

  const drawFrame = (key: string, strideOffset: number, stepPhase: -1 | 0 | 1): void => {
    const w = 24;
    const h = 32;
    const tex = scene.textures.createCanvas(key, w, h);
    if (!tex) return;

    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);

    const px = (x: number, y: number, pw: number, ph: number, color: string): void => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(pw), Math.floor(ph));
    };

    const skin = SKIN_TONES[config.skinTone] ?? SKIN_TONES.olive;

    // Ground shadow
    px(5, 28, 14, 3, 'rgba(11, 19, 32, 0.35)');

    const bobY = stepPhase === 0 ? 0 : -1;

    // Feet / sandals
    const leftFootY = 27 + (stepPhase === -1 ? -1 : 0);
    const rightFootY = 27 + (stepPhase === 1 ? -1 : 0);
    px(8, leftFootY, 3, 2, skin.shadow);
    px(13, rightFootY, 3, 2, skin.shadow);

    // Legs
    px(8, 22 + bobY, 3, 5, skin.base);
    px(13, 22 + bobY, 3, 5, skin.base);

    if (config.gender === 'male') {
      // Two-piece white Ihram pilgrimage attire
      // Upper draped cloth (Rida)
      px(6, 12 + bobY, 12, 8, '#f8fafc');
      px(7, 13 + bobY, 10, 6, '#ffffff');
      px(6, 12 + bobY, 1, 8, '#cbd5e1');
      px(17, 12 + bobY, 1, 8, '#cbd5e1');

      // Lower wrapped cloth (Izar)
      const izW = 12 + Math.abs(strideOffset);
      const izX = 12 - Math.floor(izW / 2);
      px(izX, 20 + bobY, izW, 5, '#f1f5f9');
      px(izX + 1, 20 + bobY, izW - 2, 1, '#cbd5e1');

      if (config.attireDetail === 'bordered') {
        px(izX, 24 + bobY, izW, 1, '#94a3b8');
      } else if (config.attireDetail === 'layered') {
        px(7, 16 + bobY, 10, 1, '#e2e8f0');
        px(izX, 22 + bobY, izW, 1, '#cbd5e1');
      }

      // Arms
      px(5, 13 + bobY + (stepPhase === 1 ? -1 : 0), 2, 7, skin.base);
      px(17, 13 + bobY + (stepPhase === -1 ? -1 : 0), 2, 7, skin.base);

      // Head (male Ihram leaves head uncovered per standard two-piece Ihram look)
      px(8, 4 + bobY, 8, 8, skin.base);
      px(8, 4 + bobY, 2, 8, skin.highlight);
      px(14, 4 + bobY, 2, 8, skin.shadow);

      if (config.headwear === 'natural') {
        px(8, 3 + bobY, 8, 2, '#2a2420');
      } else if (config.headwear === 'cap_or_scarf_soft') {
        px(8, 3 + bobY, 8, 2, '#3b332c');
        px(10, 3 + bobY, 4, 1, '#52473d');
      } else if (config.headwear === 'hood_or_shawl_gold') {
        px(8, 3 + bobY, 8, 2, '#1f1b18');
        px(11, 5 + bobY, 2, 5, '#4a3d31');
      }
    } else {
      // Modest full-body pilgrimage clothing for female character
      const robeW = 14 + Math.abs(strideOffset);
      const robeX = 12 - Math.floor(robeW / 2);

      // Modest full-length outer garment (white design choice)
      px(robeX, 12 + bobY, robeW, 15, '#f8fafc');
      px(robeX + 1, 13 + bobY, robeW - 2, 13, '#ffffff');
      px(robeX, 12 + bobY, 1, 15, '#cbd5e1');
      px(robeX + robeW - 1, 12 + bobY, 1, 15, '#cbd5e1');

      if (config.attireDetail === 'bordered') {
        px(robeX, 25 + bobY, robeW, 2, '#cbd5e1');
      } else if (config.attireDetail === 'layered') {
        px(robeX + 1, 18 + bobY, robeW - 2, 1, '#e2e8f0');
        px(robeX, 25 + bobY, robeW, 2, '#cbd5e1');
      }

      // Face
      px(9, 5 + bobY, 6, 6, skin.base);
      px(9, 5 + bobY, 1, 6, skin.highlight);
      px(14, 5 + bobY, 1, 6, skin.shadow);

      // Modest head covering / hijab & shoulder drape
      const scarfExtra = config.headwear === 'hood_or_shawl_gold' ? 2 : 0;
      px(7 - scarfExtra, 3 + bobY, 10 + scarfExtra * 2, 3, '#f8fafc');
      px(7 - scarfExtra, 5 + bobY, 2 + scarfExtra, 8, '#f1f5f9');
      px(15, 5 + bobY, 2 + scarfExtra, 8, '#e2e8f0');
      if (config.headwear === 'cap_or_scarf_soft') {
        px(8, 3 + bobY, 8, 1, '#e2e8f0');
      } else if (config.headwear === 'hood_or_shawl_gold') {
        px(7 - scarfExtra, 12 + bobY, 10 + scarfExtra * 2, 1, '#d4af37');
      }
    }

    // Subtle eyes
    px(10, 8 + bobY, 1, 1, '#1e293b');
    px(13, 8 + bobY, 1, 1, '#1e293b');

    tex.refresh();
  };

  drawFrame(idleKey, 0, 0);
  drawFrame(walkAKey, 2, -1);
  drawFrame(walkBKey, 2, 1);

  return { idleKey, walkAKey, walkBKey };
}
