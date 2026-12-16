import Phaser from 'phaser';
import { CornerBuildingDef, InteriorStationDef, RoomId } from '../../types/project';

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
   * Generates a bright, open cream-marble Mataf courtyard floor inspired by
   * the wide marble plaza around the Kaaba, with subtle tile bevels, concentric
   * Tawaf rings, and a clean alignment line from the Black Stone corner.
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
    const key = 'mp_courtyard_px_v10';
    if (scene.textures.exists(key)) return key;

    const canvasTex = scene.textures.createCanvas(key, worldWidth, worldHeight);
    if (!canvasTex) {
      throw new Error('Failed to create courtyard CanvasTexture');
    }

    const ctx = canvasTex.getContext();
    const imgData = ctx.createImageData(worldWidth, worldHeight);
    const data = imgData.data;

    const pxStep = 2;
    const slab = 24;
    const rings = [126, 192, 258, 324];
    const blackStoneX = kaabaCenterX + Math.floor(kaabaW / 2) - 10;
    const blackStoneY = kaabaCenterY + Math.floor(kaabaH / 2) - 10;

    for (let y = 0; y < worldHeight; y++) {
      const qy = Math.floor(y / pxStep) * pxStep;
      const slabY = Math.floor(qy / slab);
      const localY = qy % slab;
      const dyK = qy - kaabaCenterY;

      for (let x = 0; x < worldWidth; x++) {
        const qx = Math.floor(x / pxStep) * pxStep;
        const slabX = Math.floor(qx / slab);
        const localX = qx % slab;
        const parity = (slabX + slabY) % 2 === 0;

        // Bright off-white/warm cream Mataf marble matching reference plaza
        let [r, g, b]: RGB = parity ? [246, 237, 219] : [238, 227, 206];

        // Top-left warm sunlit bevel vs bottom-right cool-shifted mortar seam
        if (localX < pxStep || localY < pxStep) {
          [r, g, b] = clampRgb(r + 7, g + 7, b + 6);
        } else if (localX >= slab - pxStep || localY >= slab - pxStep) {
          [r, g, b] = clampRgb(r - 18, g - 19, b - 17);
        }

        // Tawaf start alignment line radiating from Black Stone corner
        const vx = qx - blackStoneX;
        const vy = qy - blackStoneY;
        const diagDist = Math.hypot(vx, vy);
        if (
          vx > 0 &&
          vy > 0 &&
          diagDist > 12 &&
          diagDist < 340 &&
          Math.abs(vx - vy) < 2.2
        ) {
          [r, g, b] = [184, 134, 34];
        }

        // Concentric Tawaf path rings
        const dxK = qx - kaabaCenterX;
        const dist = Math.hypot(dxK, dyK);
        for (const rad of rings) {
          if (Math.abs(dist - rad) < 1.5) {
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
   * Generates a crisp 3/4 pixel-art Kaaba with authentic proportions:
   * - Top roof cap + projecting gold Meezab al-Rahmah spout
   * - Tall front Kiswah wall with prominent upper gold Hizam band,
   *   ornate gold Sitara curtain & door, vertical gold embroidery motifs,
   *   and Black Stone corner
   * - Bottom Shadhrawan marble plinth & wheeled stairway
   */
  public static generateKaabaTexture(
    scene: Phaser.Scene,
    width = 128,
    height = 112
  ): string {
    const key = `mp_kaaba_px_v10_${width}x${height}`;
    if (scene.textures.exists(key)) return key;

    const gw = 64;
    const gh = 56;
    const grid = scene.make.graphics({ x: 0, y: 0 }, false);

    // 1. Grounded bottom-right shadow
    grid.fillStyle(0x2e2318, 0.34);
    grid.fillRect(7, 10, 52, 43);

    const kx = 6;
    const kw = 48;
    const roofTopY = 5;
    const roofH = 9;
    const wallY = roofTopY + roofH;
    const wallH = 31;
    const baseY = wallY + wallH;
    const baseH = 3;

    // 2. Meezab al-Rahmah (gold rainwater spout)
    grid.fillStyle(0x92400e, 1);
    grid.fillRect(1, roofTopY + 4, 5, 3);
    grid.fillStyle(0xfacc15, 1);
    grid.fillRect(1, roofTopY + 3, 5, 2);

    // 3. Top roof plane
    grid.fillStyle(0x1f2536, 1);
    grid.fillRect(kx, roofTopY, kw, roofH);
    grid.fillStyle(0x111521, 1);
    grid.fillRect(kx + 34, roofTopY + 1, kw - 35, roofH - 2);
    grid.fillStyle(0x7c8ca8, 1);
    grid.fillRect(kx, roofTopY, kw, 1);
    grid.fillRect(kx, roofTopY, 1, roofH);

    // 4. Tall front Kiswah wall
    grid.fillStyle(0x151822, 1);
    grid.fillRect(kx, wallY, kw, wallH);
    grid.fillStyle(0x0b0d14, 1);
    grid.fillRect(kx + 35, wallY, kw - 35, wallH);
    grid.fillStyle(0x525f78, 1);
    grid.fillRect(kx, wallY, 1, wallH);
    grid.fillStyle(0x05060a, 1);
    grid.fillRect(kx + kw - 1, wallY, 1, wallH);

    // 5. Prominent gold Hizam calligraphy band high on the front Kiswah wall
    const bandY = wallY + 3;
    grid.fillStyle(0xfef08a, 1);
    grid.fillRect(kx + 1, bandY, kw - 2, 1);
    grid.fillStyle(0xd4af37, 1);
    grid.fillRect(kx + 1, bandY + 1, kw - 2, 5);
    grid.fillStyle(0x92400e, 1);
    grid.fillRect(kx + 1, bandY + 6, kw - 2, 1);
    grid.fillStyle(0xfef9c3, 1);
    for (let cx = kx + 3; cx < kx + kw - 4; cx += 4) {
      grid.fillRect(cx, bandY + 2, 2, 3);
    }

    // 6. Ornate gold Sitara & Bab al-Kaaba door panel
    const sitaraX = kx + 25;
    const sitaraY = wallY + 9;
    const sitaraW = 16;
    const sitaraH = 21;

    grid.fillStyle(0x111521, 1);
    grid.fillRect(sitaraX, sitaraY, sitaraW, sitaraH);
    grid.fillStyle(0xd4af37, 1);
    grid.fillRect(sitaraX, sitaraY, sitaraW, 2);
    grid.fillRect(sitaraX, sitaraY, 2, sitaraH);
    grid.fillRect(sitaraX + sitaraW - 2, sitaraY, 2, sitaraH);

    // Gold embroidered cartouches on Sitara
    grid.fillStyle(0xfacc15, 1);
    grid.fillRect(sitaraX + 3, sitaraY + 3, sitaraW - 6, 3);

    // Golden door
    const doorX = sitaraX + 5;
    const doorY = sitaraY + 7;
    const doorW = 6;
    const doorH = 14;
    grid.fillStyle(0xfef08a, 1);
    grid.fillRect(doorX, doorY, doorW, doorH);
    grid.fillStyle(0xeab308, 1);
    grid.fillRect(doorX + 1, doorY + 1, doorW - 2, doorH - 2);
    grid.fillStyle(0x854d0e, 1);
    grid.fillRect(doorX + 2, doorY + 3, 2, 3);
    grid.fillRect(doorX + 2, doorY + 8, 2, 3);

    // Vertical gold embroidery emblems along left of Sitara
    grid.fillStyle(0xfacc15, 1);
    for (let ey = sitaraY + 2; ey < sitaraY + sitaraH - 2; ey += 4) {
      grid.fillRect(sitaraX - 3, ey, 2, 2);
    }

    // 7. Black Stone corner detail
    const bsX = kx + kw - 2;
    const bsY = baseY - 7;
    grid.fillStyle(0xe2e8f0, 1);
    grid.fillRect(bsX, bsY, 2, 5);
    grid.fillStyle(0x18181b, 1);
    grid.fillRect(bsX, bsY + 1, 1, 3);

    // 8. Shadhrawan marble plinth base along bottom edge
    grid.fillStyle(0xf5efe2, 1);
    grid.fillRect(kx - 1, baseY, kw + 2, 1);
    grid.fillStyle(0xd8ccb6, 1);
    grid.fillRect(kx - 1, baseY + 1, kw + 2, 1);
    grid.fillStyle(0x96866c, 1);
    grid.fillRect(kx - 1, baseY + 2, kw + 2, 1);

    // 9. Wheeled stairway at base below the door
    const stairX = doorX - 2;
    const stairY = baseY + baseH - 1;
    grid.fillStyle(0xd4af37, 1);
    grid.fillRect(stairX + 1, stairY, 8, 1);
    grid.fillStyle(0xf8fafc, 1);
    grid.fillRect(stairX + 1, stairY + 1, 8, 2);
    grid.fillStyle(0xcbd5e1, 1);
    grid.fillRect(stairX + 1, stairY + 3, 8, 1);
    grid.fillStyle(0x1e293b, 1);
    grid.fillRect(stairX, stairY + 4, 2, 2);
    grid.fillRect(stairX + 8, stairY + 4, 2, 2);

    const rawKey = `${key}_raw`;
    grid.generateTexture(rawKey, gw, gh);
    grid.destroy();

    const canvasTex = scene.textures.createCanvas(key, width, height);
    if (!canvasTex) {
      throw new Error('Failed to create Kaaba CanvasTexture');
    }
    const ctx = canvasTex.getContext();
    ctx.imageSmoothingEnabled = false;
    const rawSource = scene.textures.get(rawKey).getSourceImage() as HTMLCanvasElement;
    ctx.drawImage(rawSource, 0, 0, width, height);
    canvasTex.refresh();
    return key;
  }

  public static generateHijrIsmailTexture(
    scene: Phaser.Scene,
    width = 22,
    height = 84
  ): string {
    const key = `mp_hijr_px_v10_${width}x${height}`;
    if (scene.textures.exists(key)) return key;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const w = width - 3;
    const h = height - 3;

    g.fillStyle(0x362a1d, 0.32);
    g.fillRoundedRect(3, 4, w, h, 8);

    g.fillStyle(0xe7dcc7, 1);
    g.fillRoundedRect(0, 0, w, h, 8);

    g.fillStyle(0xfaf5eb, 1);
    g.fillRoundedRect(1, 1, w - 3, h - 3, 7);

    g.lineStyle(2, 0xa8926d, 1);
    g.strokeRoundedRect(1, 1, w - 2, h - 2, 7);

    g.fillStyle(0xd4af37, 1);
    g.fillRect(Math.floor(w / 2) - 1, 9, 2, h - 18);

    g.generateTexture(key, width, height);
    g.destroy();
    return key;
  }

  public static generateMaqamIbrahimTexture(
    scene: Phaser.Scene,
    width = 24,
    height = 26
  ): string {
    const key = `mp_maqam_px_v10_${width}x${height}`;
    if (scene.textures.exists(key)) return key;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const w = width - 3;
    const h = height - 3;

    g.fillStyle(0x362a1d, 0.34);
    g.fillRoundedRect(3, 3, w, h, 4);

    g.fillStyle(0x1b3329, 1);
    g.fillRoundedRect(0, 0, w, h, 4);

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
   * Generates a corner station building with a distinct dome/roof cap,
   * cream-and-gold Islamic facade, prominent arched entrance doorway,
   * warm entrance threshold mat, and grounded shadow.
   */
  public static generateCornerBuildingTexture(
    scene: Phaser.Scene,
    bldg: CornerBuildingDef
  ): string {
    const key = `mp_bldg_25d_v10_${bldg.id}_${bldg.w}x${bldg.h}`;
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
        doorMat: RGB;
      }
    > = {
      quran_center: {
        roofLit: [44, 88, 140],
        roofShade: [22, 46, 82],
        facadeLit: [242, 231, 208],
        facadeShade: [206, 190, 162],
        trimLit: [250, 214, 92],
        trimShade: [168, 128, 34],
        doorMat: [36, 92, 152]
      },
      library: {
        roofLit: [68, 90, 118],
        roofShade: [34, 46, 66],
        facadeLit: [244, 233, 212],
        facadeShade: [208, 192, 164],
        trimLit: [252, 216, 96],
        trimShade: [172, 132, 36],
        doorMat: [126, 48, 42]
      },
      prayer_hall: {
        roofLit: [46, 104, 78],
        roofShade: [22, 54, 42],
        facadeLit: [240, 230, 208],
        facadeShade: [204, 188, 160],
        trimLit: [250, 214, 92],
        trimShade: [168, 128, 34],
        doorMat: [32, 102, 72]
      },
      history_hall: {
        roofLit: [124, 82, 50],
        roofShade: [66, 41, 26],
        facadeLit: [244, 229, 202],
        facadeShade: [208, 188, 158],
        trimLit: [252, 214, 92],
        trimShade: [174, 130, 34],
        doorMat: [120, 74, 34]
      }
    };

    const theme =
      themeByRoom[bldg.roomId as Exclude<RoomId, 'courtyard'>] ?? {
        roofLit: [56, 76, 108],
        roofShade: [28, 38, 58],
        facadeLit: [242, 231, 208],
        facadeShade: [206, 190, 162],
        trimLit: [250, 214, 92],
        trimShade: [168, 128, 34],
        doorMat: [42, 82, 132]
      };

    const canvasTex = scene.textures.createCanvas(key, bldg.w, bldg.h);
    if (!canvasTex) {
      throw new Error('Failed to create building CanvasTexture');
    }

    const ctx = canvasTex.getContext();
    const imgData = ctx.createImageData(bldg.w, bldg.h);
    const data = imgData.data;

    const pxStep = 2;
    const bodyW = bldg.w - 8;
    const bodyH = bldg.h - 10;
    const roofH = Math.floor(bodyH * 0.4);
    const facadeTop = roofH;
    const facadeBottom = bodyH;
    const doorCenterX = Math.floor(bodyW / 2);

    for (let y = 0; y < bldg.h; y++) {
      const qy = Math.floor(y / pxStep) * pxStep;
      for (let x = 0; x < bldg.w; x++) {
        const qx = Math.floor(x / pxStep) * pxStep;
        const idx = (y * bldg.w + x) * 4;

        // Grounded shadow
        if (qx >= 8 && qy >= 10 && (qx >= bodyW || qy >= bodyH)) {
          data[idx] = 46;
          data[idx + 1] = 37;
          data[idx + 2] = 28;
          data[idx + 3] = 72;
          continue;
        }

        if (qx >= bodyW || qy >= bodyH) {
          data[idx + 3] = 0;
          continue;
        }

        // Welcome threshold mat & steps in front of station door
        if (qy >= facadeBottom - 6 && Math.abs(qx - doorCenterX) <= 18) {
          if (qy >= facadeBottom - 4 && Math.abs(qx - doorCenterX) <= 12) {
            data[idx] = theme.doorMat[0];
            data[idx + 1] = theme.doorMat[1];
            data[idx + 2] = theme.doorMat[2];
            data[idx + 3] = 255;
          } else {
            const isLowerStep = qy >= facadeBottom - 2;
            data[idx] = isLowerStep ? 204 : 244;
            data[idx + 1] = isLowerStep ? 188 : 232;
            data[idx + 2] = isLowerStep ? 162 : 210;
            data[idx + 3] = 255;
          }
          continue;
        }

        // Front facade wall + clear entrance doorway
        if (qy >= facadeTop) {
          const isRightSide = qx > bodyW * 0.65;
          let [r, g, b] = isRightSide ? theme.facadeShade : theme.facadeLit;

          if (qy === facadeTop || (qy - facadeTop) % 10 === 0) {
            [r, g, b] = clampRgb(r - 22, g - 23, b - 18);
          }

          // Prominent arched entrance doorway
          const dxDoor = Math.abs(qx - doorCenterX);
          const dyDoor = qy - (facadeTop + 6);
          if (dxDoor <= 12 && qy >= facadeTop + 6 && qy < facadeBottom - 5) {
            const isArchTop =
              qy < facadeTop + 12 && dxDoor * dxDoor + dyDoor * dyDoor > 110;
            if (!isArchTop) {
              if (dxDoor >= 10 || qy === facadeTop + 6) {
                [r, g, b] = qx <= doorCenterX ? theme.trimLit : theme.trimShade;
              } else {
                // Recessed dark portal with warm interior glow at bottom
                const glow = qy > facadeBottom - 11;
                r = glow ? 234 : 30;
                g = glow ? 179 : 22;
                b = glow ? 68 : 18;
              }
            }
          } else {
            // Side arched windows
            for (const wx of [doorCenterX - 44, doorCenterX + 44]) {
              if (
                wx > 12 &&
                wx < bodyW - 12 &&
                Math.abs(qx - wx) <= 6 &&
                qy >= facadeTop + 10 &&
                qy < facadeBottom - 12
              ) {
                if (Math.abs(qx - wx) === 6 || qy === facadeTop + 10) {
                  [r, g, b] = theme.trimLit;
                } else {
                  r = 250;
                  g = 204;
                  b = 68;
                }
              }
            }
          }

          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = 255;
          continue;
        }

        // Roof & central dome accent
        const dxDome = Math.abs(qx - doorCenterX);
        const dyDome = qy - (roofH - 7);
        const inDome = dxDome <= 12 && qy >= 3 && dxDome * dxDome + dyDome * dyDome <= 120;

        let [r, g, b] = qy < roofH * 0.62 ? theme.roofLit : theme.roofShade;
        if (inDome) {
          [r, g, b] = qx <= doorCenterX ? theme.trimLit : theme.trimShade;
        } else if (qx < 3 || qy < 3) {
          [r, g, b] = theme.trimLit;
        } else if (qx >= bodyW - 3 || qy === roofH - 1) {
          [r, g, b] = theme.trimShade;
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

  public static generateInteriorRoomTexture(
    scene: Phaser.Scene,
    roomId: Exclude<RoomId, 'courtyard'>,
    roomW: number,
    roomH: number,
    stations: InteriorStationDef[],
    exitX: number,
    exitY: number
  ): string {
    const key = `mp_room_rpg_v10_${roomId}_${roomW}x${roomH}`;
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
