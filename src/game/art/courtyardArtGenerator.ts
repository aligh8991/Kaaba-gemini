import Phaser from 'phaser';
import { CornerBuildingDef, InteriorStationDef, RoomId } from '../../types/project';

function hash2d(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export class CourtyardArtGenerator {
  /**
   * Generates a WorldBox-style high-density pixel-buffer Mataf courtyard floor
   * using CanvasTexture ImageData with warm marble grain, bevels, and Tawaf rings.
   */
  public static generateCourtyardGround(
    scene: Phaser.Scene,
    worldWidth: number,
    worldHeight: number,
    kaabaCenterX: number,
    kaabaCenterY: number
  ): string {
    const key = 'mp_courtyard_px_v3';
    if (scene.textures.exists(key)) return key;

    const canvasTex = scene.textures.createCanvas(key, worldWidth, worldHeight);
    if (!canvasTex) {
      throw new Error('Failed to create courtyard CanvasTexture');
    }

    const ctx = canvasTex.getContext();
    const imgData = ctx.createImageData(worldWidth, worldHeight);
    const data = imgData.data;

    const slab = 24;
    const rings = [126, 192, 258, 324];

    for (let y = 0; y < worldHeight; y++) {
      const slabY = Math.floor(y / slab);
      const localY = y % slab;
      const dyK = y - kaabaCenterY;

      for (let x = 0; x < worldWidth; x++) {
        const slabX = Math.floor(x / slab);
        const localX = x % slab;
        const parity = (slabX + slabY) % 2 === 0;

        // Base warm cream marble tone
        let r = parity ? 239 : 231;
        let g = parity ? 225 : 213;
        let b = parity ? 201 : 184;

        // Subtle slab edge bevel (top-left warm highlight, bottom-right stone seam)
        if (localX === 0 || localY === 0) {
          r = Math.min(255, r + 11);
          g = Math.min(255, g + 11);
          b = Math.min(255, b + 10);
        } else if (localX === slab - 1 || localY === slab - 1) {
          r = Math.max(0, r - 28);
          g = Math.max(0, g - 28);
          b = Math.max(0, b - 26);
        }

        // Fine pixel-level mineral noise for WorldBox-like tactile texture
        const grain = hash2d(x, y);
        if (grain > 0.72) {
          r = Math.min(255, r + 6);
          g = Math.min(255, g + 6);
          b = Math.min(255, b + 5);
        } else if (grain < 0.22) {
          r = Math.max(0, r - 8);
          g = Math.max(0, g - 8);
          b = Math.max(0, b - 7);
        }

        // Concentric Tawaf guide rings around the Kaaba
        const dxK = x - kaabaCenterX;
        const dist = Math.hypot(dxK, dyK);
        for (const rad of rings) {
          if (Math.abs(dist - rad) < 1.15) {
            const angle = Math.atan2(dyK, dxK);
            const dash = Math.sin(angle * 48) > -0.35;
            if (dash) {
              r = 198;
              g = 154;
              b = 64;
            }
          }
        }

        const idx = (y * worldWidth + x) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    canvasTex.refresh();
    return key;
  }

  /**
   * Generates a multi-thousand-pixel shaded Kaaba texture with Kiswah weave,
   * gold Hizam band, and gold door.
   */
  public static generateKaabaTexture(
    scene: Phaser.Scene,
    width = 128,
    height = 112
  ): string {
    const key = `mp_kaaba_px_${width}x${height}`;
    if (scene.textures.exists(key)) return key;

    const canvasTex = scene.textures.createCanvas(key, width, height);
    if (!canvasTex) {
      throw new Error('Failed to create Kaaba CanvasTexture');
    }

    const ctx = canvasTex.getContext();
    const imgData = ctx.createImageData(width, height);
    const data = imgData.data;

    const bx = 4;
    const by = 4;
    const bw = width - 12;
    const bh = height - 12;
    const bandY = by + Math.floor(bh * 0.24);
    const bandH = 12;

    const doorX = bx + Math.floor(bw * 0.62);
    const doorY = by + Math.floor(bh * 0.48);
    const doorW = 14;
    const doorH = 26;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;

        // Ground shadow (bottom-right)
        if (x >= 8 && y >= 12 && (x < bx || y < by)) {
          data[idx] = 56;
          data[idx + 1] = 44;
          data[idx + 2] = 28;
          data[idx + 3] = 68;
          continue;
        }

        if (x < bx || x >= bx + bw || y < by || y >= by + bh) {
          data[idx + 3] = 0;
          continue;
        }

        // Gold door
        if (x >= doorX && x < doorX + doorW && y >= doorY && y < doorY + doorH) {
          const isFrame =
            x === doorX ||
            x === doorX + doorW - 1 ||
            y === doorY ||
            y === doorY + doorH - 1;
          const isRecess =
            x >= doorX + 2 &&
            x < doorX + doorW - 2 &&
            y >= doorY + 3 &&
            y < doorY + doorH - 3;

          if (isFrame) {
            data[idx] = 250;
            data[idx + 1] = 204;
            data[idx + 2] = 21;
          } else if (isRecess) {
            data[idx] = 234;
            data[idx + 1] = 179;
            data[idx + 2] = 8;
          } else {
            data[idx] = 113;
            data[idx + 1] = 63;
            data[idx + 2] = 18;
          }
          data[idx + 3] = 255;
          continue;
        }

        // Gold Hizam band
        if (y >= bandY && y < bandY + bandH) {
          if (y === bandY) {
            data[idx] = 254;
            data[idx + 1] = 240;
            data[idx + 2] = 138;
          } else if (y === bandY + bandH - 1) {
            data[idx] = 133;
            data[idx + 1] = 77;
            data[idx + 2] = 14;
          } else if (x % 6 < 3 && y >= bandY + 3 && y <= bandY + 8) {
            const bright = (x + y) % 2 === 0;
            data[idx] = bright ? 250 : 161;
            data[idx + 1] = bright ? 204 : 98;
            data[idx + 2] = bright ? 21 : 7;
          } else {
            data[idx] = 212;
            data[idx + 1] = 175;
            data[idx + 2] = 55;
          }
          data[idx + 3] = 255;
          continue;
        }

        // Kiswah weave + directional shading
        let r = 20;
        let g = 23;
        let b = 31;

        const weave = hash2d(x, y);
        if ((x + y * 2) % 4 === 0 || weave > 0.82) {
          r += 14;
          g += 16;
          b += 22;
        } else if ((x * 2 + y) % 7 === 0 || weave < 0.16) {
          r = Math.max(4, r - 11);
          g = Math.max(4, g - 12);
          b = Math.max(6, b - 14);
        }

        // Top & left sunlit rim
        if (y === by || x === bx) {
          r = 92;
          g = 104;
          b = 122;
        } else if (y >= by + bh - 3 || x >= bx + bw - 3) {
          // Bottom & right deep shade
          r = 6;
          g = 7;
          b = 10;
        }

        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    canvasTex.refresh();
    return key;
  }

  /**
   * Generates a multi-pixel shaded corner building with stone trim, roof pattern,
   * arched/stepped facade, and warm threshold doorway.
   */
  public static generateCornerBuildingTexture(
    scene: Phaser.Scene,
    bldg: CornerBuildingDef
  ): string {
    const key = `mp_bldg_px_${bldg.id}_${bldg.w}x${bldg.h}`;
    if (scene.textures.exists(key)) return key;

    const paletteByRoom: Record<
      Exclude<RoomId, 'courtyard'>,
      { wall: [number, number, number]; roof: [number, number, number]; trim: [number, number, number] }
    > = {
      quran_center: { wall: [30, 58, 95], roof: [18, 38, 66], trim: [212, 175, 55] },
      library: { wall: [42, 54, 72], roof: [25, 34, 48], trim: [226, 185, 72] },
      prayer_hall: { wall: [27, 67, 50], roof: [16, 44, 32], trim: [212, 175, 55] },
      history_hall: { wall: [76, 52, 34], roof: [49, 33, 21], trim: [224, 178, 68] }
    };

    const pal =
      paletteByRoom[bldg.roomId as Exclude<RoomId, 'courtyard'>] ?? {
        wall: [30, 41, 59],
        roof: [15, 23, 42],
        trim: [212, 175, 55]
      };

    const canvasTex = scene.textures.createCanvas(key, bldg.w, bldg.h);
    if (!canvasTex) {
      throw new Error('Failed to create building CanvasTexture');
    }

    const ctx = canvasTex.getContext();
    const imgData = ctx.createImageData(bldg.w, bldg.h);
    const data = imgData.data;

    const bodyW = bldg.w - 6;
    const bodyH = bldg.h - 6;
    const doorCenterX = Math.floor(bodyW / 2);
    const doorY = bldg.corner === 'nw' || bldg.corner === 'ne' ? bodyH - 10 : 2;

    for (let y = 0; y < bldg.h; y++) {
      for (let x = 0; x < bldg.w; x++) {
        const idx = (y * bldg.w + x) * 4;

        // Cast shadow
        if (x >= 6 && y >= 6 && (x >= bodyW || y >= bodyH)) {
          data[idx] = 45;
          data[idx + 1] = 36;
          data[idx + 2] = 24;
          data[idx + 3] = 72;
          continue;
        }

        if (x >= bodyW || y >= bodyH) {
          data[idx + 3] = 0;
          continue;
        }

        // Door threshold
        if (
          Math.abs(x - doorCenterX) <= 14 &&
          y >= doorY &&
          y < doorY + 8
        ) {
          data[idx] = 250;
          data[idx + 1] = 204;
          data[idx + 2] = 21;
          data[idx + 3] = 255;
          continue;
        }

        const isOuterBorder = x < 3 || y < 3 || x >= bodyW - 3 || y >= bodyH - 3;
        const isInnerRoof = x >= 12 && y >= 12 && x < bodyW - 12 && y < bodyH - 12;
        const n = hash2d(x, y);

        let [r, g, b] = isInnerRoof ? pal.roof : pal.wall;

        if (isOuterBorder) {
          [r, g, b] = pal.trim;
          if (x < 2 || y < 2) {
            r = Math.min(255, r + 24);
            g = Math.min(255, g + 24);
            b = Math.min(255, b + 20);
          }
        } else {
          // Subtle micro-pixel masonry / roof tiles
          if ((x % 16 === 0 || y % 16 === 0) && isInnerRoof) {
            r = Math.max(0, r - 8);
            g = Math.max(0, g - 8);
            b = Math.max(0, b - 8);
          }
          if (n > 0.78) {
            r = Math.min(255, r + 9);
            g = Math.min(255, g + 9);
            b = Math.min(255, b + 9);
          } else if (n < 0.2) {
            r = Math.max(0, r - 9);
            g = Math.max(0, g - 9);
            b = Math.max(0, b - 9);
          }
        }

        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    canvasTex.refresh();
    return key;
  }

  /**
   * Generates a walkable interior room floor + walls + shelves + station pedestals.
   */
  public static generateInteriorRoomTexture(
    scene: Phaser.Scene,
    roomId: Exclude<RoomId, 'courtyard'>,
    roomW: number,
    roomH: number,
    stations: InteriorStationDef[],
    exitX: number,
    exitY: number
  ): string {
    const key = `mp_room_px_${roomId}_${roomW}x${roomH}`;
    if (scene.textures.exists(key)) return key;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const tile = 24;

    for (let y = 0; y < roomH; y += tile) {
      for (let x = 0; x < roomW; x += tile) {
        const even = (((x / tile) | 0) + ((y / tile) | 0)) % 2 === 0;
        g.fillStyle(even ? 0xebdec8 : 0xe0d1b6, 1);
        g.fillRect(x, y, tile, tile);
        g.fillStyle(0xfaf3e6, 0.65);
        g.fillRect(x, y, tile, 1);
        g.fillRect(x, y, 1, tile);
      }
    }

    const wallT = 48;
    g.fillStyle(0x131c2e, 1);
    g.fillRect(0, 0, roomW, wallT);
    g.fillRect(0, roomH - wallT, roomW, wallT);
    g.fillRect(0, 0, wallT, roomH);
    g.fillRect(roomW - wallT, 0, wallT, roomH);

    g.lineStyle(2, 0xd4af37, 0.9);
    g.strokeRect(wallT, wallT, roomW - wallT * 2, roomH - wallT * 2);

    for (let sx = 96; sx < roomW - 120; sx += 96) {
      g.fillStyle(0x5c3d24, 1);
      g.fillRect(sx, 14, 52, 20);
      g.fillStyle(0xfacc15, 0.8);
      g.fillRect(sx + 2, 16, 48, 2);
    }

    for (const st of stations) {
      g.fillStyle(0x0f172a, 0.94);
      g.fillRoundedRect(st.x - 24, st.y - 18, 48, 36, 6);
      g.lineStyle(2, 0xfacc15, 0.95);
      g.strokeRoundedRect(st.x - 24, st.y - 18, 48, 36, 6);
      g.fillStyle(0xfacc15, 0.92);
      g.fillRect(st.x - 10, st.y - 6, 20, 12);
    }

    g.fillStyle(0xb45309, 0.94);
    g.fillRoundedRect(exitX - 32, exitY - 12, 64, 24, 6);
    g.lineStyle(2, 0xfde047, 0.9);
    g.strokeRoundedRect(exitX - 32, exitY - 12, 64, 24, 6);

    g.generateTexture(key, roomW, roomH);
    g.destroy();
    return key;
  }
}
