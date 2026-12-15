import Phaser from 'phaser';
import { WorldLayoutData } from '../map/worldLayout';

/**
 * Generates high-detail micro-pixel textures procedurally in code so structures,
 * marble plazas, colonnades, columns, and the Kaaba are rendered with thousands
 * of micro-pixels without rigid single-tile limitations or external PNG assets.
 */
export class CourtyardArtGenerator {
  public static generateCourtyardGround(
    scene: Phaser.Scene,
    layout: WorldLayoutData,
    key = 'micro_courtyard_ground'
  ): string {
    if (scene.textures.exists(key)) return key;

    const { worldWidth, worldHeight } = layout;
    const tex = scene.textures.createCanvas(key, worldWidth, worldHeight);
    if (!tex) return key;

    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;

    const px = (x: number, y: number, w: number, h: number, color: string): void => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
    };

    // Outer sandstone / plaza surround
    px(0, 0, worldWidth, worldHeight, '#d7d0c2');

    // Fine micro-pixel marble tile grid across the courtyard
    const slabSize = 24;
    for (let y = 0; y < worldHeight; y += slabSize) {
      for (let x = 0; x < worldWidth; x += slabSize) {
        const checker = ((x / slabSize) + (y / slabSize)) % 2 === 0;
        const baseColor = checker ? '#ebe6dc' : '#e2dcd0';
        px(x, y, slabSize, slabSize, baseColor);

        // Micro-pixel marble veining and subtle grain
        const hash = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
        if (hash > 0.62) {
          px(x + 4, y + 6, 8, 1, '#d6cfc2');
          px(x + 10, y + 7, 5, 1, '#f4f0e8');
        } else if (hash < 0.25) {
          px(x + 13, y + 14, 1, 6, '#dad3c6');
        }

        // Subtle joint lines
        px(x, y, slabSize, 1, '#cfc8ba');
        px(x, y, 1, slabSize, '#cfc8ba');
      }
    }

    // Concentric subtle path rings around the Kaaba courtyard
    const centerX = layout.kaabaBounds.x + layout.kaabaBounds.w / 2;
    const centerY = layout.kaabaBounds.y + layout.kaabaBounds.h / 2;

    const rings = [170, 250, 330];
    rings.forEach((radius, idx) => {
      const steps = Math.floor(radius * 2.2);
      for (let i = 0; i < steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        const rx = Math.round(centerX + Math.cos(angle) * radius);
        const ry = Math.round(centerY + Math.sin(angle) * radius);
        px(rx, ry, 2, 2, idx === 0 ? '#c8b88a' : '#d2c8b2');
      }
    });

    tex.refresh();
    return key;
  }

  public static generateKaabaTexture(
    scene: Phaser.Scene,
    width = 128,
    height = 120,
    key = 'micro_kaaba_structure'
  ): string {
    if (scene.textures.exists(key)) return key;

    const tex = scene.textures.createCanvas(key, width, height);
    if (!tex) return key;

    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, width, height);

    const px = (x: number, y: number, w: number, h: number, color: string): void => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
    };

    // Marble plinth / Shadirwan base
    px(8, 96, 112, 20, '#dfd9cd');
    px(12, 92, 104, 6, '#ece7dd');
    px(8, 114, 112, 3, '#b8b0a0');

    // Left face (obsidian Kiswah fabric with dense micro-pixel weave)
    for (let y = 24; y < 92; y++) {
      for (let x = 18; x < 66; x++) {
        const weave = (x + y * 2) % 5 === 0 ? '#1c212b' : (x * 3 + y) % 9 === 0 ? '#181d25' : '#111419';
        px(x, y, 1, 1, weave);
      }
    }

    // Right face (slightly lighter charcoal-black Kiswah weave)
    for (let y = 24; y < 92; y++) {
      for (let x = 66; x < 110; x++) {
        const weave = (x * 2 + y) % 5 === 0 ? '#252c38' : (x + y * 3) % 8 === 0 ? '#1f2530' : '#171b22';
        px(x, y, 1, 1, weave);
      }
    }

    // Roof cap & parapet trim
    px(20, 18, 88, 7, '#2a3240');
    px(24, 15, 80, 4, '#343e4f');

    // Gold embroidered Hizam band across upper wall
    px(18, 40, 48, 7, '#b58c1d');
    px(18, 41, 48, 5, '#e6be45');
    px(18, 42, 48, 2, '#fff0ad');

    px(66, 40, 44, 7, '#a88118');
    px(66, 41, 44, 5, '#d9b23b');
    px(66, 42, 44, 2, '#f9e596');

    // Micro-pixel calligraphic gold motifs along the band
    for (let x = 22; x < 63; x += 4) {
      px(x, 42, 2, 3, '#8f6b10');
      px(x + 1, 42, 1, 1, '#fff8cf');
    }
    for (let x = 69; x < 107; x += 4) {
      px(x, 42, 2, 3, '#85630e');
      px(x + 1, 42, 1, 1, '#fff8cf');
    }

    // Door frame & gold panels on front-right face
    px(76, 56, 16, 36, '#7a590e');
    px(77, 57, 14, 34, '#cfa432');
    px(79, 59, 10, 30, '#f0ca59');
    px(81, 62, 6, 10, '#d8af38');
    px(81, 75, 6, 10, '#d8af38');

    // Crisp micro-pixel edge highlights
    px(18, 24, 48, 1, '#d4af37');
    px(66, 24, 44, 1, '#e8c550');
    px(65, 24, 2, 68, '#e2be49');

    tex.refresh();
    return key;
  }

  public static generateStructureTexture(
    scene: Phaser.Scene,
    width: number,
    height: number,
    kind: 'arcade' | 'column' | 'structure',
    key: string
  ): string {
    if (scene.textures.exists(key)) return key;

    const tex = scene.textures.createCanvas(key, width, height);
    if (!tex) return key;

    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, width, height);

    const px = (x: number, y: number, w: number, h: number, color: string): void => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
    };

    if (kind === 'column') {
      px(2, 26, width - 4, height - 26, '#c8c0b0');
      px(4, 6, width - 8, height - 10, '#e6e0d4');
      px(6, 8, Math.max(2, Math.floor((width - 12) * 0.45)), height - 14, '#f3efe6');
      px(3, 4, width - 6, 4, '#d4af37');
      return key;
    }

    // Multi-thousand micro-pixel architectural facade (arcade or pavilion)
    px(0, 8, width, height - 8, '#bfb6a4');
    px(2, 2, width - 4, height - 6, '#e8e2d5');

    // Upper cornice & warm stone trim
    px(2, 2, width - 4, 8, '#d5ccb9');
    px(2, 9, width - 4, 2, '#c8b88a');

    // Repeating arched colonnade bays along facade
    const bayStep = 36;
    for (let bx = 10; bx + 18 < width - 8; bx += bayStep) {
      const archTop = 16;
      const archH = Math.max(18, height - 28);
      // Recessed shaded archway
      px(bx, archTop + 6, 18, archH - 6, '#5c6675');
      px(bx + 2, archTop + 3, 14, 5, '#5c6675');
      px(bx + 5, archTop + 1, 8, 3, '#5c6675');
      // Subtle arch highlight
      px(bx - 1, archTop + 5, 1, archH - 5, '#f5f1e8');
      px(bx + 18, archTop + 5, 1, archH - 5, '#b8b0a0');
    }

    // Micro-pixel stone masonry stipple
    for (let y = 12; y < height - 6; y += 6) {
      for (let x = 6; x < width - 6; x += 12) {
        if ((x + y) % 18 === 0) {
          px(x, y, 3, 1, '#d6cfc0');
        }
      }
    }

    tex.refresh();
    return key;
  }

  public static generatePlayerTexture(
    scene: Phaser.Scene,
    key = 'micro_player_prototype'
  ): string {
    if (scene.textures.exists(key)) return key;

    const w = 24;
    const h = 32;
    const tex = scene.textures.createCanvas(key, w, h);
    if (!tex) return key;

    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);

    const px = (x: number, y: number, pw: number, ph: number, color: string): void => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(pw), Math.floor(ph));
    };

    // Soft ground shadow
    px(5, 27, 14, 4, 'rgba(11, 19, 32, 0.35)');

    // Head
    px(8, 4, 8, 8, '#d29b6f');
    px(8, 3, 8, 2, '#231f20');

    // Simple Ihram-inspired white garment silhouette
    px(6, 12, 12, 10, '#f8fafc');
    px(7, 22, 10, 6, '#eef2f6');
    px(6, 12, 1, 16, '#cbd5e1');
    px(17, 12, 1, 16, '#cbd5e1');

    tex.refresh();
    return key;
  }
}
