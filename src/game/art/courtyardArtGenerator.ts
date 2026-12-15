import Phaser from 'phaser';
import { WorldLayoutData } from '../map/worldLayout';

export class CourtyardArtGenerator {
  /**
   * Generates a high-detail micro-pixel marble floor texture for the courtyard.
   */
  public static generateCourtyardGround(
    scene: Phaser.Scene,
    layout: WorldLayoutData
  ): string {
    const key = 'micropixel_courtyard_ground';
    if (scene.textures.exists(key)) return key;

    const w = layout.worldWidth;
    const h = layout.worldHeight;
    const g = scene.make.graphics({ x: 0, y: 0 }, false);

    // Base warm marble tone
    g.fillStyle(0xe7d8c1, 1);
    g.fillRect(0, 0, w, h);

    // Fine 4x4 micro-pixel slab grid with bevel highlights & subtle grain
    const slab = 24;
    for (let y = 0; y < h; y += slab) {
      for (let x = 0; x < w; x += slab) {
        const idx = ((x / slab) | 0) + ((y / slab) | 0);
        const shade = idx % 2 === 0 ? 0xeadbc4 : 0xdfd0b7;
        g.fillStyle(shade, 1);
        g.fillRect(x, y, slab, slab);

        // Top & left subtle highlight line
        g.fillStyle(0xf5ecdc, 0.7);
        g.fillRect(x, y, slab, 1);
        g.fillRect(x, y, 1, slab);

        // Bottom & right grout shadow line
        g.fillStyle(0xbba88c, 0.65);
        g.fillRect(x, y + slab - 1, slab, 1);
        g.fillRect(x + slab - 1, y, 1, slab);
      }
    }

    // Fine micro-pixel mineral speckles across the courtyard
    for (let i = 0; i < 4200; i++) {
      const px = (i * 73) % w;
      const py = (i * 137 + ((i / 17) | 0) * 19) % h;
      const isDark = i % 3 === 0;
      g.fillStyle(isDark ? 0xb5a184 : 0xf7efe2, isDark ? 0.28 : 0.35);
      g.fillRect(px, py, 1, 1);
    }

    // Circumambulation (Tawaf) subtle gold/stone guide arcs around Kaaba
    const cx = Math.floor(w / 2);
    const cy = 432;
    for (const radius of [128, 192, 256]) {
      const steps = radius * 6;
      for (let s = 0; s < steps; s++) {
        if (s % 4 === 0) continue;
        const angle = (s / steps) * Math.PI * 2;
        const rx = Math.round(cx + Math.cos(angle) * radius);
        const ry = Math.round(cy + Math.sin(angle) * radius);
        if (rx >= 0 && rx < w && ry >= 0 && ry < h) {
          g.fillStyle(0xc8a252, 0.55);
          g.fillRect(rx, ry, 1, 1);
        }
      }
    }

    g.generateTexture(key, w, h);
    g.destroy();
    return key;
  }

  /**
   * Generates a multi-thousand-pixel shaded Kaaba texture with Kiswah weave,
   * gold Hizam band, door detail, and directional shading.
   */
  public static generateKaabaTexture(
    scene: Phaser.Scene,
    width = 128,
    height = 112
  ): string {
    const key = `micropixel_kaaba_${width}x${height}`;
    if (scene.textures.exists(key)) return key;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);

    // Ground cast shadow (bottom-right)
    g.fillStyle(0x1e1810, 0.35);
    g.fillRect(8, 12, width - 6, height - 8);

    // Main Kiswah dark body (rich obsidian/charcoal with micro-weave)
    const bodyX = 4;
    const bodyY = 4;
    const bodyW = width - 12;
    const bodyH = height - 12;

    g.fillStyle(0x14171f, 1);
    g.fillRect(bodyX, bodyY, bodyW, bodyH);

    // Micro-pixel textile weave & directional light/shadow
    for (let y = bodyY; y < bodyY + bodyH; y++) {
      for (let x = bodyX; x < bodyX + bodyW; x++) {
        // Subtle woven fabric pattern
        if ((x + y * 2) % 4 === 0) {
          g.fillStyle(0x1f2430, 0.65);
          g.fillRect(x, y, 1, 1);
        } else if ((x * 2 + y) % 7 === 0) {
          g.fillStyle(0x0b0d12, 0.55);
          g.fillRect(x, y, 1, 1);
        }

        // Top & left rim highlight (sunlit edge)
        if (y === bodyY || x === bodyX) {
          g.fillStyle(0x4b5563, 0.65);
          g.fillRect(x, y, 1, 1);
        }

        // Bottom & right shading
        if (y >= bodyY + bodyH - 3 || x >= bodyX + bodyW - 3) {
          g.fillStyle(0x050608, 0.7);
          g.fillRect(x, y, 1, 1);
        }
      }
    }

    // Gold Hizam (embroidered band) with shading and micro-motifs
    const bandY = bodyY + Math.floor(bodyH * 0.25);
    const bandH = 12;
    g.fillStyle(0xd4af37, 1);
    g.fillRect(bodyX, bandY, bodyW, bandH);

    for (let y = bandY; y < bandY + bandH; y++) {
      for (let x = bodyX; x < bodyX + bodyW; x++) {
        if (y === bandY) {
          g.fillStyle(0xfef08a, 0.9);
          g.fillRect(x, y, 1, 1);
        } else if (y === bandY + bandH - 1) {
          g.fillStyle(0x854d0e, 0.9);
          g.fillRect(x, y, 1, 1);
        } else if (x % 6 < 3 && y >= bandY + 3 && y <= bandY + 8) {
          // Micro calligraphic/geometric gold motif
          g.fillStyle(y % 2 === 0 ? 0xfde047 : 0xa16207, 0.85);
          g.fillRect(x, y, 1, 1);
        }
      }
    }

    // Gold door detail on front-right face
    const doorX = bodyX + Math.floor(bodyW * 0.62);
    const doorY = bodyY + Math.floor(bodyH * 0.48);
    const doorW = 14;
    const doorH = 26;
    g.fillStyle(0xeab308, 1);
    g.fillRect(doorX, doorY, doorW, doorH);
    g.fillStyle(0x713f12, 0.85);
    g.fillRect(doorX + 1, doorY + 1, doorW - 2, doorH - 2);
    g.fillStyle(0xfacc15, 0.95);
    g.fillRect(doorX + 3, doorY + 4, doorW - 6, doorH - 7);

    g.generateTexture(key, width, height);
    g.destroy();
    return key;
  }

  /**
   * Generates micro-pixel textures for columns, arcade walls, and station markers.
   */
  public static generateStructureTexture(
    scene: Phaser.Scene,
    width: number,
    height: number,
    kind: 'column' | 'arcade_wall' | 'station_marker',
    key: string
  ): string {
    if (scene.textures.exists(key)) return key;
    const g = scene.make.graphics({ x: 0, y: 0 }, false);

    if (kind === 'column') {
      // Cast shadow
      g.fillStyle(0x000000, 0.25);
      g.fillRect(3, 3, width - 2, height - 2);

      // Shaded marble column
      g.fillStyle(0xd8c7ad, 1);
      g.fillRect(0, 0, width - 2, height - 2);
      g.fillStyle(0xf5ede0, 0.85);
      g.fillRect(0, 0, Math.max(2, Math.floor(width * 0.3)), height - 2);
      g.fillStyle(0x8c7a62, 0.75);
      g.fillRect(width - 4, 0, 2, height - 2);
    } else if (kind === 'arcade_wall') {
      g.fillStyle(0x1c2838, 1);
      g.fillRect(0, 0, width, height);

      for (let y = 0; y < height; y += 2) {
        for (let x = 0; x < width; x += 2) {
          const v = ((x + y * 3) % 11 === 0) ? 0x2c3e55 : 0x16202d;
          g.fillStyle(v, 0.7);
          g.fillRect(x, y, 2, 2);
        }
      }

      // Gold trim border along inner edge
      g.fillStyle(0xd4af37, 0.55);
      g.fillRect(0, height - 3, width, 3);
    } else {
      // Micro-pixel station medallion
      const cx = Math.floor(width / 2);
      const cy = Math.floor(height / 2);
      const r = Math.min(cx, cy) - 2;
      g.fillStyle(0x0f172a, 0.9);
      g.fillCircle(cx, cy, r);
      g.lineStyle(2, 0xfacc15, 0.95);
      g.strokeCircle(cx, cy, r);
      g.fillStyle(0xfacc15, 0.9);
      g.fillRect(cx - 3, cy - 3, 6, 6);
    }

    g.generateTexture(key, width, height);
    g.destroy();
    return key;
  }
}
