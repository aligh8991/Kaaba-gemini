import Phaser from 'phaser';

/**
 * Generates crisp micro-pixel art textures directly in code on offscreen canvas
 * textures—allowing arbitrary pixel footprints and detailed multi-tone pixel work
 * without relying on external PNG assets or rigid single-tile sprites.
 */
export class MicroPixelGenerator {
  public static generateMenuEmblem(scene: Phaser.Scene, key = 'kaaba_micro_emblem'): string {
    if (scene.textures.exists(key)) {
      return key;
    }

    // 96x96 micro-pixel canvas for a detailed three-quarter pixel emblem
    const width = 96;
    const height = 96;
    const tex = scene.textures.createCanvas(key, width, height);
    if (!tex) {
      return key;
    }

    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, width, height);

    const px = (x: number, y: number, w: number, h: number, color: string): void => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
    };

    // Subtle marble plaza base pad (micro-pixels)
    px(14, 66, 68, 20, '#d8d2c5');
    px(16, 68, 64, 16, '#e7e2d8');
    px(18, 70, 60, 12, '#dcd6ca');

    // Inner step border
    px(22, 62, 52, 8, '#cfc8b8');
    px(24, 63, 48, 6, '#e3ddd2');

    // Kaaba cube body (three-quarter view: front-left & front-right faces)
    // Left face (dark obsidian cloth with micro-pixel texture variation)
    px(28, 24, 22, 38, '#14171c');
    for (let y = 26; y < 60; y += 2) {
      for (let x = 29; x < 49; x += 3) {
        const shade = (x + y) % 6 === 0 ? '#1d222b' : '#12151a';
        px(x, y, 1, 1, shade);
      }
    }

    // Right face (slightly lit charcoal-black cloth)
    px(50, 24, 18, 38, '#1b2029');
    for (let y = 26; y < 60; y += 2) {
      for (let x = 51; x < 67; x += 3) {
        const shade = (x * 2 + y) % 7 === 0 ? '#242b37' : '#181d25';
        px(x, y, 1, 1, shade);
      }
    }

    // Top cap / roof hint
    px(30, 20, 36, 5, '#272e3a');
    px(33, 18, 30, 3, '#1e242e');

    // Gold embroidered band (Hizam) across upper-middle section
    px(28, 33, 22, 4, '#c59b27');
    px(28, 34, 22, 2, '#f0cb57');
    px(50, 33, 18, 4, '#b88e1e');
    px(50, 34, 18, 2, '#e3bd48');

    // Micro-pixel gold motif ticks along the band
    for (let x = 30; x < 48; x += 3) {
      px(x, 34, 1, 2, '#fff0b3');
    }
    for (let x = 52; x < 66; x += 3) {
      px(x, 34, 1, 2, '#fff0b3');
    }

    // Door accent on the right face
    px(55, 42, 7, 16, '#8f6b14');
    px(56, 43, 5, 14, '#d9ad36');
    px(57, 45, 3, 10, '#f3ce62');

    // Soft gold outline highlights for crisp separation on mobile screens
    px(28, 24, 22, 1, '#d4af37');
    px(50, 24, 18, 1, '#e6c24c');

    tex.refresh();
    return key;
  }
}
