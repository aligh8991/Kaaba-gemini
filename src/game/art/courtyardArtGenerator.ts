import Phaser from 'phaser';
import { CornerBuildingDef, InteriorStationDef, RoomId } from '../../types/project';

function hash2d(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

type RGB = [number, number, number];

function clampRgb(r: number, g: number, b: number): RGB {
  return [
    Math.max(0, Math.min(255, Math.round(r))),
    Math.max(0, Math.min(255, Math.round(g))),
    Math.max(0, Math.min(255, Math.round(b)))
  ];
}

export class CourtyardArtGenerator {
  /**
   * Generates a crisp pixel-buffer Mataf courtyard floor using clustered marble
   * shading, top-left warm highlights, cool-shifted bottom-right mortar seams,
   * a subtle perimeter border, concentric Tawaf rings, and Black Stone line.
   */
  public static generateCourtyardGround(
    scene: Phaser.Scene,
    worldWidth: number,
    worldHeight: number,
    kaabaCenterX: number,
    kaabaCenterY: number,
    kaabaW = 128,
    kaabaH = 112
  ): string {
    const key = 'mp_courtyard_px_v7';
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
    const blackStoneX = kaabaCenterX + Math.floor(kaabaW / 2) - 10;
    const blackStoneY = kaabaCenterY + Math.floor(kaabaH / 2) - 10;

    for (let y = 0; y < worldHeight; y++) {
      const slabY = Math.floor(y / slab);
      const localY = y % slab;
      const dyK = y - kaabaCenterY;

      for (let x = 0; x < worldWidth; x++) {
        const slabX = Math.floor(x / slab);
        const localX = x % slab;
        const parity = (slabX + slabY) % 2 === 0;

        const nearPerimeter =
          x < 142 || x > worldWidth - 142 || y < 142 || y > worldHeight - 142;

        // Hue-shifted warm cream marble ramp
        let [r, g, b]: RGB = nearPerimeter
          ? parity
            ? [226, 206, 174]
            : [216, 194, 160]
          : parity
            ? [242, 228, 202]
            : [232, 215, 187];

        // Clustered 4x4 pixel veining (no single-pixel speckled noise)
        const vein = hash2d(x >> 2, y >> 2);
        if (vein > 0.86) {
          [r, g, b] = clampRgb(r + 6, g + 5, b + 3);
        } else if (vein < 0.14) {
          // Slightly cooler-taupe hue shift in stone veining
          [r, g, b] = clampRgb(r - 7, g - 8, b - 6);
        }

        // Top-left warm sunlit bevel vs bottom-right cool-shifted mortar seam
        if (localX === 0 || localY === 0) {
          [r, g, b] = clampRgb(r + 10, g + 9, b + 6);
        } else if (localX === slab - 1 || localY === slab - 1) {
          [r, g, b] = clampRgb(r - 24, g - 25, b - 20);
        }

        // Tawaf start alignment line radiating from Black Stone corner
        const vx = x - blackStoneX;
        const vy = y - blackStoneY;
        const diagDist = Math.hypot(vx, vy);
        if (
          vx > 0 &&
          vy > 0 &&
          diagDist > 12 &&
          diagDist < 340 &&
          Math.abs(vx - vy) < 1.35
        ) {
          [r, g, b] = [184, 134, 34];
        }

        // Concentric Tawaf path rings
        const dxK = x - kaabaCenterX;
        const dist = Math.hypot(dxK, dyK);
        for (const rad of rings) {
          if (Math.abs(dist - rad) < 1.1) {
            const angle = Math.atan2(dyK, dxK);
            if (Math.sin(angle * 48) > -0.35) {
              [r, g, b] = [196, 150, 58];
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
   * Generates a shaded pixel-art Kaaba with top-left warm/cool-rim highlights,
   * hue-shifted deep indigo-black Kiswah weave (no pillow shading), gold Hizam
   * calligraphy band, gold door, and Black Stone corner detail.
   */
  public static generateKaabaTexture(
    scene: Phaser.Scene,
    width = 128,
    height = 112
  ): string {
    const key = `mp_kaaba_px_v7_${width}x${height}`;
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

    const bsX = bx + bw - 5;
    const bsY = by + bh - 12;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;

        // Grounded cast shadow toward bottom-right
        if (x >= 8 && y >= 12 && (x < bx || y < by)) {
          data[idx] = 48;
          data[idx + 1] = 39;
          data[idx + 2] = 34;
          data[idx + 3] = 74;
          continue;
        }

        if (x < bx || x >= bx + bw || y < by || y >= by + bh) {
          data[idx + 3] = 0;
          continue;
        }

        // Black Stone (al-Hajar al-Aswad) with silver trim
        if (x >= bsX && x < bsX + 4 && y >= bsY && y < bsY + 7) {
          const isRim = x === bsX + 3 || y === bsY || y === bsY + 6;
          data[idx] = isRim ? 216 : 26;
          data[idx + 1] = isRim ? 220 : 28;
          data[idx + 2] = isRim ? 228 : 38;
          data[idx + 3] = 255;
          continue;
        }

        // Gold Door with recessed panels & directional bevel
        if (x >= doorX && x < doorX + doorW && y >= doorY && y < doorY + doorH) {
          const isLitEdge = x === doorX || y === doorY;
          const isShadeEdge = x === doorX + doorW - 1 || y === doorY + doorH - 1;
          const isRecess =
            x >= doorX + 2 &&
            x < doorX + doorW - 2 &&
            y >= doorY + 3 &&
            y < doorY + doorH - 3;

          if (isLitEdge) {
            data[idx] = 254;
            data[idx + 1] = 240;
            data[idx + 2] = 138;
          } else if (isShadeEdge) {
            data[idx] = 133;
            data[idx + 1] = 77;
            data[idx + 2] = 14;
          } else if (isRecess) {
            data[idx] = 234;
            data[idx + 1] = 179;
            data[idx + 2] = 8;
          } else {
            data[idx] = 161;
            data[idx + 1] = 98;
            data[idx + 2] = 7;
          }
          data[idx + 3] = 255;
          continue;
        }

        // Gold Hizam band with directional top highlight & bottom bronze shadow
        if (y >= bandY && y < bandY + bandH) {
          if (y === bandY || y === bandY + 1) {
            data[idx] = 254;
            data[idx + 1] = 240;
            data[idx + 2] = 138;
          } else if (y >= bandY + bandH - 2) {
            data[idx] = 120;
            data[idx + 1] = 68;
            data[idx + 2] = 12;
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

        // Directional Kiswah shading (lit top/left faces vs deeper indigo-black shadow sides)
        const lightFactor =
          ((x - bx) / Math.max(1, bw)) * 0.45 + ((y - by) / Math.max(1, bh)) * 0.55;
        let [r, g, b]: RGB =
          lightFactor < 0.55 ? [24, 28, 40] : [13, 15, 24];

        // Clustered 2x2 Kiswah brocade weave
        const weave = hash2d(x >> 1, y >> 1);
        if (weave > 0.8) {
          [r, g, b] = clampRgb(r + 12, g + 14, b + 20);
        } else if (weave < 0.18) {
          [r, g, b] = clampRgb(r - 7, g - 7, b - 6);
        }

        // Selective tonal outlines: lit rim on top/left, deep shadow rim on bottom/right
        if (y === by || x === bx) {
          [r, g, b] = [108, 120, 142];
        } else if (y >= by + bh - 2 || x >= bx + bw - 2) {
          [r, g, b] = [5, 6, 11];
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
   * Generates Hijr Ismail (Hatim) marble enclosure with top-left light highlight,
   * cool-shifted shadow edge, gold inlay, and grounded base shadow.
   */
  public static generateHijrIsmailTexture(
    scene: Phaser.Scene,
    width = 22,
    height = 84
  ): string {
    const key = `mp_hijr_px_v7_${width}x${height}`;
    if (scene.textures.exists(key)) return key;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const w = width - 3;
    const h = height - 3;

    // Grounded bottom-right shadow
    g.fillStyle(0x362a1d, 0.34);
    g.fillRoundedRect(3, 4, w, h, 9);

    // Shaded marble body
    g.fillStyle(0xe7dcc7, 1);
    g.fillRoundedRect(0, 0, w, h, 9);

    // Top-left sunlit marble highlight
    g.fillStyle(0xfaf5eb, 1);
    g.fillRoundedRect(1, 1, w - 3, h - 3, 8);

    // Bottom-right shadow edge
    g.lineStyle(2, 0xa8926d, 1);
    g.strokeRoundedRect(1, 1, w - 2, h - 2, 8);

    // Gold decorative inlay band
    g.fillStyle(0xd4af37, 1);
    g.fillRect(Math.floor(w / 2) - 1, 9, 2, h - 18);

    g.generateTexture(key, width, height);
    g.destroy();
    return key;
  }

  /**
   * Generates Maqam Ibrahim enclosed structure with directional brass/gold
   * shading and grounded shadow.
   */
  public static generateMaqamIbrahimTexture(
    scene: Phaser.Scene,
    width = 24,
    height = 26
  ): string {
    const key = `mp_maqam_px_v7_${width}x${height}`;
    if (scene.textures.exists(key)) return key;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const w = width - 3;
    const h = height - 3;

    g.fillStyle(0x362a1d, 0.36);
    g.fillRoundedRect(3, 3, w, h, 4);

    g.fillStyle(0x1b3329, 1);
    g.fillRoundedRect(0, 0, w, h, 4);

    // Top-left highlight & bottom-right border
    g.fillStyle(0x2a4d3e, 1);
    g.fillRect(2, 2, w - 5, h - 5);

    g.lineStyle(2, 0xfacc15, 1);
    g.strokeRoundedRect(1, 1, w - 2, h - 2, 3);

    g.fillStyle(0xfef08a, 1);
    g.fillRect(6, 6, w - 12, h - 12);

    g.generateTexture(key, width, height);
    g.destroy();
    return key;
  }

  /**
   * Generates a 2.5D-shaded pixel building with directional top-left light,
   * hue-shifted shadow facets, clustered roof/stone texture, arched doorway,
   * lit windows, entrance steps, and grounded shadow.
   */
  public static generateCornerBuildingTexture(
    scene: Phaser.Scene,
    bldg: CornerBuildingDef
  ): string {
    const key = `mp_bldg_25d_v7_${bldg.id}_${bldg.w}x${bldg.h}`;
    if (scene.textures.exists(key)) return key;

    const themeByRoom: Record<
      Exclude<RoomId, 'courtyard'>,
      {
        roofLit: RGB;
        roofShade: RGB;
        facadeLit: RGB;
        facadeShade: RGB;
        trimLit: RGB;
        trimShade: RGB;
      }
    > = {
      quran_center: {
        roofLit: [44, 88, 140],
        roofShade: [22, 46, 82],
        facadeLit: [240, 227, 200],
        facadeShade: [204, 187, 158],
        trimLit: [250, 214, 92],
        trimShade: [168, 128, 34]
      },
      library: {
        roofLit: [68, 90, 118],
        roofShade: [34, 46, 66],
        facadeLit: [242, 230, 206],
        facadeShade: [206, 190, 162],
        trimLit: [252, 216, 96],
        trimShade: [172, 132, 36]
      },
      prayer_hall: {
        roofLit: [46, 104, 78],
        roofShade: [22, 54, 42],
        facadeLit: [238, 226, 200],
        facadeShade: [202, 186, 158],
        trimLit: [250, 214, 92],
        trimShade: [168, 128, 34]
      },
      history_hall: {
        roofLit: [124, 82, 50],
        roofShade: [66, 41, 26],
        facadeLit: [242, 225, 196],
        facadeShade: [206, 185, 154],
        trimLit: [252, 214, 92],
        trimShade: [174, 130, 34]
      }
    };

    const theme =
      themeByRoom[bldg.roomId as Exclude<RoomId, 'courtyard'>] ?? {
        roofLit: [56, 76, 108],
        roofShade: [28, 38, 58],
        facadeLit: [240, 227, 200],
        facadeShade: [204, 187, 158],
        trimLit: [250, 214, 92],
        trimShade: [168, 128, 34]
      };

    const canvasTex = scene.textures.createCanvas(key, bldg.w, bldg.h);
    if (!canvasTex) {
      throw new Error('Failed to create building CanvasTexture');
    }

    const ctx = canvasTex.getContext();
    const imgData = ctx.createImageData(bldg.w, bldg.h);
    const data = imgData.data;

    const bodyW = bldg.w - 8;
    const bodyH = bldg.h - 10;
    const roofH = Math.floor(bodyH * 0.56);
    const facadeTop = roofH;
    const facadeBottom = bodyH;
    const doorCenterX = Math.floor(bodyW / 2);

    for (let y = 0; y < bldg.h; y++) {
      for (let x = 0; x < bldg.w; x++) {
        const idx = (y * bldg.w + x) * 4;

        // Grounded bottom-right shadow
        if (x >= 8 && y >= 10 && (x >= bodyW || y >= bodyH)) {
          data[idx] = 46;
          data[idx + 1] = 37;
          data[idx + 2] = 28;
          data[idx + 3] = 74;
          continue;
        }

        if (x >= bodyW || y >= bodyH) {
          data[idx + 3] = 0;
          continue;
        }

        // Front entrance steps
        if (y >= facadeBottom - 6 && Math.abs(x - doorCenterX) <= 18) {
          const isLowerStep = y >= facadeBottom - 3;
          data[idx] = isLowerStep ? 204 : 242;
          data[idx + 1] = isLowerStep ? 188 : 229;
          data[idx + 2] = isLowerStep ? 162 : 204;
          data[idx + 3] = 255;
          continue;
        }

        // Front 2.5D stone facade wall
        if (y >= facadeTop) {
          const isRightSide = x > bodyW * 0.65;
          let [r, g, b] = isRightSide ? theme.facadeShade : theme.facadeLit;

          if (y === facadeTop || (y - facadeTop) % 10 === 0) {
            [r, g, b] = clampRgb(r - 24, g - 25, b - 20);
          }

          // Arched doorway in center
          const dxDoor = Math.abs(x - doorCenterX);
          const dyDoor = y - (facadeTop + 8);
          if (dxDoor <= 10 && y >= facadeTop + 8 && y < facadeBottom - 6) {
            const isArchTop =
              y < facadeTop + 14 && dxDoor * dxDoor + dyDoor * dyDoor > 88;
            if (!isArchTop) {
              if (dxDoor >= 8 || y === facadeTop + 8) {
                [r, g, b] = x <= doorCenterX ? theme.trimLit : theme.trimShade;
              } else {
                r = 34;
                g = 24;
                b = 18;
              }
            }
          } else {
            // Side arched windows
            for (const wx of [doorCenterX - 44, doorCenterX + 44]) {
              if (
                wx > 12 &&
                wx < bodyW - 12 &&
                Math.abs(x - wx) <= 6 &&
                y >= facadeTop + 11 &&
                y < facadeBottom - 12
              ) {
                if (Math.abs(x - wx) === 6 || y === facadeTop + 11) {
                  [r, g, b] = theme.trimLit;
                } else {
                  r = 250;
                  g = 204;
                  b = 68;
                }
              }
            }
          }

          const cluster = hash2d(x >> 1, y >> 1);
          if (cluster > 0.82) {
            [r, g, b] = clampRgb(r + 5, g + 4, b + 3);
          }

          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = 255;
          continue;
        }

        // Upper 2.5D roof with directional shading & selective trim
        const isLitRim = x < 3 || y < 3;
        const isShadeRim = x >= bodyW - 3 || y === roofH - 1;
        let [r, g, b] = y < roofH * 0.62 ? theme.roofLit : theme.roofShade;

        if (isLitRim) {
          [r, g, b] = theme.trimLit;
        } else if (isShadeRim) {
          [r, g, b] = theme.trimShade;
        } else {
          if (x % 12 === 0 || y % 8 === 0) {
            [r, g, b] = clampRgb(r - 9, g - 10, b - 8);
          }
          const cluster = hash2d(x >> 1, y >> 1);
          if (cluster > 0.8) {
            [r, g, b] = clampRgb(r + 7, g + 6, b + 5);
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
   * Generates a crisp pixel-RPG interior room with solid opaque woven carpets,
   * thick 2.5D walls with front molding/trim, clear aisles, and grounded props.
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
    const key = `mp_room_rpg_v7_${roomId}_${roomW}x${roomH}`;
    if (scene.textures.exists(key)) return key;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const tile = 24;

    for (let y = 0; y < roomH; y += tile) {
      for (let x = 0; x < roomW; x += tile) {
        const even = (((x / tile) | 0) + ((y / tile) | 0)) % 2 === 0;
        g.fillStyle(even ? 0xeadbc2 : 0xdecba9, 1);
        g.fillRect(x, y, tile, tile);
        g.fillStyle(0xf8f0e0, 1);
        g.fillRect(x, y, tile, 1);
        g.fillRect(x, y, 1, tile);
        g.fillStyle(0xb9a382, 1);
        g.fillRect(x, y + tile - 1, tile, 1);
      }
    }

    const rugPalette: Record<
      Exclude<RoomId, 'courtyard'>,
      { base: number; border: number; accent: number }
    > = {
      quran_center: { base: 0x1d426e, border: 0xd4af37, accent: 0xfacc15 },
      library: { base: 0x6b2c29, border: 0xd9a441, accent: 0xfde68a },
      prayer_hall: { base: 0x184e38, border: 0xd4af37, accent: 0xfacc15 },
      history_hall: { base: 0x56381e, border: 0xe0a938, accent: 0xfef08a }
    };
    const rp = rugPalette[roomId];

    const rugX = 216;
    const rugY = 120;
    const rugW = roomW - 432;
    const rugH = roomH - 216;

    g.fillStyle(0x2c2214, 1);
    g.fillRect(rugX + 3, rugY + 3, rugW, rugH);

    g.fillStyle(rp.base, 1);
    g.fillRect(rugX, rugY, rugW, rugH);

    g.lineStyle(3, rp.border, 1);
    g.strokeRect(rugX + 2, rugY + 2, rugW - 4, rugH - 4);
    g.lineStyle(1, rp.accent, 1);
    g.strokeRect(rugX + 10, rugY + 10, rugW - 20, rugH - 20);

    const midX = Math.floor(rugX + rugW / 2);
    const midY = Math.floor(rugY + rugH / 2);
    g.fillStyle(rp.border, 1);
    g.fillRect(midX - 18, midY - 6, 36, 12);
    g.fillStyle(rp.accent, 1);
    g.fillRect(midX - 8, midY - 3, 16, 6);

    const wallT = 48;
    g.fillStyle(0x111a2b, 1);
    g.fillRect(0, 0, wallT, roomH);
    g.fillRect(roomW - wallT, 0, wallT, roomH);
    g.fillRect(0, roomH - wallT, roomW, wallT);

    g.fillStyle(0x0c1322, 1);
    g.fillRect(0, 0, roomW, 20);
    g.fillStyle(0x1b2942, 1);
    g.fillRect(0, 20, roomW, wallT - 20);

    g.fillStyle(0xd4af37, 1);
    g.fillRect(wallT, wallT - 2, roomW - wallT * 2, 2);
    g.fillRect(wallT, roomH - wallT, roomW - wallT * 2, 2);
    g.fillRect(wallT - 2, wallT, 2, roomH - wallT * 2);
    g.fillRect(roomW - wallT, wallT, 2, roomH - wallT * 2);

    for (let sx = 84; sx < roomW - 110; sx += 88) {
      g.fillStyle(0x090e1a, 1);
      g.fillRect(sx + 2, 12, 58, 30);
      g.fillStyle(0x52321b, 1);
      g.fillRect(sx, 10, 58, 30);
      g.lineStyle(1.5, 0xd4af37, 1);
      g.strokeRect(sx, 10, 58, 30);

      const spineColors = [0xeab308, 0x2563eb, 0x059669, 0xdc2626, 0xf59e0b];
      for (let bx = sx + 5; bx < sx + 50; bx += 6) {
        g.fillStyle(spineColors[(bx + sx) % spineColors.length], 1);
        g.fillRect(bx, 14, 4, 9);
        g.fillRect(bx, 27, 4, 9);
      }
    }

    if (roomId === 'quran_center') {
      const benches = [
        { x: 96, y: 276 },
        { x: 96, y: 348 },
        { x: 588, y: 276 },
        { x: 588, y: 348 }
      ];
      for (const b of benches) {
        g.fillStyle(0x2d2012, 1);
        g.fillRect(b.x + 2, b.y + 3, 84, 24);
        g.fillStyle(0x633e22, 1);
        g.fillRect(b.x, b.y, 84, 24);
        g.lineStyle(1.5, 0xd4af37, 1);
        g.strokeRect(b.x, b.y, 84, 24);
        for (const ox of [14, 52]) {
          g.fillStyle(0xfffbeb, 1);
          g.fillRect(b.x + ox, b.y + 5, 18, 14);
          g.fillStyle(0xca8a04, 1);
          g.fillRect(b.x + ox + 8, b.y + 5, 2, 14);
        }
      }
    } else if (roomId === 'library') {
      for (const sx of [96, 552]) {
        g.fillStyle(0x2d2012, 1);
        g.fillRect(sx + 2, 291, 120, 28);
        g.fillStyle(0x52321b, 1);
        g.fillRect(sx, 288, 120, 28);
        g.lineStyle(1.5, 0xd4af37, 1);
        g.strokeRect(sx, 288, 120, 28);
        for (let bx = sx + 8; bx < sx + 108; bx += 7) {
          g.fillStyle(bx % 14 === 0 ? 0xfacc15 : 0x38bdf8, 1);
          g.fillRect(bx, 293, 4, 18);
        }
      }
      g.fillStyle(0x2d2012, 1);
      g.fillRect(327, 295, 120, 48);
      g.fillStyle(0x6e4624, 1);
      g.fillRect(324, 292, 120, 48);
      g.lineStyle(2, 0xd4af37, 1);
      g.strokeRect(324, 292, 120, 48);
      g.fillStyle(0xfef9c3, 1);
      g.fillRect(342, 306, 22, 18);
      g.fillRect(404, 306, 22, 18);
      g.fillStyle(0xfacc15, 1);
      g.fillCircle(384, 315, 6);
    } else if (roomId === 'prayer_hall') {
      g.fillStyle(0x064e3b, 1);
      g.fillRect(roomW / 2 - 36, 8, 72, 38);
      g.lineStyle(2, 0xfacc15, 1);
      g.strokeRect(roomW / 2 - 36, 8, 72, 38);

      g.fillStyle(0x14532d, 1);
      g.fillRect(96, 236, roomW - 192, 168);
      g.lineStyle(1.5, 0xfacc15, 1);
      g.strokeRect(96, 236, roomW - 192, 168);
      for (let ry = 268; ry <= 376; ry += 36) {
        g.fillStyle(0xfacc15, 1);
        g.fillRect(104, ry, roomW - 208, 2);
      }

      for (const px of [144, 600]) {
        g.fillStyle(0x2d2012, 1);
        g.fillRect(px + 2, 291, 24, 24);
        g.fillStyle(0xe8dac2, 1);
        g.fillRect(px, 288, 24, 24);
        g.lineStyle(1.5, 0xd4af37, 1);
        g.strokeRect(px, 288, 24, 24);
      }
    } else if (roomId === 'history_hall') {
      const cases = [
        { x: 108, y: 288 },
        { x: 348, y: 288 },
        { x: 588, y: 288 }
      ];
      for (const c of cases) {
        g.fillStyle(0x24170c, 1);
        g.fillRect(c.x + 2, c.y + 3, 72, 36);
        g.fillStyle(0x3b2616, 1);
        g.fillRect(c.x, c.y, 72, 36);
        g.lineStyle(2, 0xd4af37, 1);
        g.strokeRect(c.x, c.y, 72, 36);
        g.fillStyle(0x1e3a5f, 1);
        g.fillRect(c.x + 6, c.y + 6, 60, 24);
        g.fillStyle(0xfef08a, 1);
        g.fillRect(c.x + 26, c.y + 12, 20, 12);
      }
    }

    for (const st of stations) {
      g.fillStyle(0x090e1a, 1);
      g.fillRect(st.x - 22, st.y - 14, 48, 36);
      g.fillStyle(0x0f172a, 1);
      g.fillRect(st.x - 24, st.y - 18, 48, 36);
      g.lineStyle(2, 0xfacc15, 1);
      g.strokeRect(st.x - 24, st.y - 18, 48, 36);
      g.fillStyle(0xfacc15, 1);
      g.fillRect(st.x - 10, st.y - 6, 20, 12);
    }

    g.fillStyle(0x2d2012, 1);
    g.fillRect(exitX - 30, exitY - 10, 64, 24);
    g.fillStyle(0xb45309, 1);
    g.fillRect(exitX - 32, exitY - 12, 64, 24);
    g.lineStyle(2, 0xfde047, 1);
    g.strokeRect(exitX - 32, exitY - 12, 64, 24);

    g.generateTexture(key, roomW, roomH);
    g.destroy();
    return key;
  }
}
