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
   * Generates a high-density pixel-buffer Mataf courtyard floor
   * with warm cream marble slabs, mineral grain, concentric Tawaf guide rings,
   * and a golden Tawaf start alignment line from the Black Stone corner.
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
    const key = 'mp_courtyard_px_v5';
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

        let r = parity ? 240 : 231;
        let g = parity ? 226 : 213;
        let b = parity ? 202 : 185;

        if (localX === 0 || localY === 0) {
          r = Math.min(255, r + 10);
          g = Math.min(255, g + 10);
          b = Math.min(255, b + 9);
        } else if (localX === slab - 1 || localY === slab - 1) {
          r = Math.max(0, r - 24);
          g = Math.max(0, g - 24);
          b = Math.max(0, b - 22);
        }

        const grain = hash2d(x, y);
        if (grain > 0.74) {
          r = Math.min(255, r + 6);
          g = Math.min(255, g + 6);
          b = Math.min(255, b + 5);
        } else if (grain < 0.22) {
          r = Math.max(0, r - 7);
          g = Math.max(0, g - 7);
          b = Math.max(0, b - 6);
        }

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
          r = 186;
          g = 138;
          b = 38;
        }

        const dxK = x - kaabaCenterX;
        const dist = Math.hypot(dxK, dyK);
        for (const rad of rings) {
          if (Math.abs(dist - rad) < 1.1) {
            const angle = Math.atan2(dyK, dxK);
            if (Math.sin(angle * 48) > -0.35) {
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
   * gold Hizam band, gold door, and Black Stone corner accent.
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

    const bsX = bx + bw - 5;
    const bsY = by + bh - 12;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;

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

        if (x >= bsX && x < bsX + 4 && y >= bsY && y < bsY + 7) {
          const isRim = x === bsX + 3 || y === bsY || y === bsY + 6;
          data[idx] = isRim ? 210 : 32;
          data[idx + 1] = isRim ? 215 : 32;
          data[idx + 2] = isRim ? 224 : 36;
          data[idx + 3] = 255;
          continue;
        }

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

        if (y === by || x === bx) {
          r = 92;
          g = 104;
          b = 122;
        } else if (y >= by + bh - 3 || x >= bx + bw - 3) {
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

  public static generateHijrIsmailTexture(
    scene: Phaser.Scene,
    width = 22,
    height = 84
  ): string {
    const key = `mp_hijr_px_${width}x${height}`;
    if (scene.textures.exists(key)) return key;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x3b2f1e, 0.22);
    g.fillRoundedRect(3, 4, width - 3, height - 3, 9);

    g.fillStyle(0xf6efe2, 1);
    g.fillRoundedRect(0, 0, width - 3, height - 3, 9);

    g.lineStyle(2, 0xc4a972, 0.9);
    g.strokeRoundedRect(1, 1, width - 5, height - 5, 8);

    g.fillStyle(0xd4af37, 0.65);
    g.fillRect(Math.floor((width - 3) / 2) - 1, 8, 2, height - 19);

    g.generateTexture(key, width, height);
    g.destroy();
    return key;
  }

  public static generateMaqamIbrahimTexture(
    scene: Phaser.Scene,
    width = 24,
    height = 26
  ): string {
    const key = `mp_maqam_px_${width}x${height}`;
    if (scene.textures.exists(key)) return key;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x3b2f1e, 0.24);
    g.fillRoundedRect(3, 3, width - 3, height - 3, 4);

    g.fillStyle(0x28382e, 1);
    g.fillRoundedRect(0, 0, width - 3, height - 3, 4);

    g.lineStyle(2, 0xfacc15, 0.95);
    g.strokeRoundedRect(1, 1, width - 5, height - 5, 3);

    g.fillStyle(0xfef08a, 0.85);
    g.fillRect(6, 6, width - 15, height - 15);

    g.generateTexture(key, width, height);
    g.destroy();
    return key;
  }

  public static generateCornerBuildingTexture(
    scene: Phaser.Scene,
    bldg: CornerBuildingDef
  ): string {
    const key = `mp_bldg_25d_${bldg.id}_${bldg.w}x${bldg.h}`;
    if (scene.textures.exists(key)) return key;

    const themeByRoom: Record<
      Exclude<RoomId, 'courtyard'>,
      {
        roofTop: [number, number, number];
        roofShade: [number, number, number];
        facade: [number, number, number];
        trim: [number, number, number];
      }
    > = {
      quran_center: {
        roofTop: [34, 72, 118],
        roofShade: [20, 44, 76],
        facade: [232, 218, 190],
        trim: [212, 175, 55]
      },
      library: {
        roofTop: [56, 74, 98],
        roofShade: [33, 45, 62],
        facade: [235, 222, 196],
        trim: [218, 178, 62]
      },
      prayer_hall: {
        roofTop: [36, 86, 65],
        roofShade: [21, 53, 40],
        facade: [230, 217, 190],
        trim: [212, 175, 55]
      },
      history_hall: {
        roofTop: [104, 68, 42],
        roofShade: [64, 41, 25],
        facade: [234, 216, 186],
        trim: [222, 176, 64]
      }
    };

    const theme =
      themeByRoom[bldg.roomId as Exclude<RoomId, 'courtyard'>] ?? {
        roofTop: [45, 62, 88],
        roofShade: [26, 37, 54],
        facade: [232, 218, 190],
        trim: [212, 175, 55]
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

        if (x >= 8 && y >= 10 && (x >= bodyW || y >= bodyH)) {
          data[idx] = 52;
          data[idx + 1] = 41;
          data[idx + 2] = 27;
          data[idx + 3] = 64;
          continue;
        }

        if (x >= bodyW || y >= bodyH) {
          data[idx + 3] = 0;
          continue;
        }

        if (y >= facadeBottom - 6 && Math.abs(x - doorCenterX) <= 18) {
          const stepTone = y >= facadeBottom - 3 ? 214 : 238;
          data[idx] = stepTone;
          data[idx + 1] = stepTone - 14;
          data[idx + 2] = stepTone - 38;
          data[idx + 3] = 255;
          continue;
        }

        if (y >= facadeTop) {
          let [r, g, b] = theme.facade;

          if (y === facadeTop || (y - facadeTop) % 10 === 0) {
            r -= 24;
            g -= 22;
            b -= 20;
          }

          const dxDoor = Math.abs(x - doorCenterX);
          const dyDoor = y - (facadeTop + 8);
          if (dxDoor <= 10 && y >= facadeTop + 8 && y < facadeBottom - 6) {
            const isArchTop =
              y < facadeTop + 14 && dxDoor * dxDoor + dyDoor * dyDoor > 88;
            if (!isArchTop) {
              if (dxDoor >= 8 || y === facadeTop + 8) {
                [r, g, b] = theme.trim;
              } else {
                r = 38;
                g = 26;
                b = 18;
              }
            }
          } else {
            for (const wx of [doorCenterX - 44, doorCenterX + 44]) {
              if (
                wx > 12 &&
                wx < bodyW - 12 &&
                Math.abs(x - wx) <= 6 &&
                y >= facadeTop + 11 &&
                y < facadeBottom - 12
              ) {
                if (Math.abs(x - wx) === 6 || y === facadeTop + 11) {
                  [r, g, b] = theme.trim;
                } else {
                  r = 244;
                  g = 197;
                  b = 74;
                }
              }
            }
          }

          const n = hash2d(x, y);
          if (n > 0.78) {
            r = Math.min(255, r + 5);
            g = Math.min(255, g + 5);
            b = Math.min(255, b + 5);
          }

          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = 255;
          continue;
        }

        const isParapet = x < 3 || y < 3 || x >= bodyW - 3 || y === roofH - 1;
        let [r, g, b] = y < roofH * 0.65 ? theme.roofTop : theme.roofShade;

        if (isParapet) {
          [r, g, b] = theme.trim;
        } else {
          if (x % 12 === 0 || y % 8 === 0) {
            r = Math.max(0, r - 10);
            g = Math.max(0, g - 10);
            b = Math.max(0, b - 10);
          }
          const n = hash2d(x, y);
          if (n > 0.75) {
            r = Math.min(255, r + 8);
            g = Math.min(255, g + 8);
            b = Math.min(255, b + 8);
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
   * Generates a richly furnished interior room with bespoke carpets/rugs,
   * wall bookshelves, study desks, prayer rows, or museum cases per room type.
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
    const key = `mp_room_furnished_${roomId}_${roomW}x${roomH}`;
    if (scene.textures.exists(key)) return key;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const tile = 24;

    // Warm stone floor slabs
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

    // Perimeter stone walls
    const wallT = 48;
    g.fillStyle(0x131c2e, 1);
    g.fillRect(0, 0, roomW, wallT);
    g.fillRect(0, roomH - wallT, roomW, wallT);
    g.fillRect(0, 0, wallT, roomH);
    g.fillRect(roomW - wallT, 0, wallT, roomH);

    g.lineStyle(2, 0xd4af37, 0.9);
    g.strokeRect(wallT, wallT, roomW - wallT * 2, roomH - wallT * 2);

    // Central patterned runner carpet leading from entrance
    const carpetColorByRoom: Record<Exclude<RoomId, 'courtyard'>, number> = {
      quran_center: 0x1e3a5f,
      library: 0x5c2b29,
      prayer_hall: 0x1b4332,
      history_hall: 0x4a3520
    };
    const rugColor = carpetColorByRoom[roomId];
    g.fillStyle(rugColor, 0.88);
    g.fillRect(roomW / 2 - 56, 110, 112, roomH - 180);
    g.lineStyle(2, 0xd4af37, 0.85);
    g.strokeRect(roomW / 2 - 52, 114, 104, roomH - 188);

    // Wall bookcases / arched alcoves along north wall
    for (let sx = 84; sx < roomW - 110; sx += 88) {
      g.fillStyle(0x4a2f1b, 1);
      g.fillRect(sx, 10, 58, 32);
      g.lineStyle(1.5, 0xd4af37, 0.85);
      g.strokeRect(sx, 10, 58, 32);
      // Colored book spines inside shelves
      const spineColors = [0xd4af37, 0x2563eb, 0x059669, 0xdc2626, 0xf59e0b];
      for (let bx = sx + 5; bx < sx + 50; bx += 6) {
        g.fillStyle(spineColors[(bx + sx) % spineColors.length], 0.9);
        g.fillRect(bx, 15, 4, 9);
        g.fillRect(bx, 28, 4, 9);
      }
    }

    // Room-specific interior furniture
    if (roomId === 'quran_center') {
      // Wooden rahle Mushaf reading benches with open white/gold Mushafs
      const benches = [
        { x: 96, y: 276 },
        { x: 96, y: 348 },
        { x: 588, y: 276 },
        { x: 588, y: 348 }
      ];
      for (const b of benches) {
        g.fillStyle(0x5c3a21, 1);
        g.fillRoundedRect(b.x, b.y, 84, 24, 4);
        g.lineStyle(1.5, 0xd4af37, 0.85);
        g.strokeRoundedRect(b.x, b.y, 84, 24, 4);
        // Open Mushaf pages on each bench
        for (const ox of [14, 52]) {
          g.fillStyle(0xfefce8, 1);
          g.fillRect(b.x + ox, b.y + 5, 18, 14);
          g.fillStyle(0xca8a04, 1);
          g.fillRect(b.x + ox + 8, b.y + 5, 2, 14);
        }
      }
    } else if (roomId === 'library') {
      // Double-sided bookshelves + central reading table with lamps & scrolls
      for (const sx of [96, 552]) {
        g.fillStyle(0x4a2f1b, 1);
        g.fillRoundedRect(sx, 288, 120, 28, 4);
        g.lineStyle(1.5, 0xd4af37, 0.9);
        g.strokeRoundedRect(sx, 288, 120, 28, 4);
        for (let bx = sx + 8; bx < sx + 108; bx += 7) {
          g.fillStyle(bx % 14 === 0 ? 0xfacc15 : 0x38bdf8, 0.85);
          g.fillRect(bx, 293, 4, 18);
        }
      }
      // Central oak study table
      g.fillStyle(0x6b4423, 1);
      g.fillRoundedRect(324, 292, 120, 48, 6);
      g.lineStyle(2, 0xd4af37, 0.9);
      g.strokeRoundedRect(324, 292, 120, 48, 6);
      // Open manuscripts & brass lamp on reading table
      g.fillStyle(0xfef9c3, 1);
      g.fillRect(342, 306, 22, 18);
      g.fillRect(404, 306, 22, 18);
      g.fillStyle(0xfacc15, 1);
      g.fillCircle(384, 315, 6);
    } else if (roomId === 'prayer_hall') {
      // Decorative Mihrab arch on top wall + patterned prayer rows + inner pillars
      g.fillStyle(0x064e3b, 1);
      g.fillRoundedRect(roomW / 2 - 36, 8, 72, 38, 14);
      g.lineStyle(2, 0xfacc15, 0.95);
      g.strokeRoundedRect(roomW / 2 - 36, 8, 72, 38, 14);

      // Horizontal saff (prayer row) guide lines across green hall carpet
      g.fillStyle(0x14532d, 0.65);
      g.fillRect(96, 236, roomW - 192, 168);
      g.lineStyle(1.5, 0xfacc15, 0.75);
      g.strokeRect(96, 236, roomW - 192, 168);
      for (let ry = 268; ry <= 376; ry += 36) {
        g.fillStyle(0xfacc15, 0.7);
        g.fillRect(104, ry, roomW - 208, 2);
      }

      // Inner hall columns
      for (const px of [144, 600]) {
        g.fillStyle(0xe8dac2, 1);
        g.fillRect(px, 288, 24, 24);
        g.lineStyle(1.5, 0xd4af37, 0.9);
        g.strokeRect(px, 288, 24, 24);
      }
    } else if (roomId === 'history_hall') {
      // Museum display pedestals with illuminated artifacts & calligraphy frames
      const cases = [
        { x: 108, y: 288 },
        { x: 348, y: 288 },
        { x: 588, y: 288 }
      ];
      for (const c of cases) {
        g.fillStyle(0x2c1d11, 1);
        g.fillRoundedRect(c.x, c.y, 72, 36, 5);
        g.lineStyle(2, 0xd4af37, 0.92);
        g.strokeRoundedRect(c.x, c.y, 72, 36, 5);
        // Glass display top & golden artifact
        g.fillStyle(0x1e3a5f, 0.7);
        g.fillRect(c.x + 6, c.y + 6, 60, 24);
        g.fillStyle(0xfef08a, 0.95);
        g.fillRect(c.x + 26, c.y + 12, 20, 12);
      }
    }

    // Interactive station lecterns / terminals
    for (const st of stations) {
      g.fillStyle(0x0f172a, 0.95);
      g.fillRoundedRect(st.x - 24, st.y - 18, 48, 36, 6);
      g.lineStyle(2, 0xfacc15, 0.95);
      g.strokeRoundedRect(st.x - 24, st.y - 18, 48, 36, 6);
      g.fillStyle(0xfacc15, 0.92);
      g.fillRect(st.x - 10, st.y - 6, 20, 12);
    }

    // Exit threshold mat
    g.fillStyle(0xb45309, 0.94);
    g.fillRoundedRect(exitX - 32, exitY - 12, 64, 24, 6);
    g.lineStyle(2, 0xfde047, 0.9);
    g.strokeRoundedRect(exitX - 32, exitY - 12, 64, 24, 6);

    g.generateTexture(key, roomW, roomH);
    g.destroy();
    return key;
  }
}
