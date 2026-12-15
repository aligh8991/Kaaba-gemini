import Phaser from 'phaser';
import { CornerBuildingDef, InteriorStationDef, RoomId } from '../../types/project';

export class CourtyardArtGenerator {
  /**
   * Generates a high-density micro-pixel marble courtyard texture with warm slab shading,
   * subtle mineral grain, and concentric Tawaf guide rings around the Kaaba.
   */
  public static generateCourtyardGround(
    scene: Phaser.Scene,
    worldWidth: number,
    worldHeight: number,
    kaabaCenterX: number,
    kaabaCenterY: number
  ): string {
    const key = 'mp_courtyard_ground_v2';
    if (scene.textures.exists(key)) return key;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const slab = 24;

    // Base warm cream marble slabs with crisp top/left light and bottom/right bevel
    for (let y = 0; y < worldHeight; y += slab) {
      for (let x = 0; x < worldWidth; x += slab) {
        const parity = (((x / slab) | 0) + ((y / slab) | 0)) % 2 === 0;
        g.fillStyle(parity ? 0xefe2cc : 0xe5d5ba, 1);
        g.fillRect(x, y, slab, slab);

        g.fillStyle(0xfaf3e6, 0.75);
        g.fillRect(x, y, slab, 1);
        g.fillRect(x, y, 1, slab);

        g.fillStyle(0xc4b091, 0.55);
        g.fillRect(x, y + slab - 1, slab, 1);
        g.fillRect(x + slab - 1, y, 1, slab);
      }
    }

    // Fine micro-pixel mineral speckles for higher surface density
    for (let i = 0; i < 6500; i++) {
      const px = (i * 89 + ((i / 13) | 0) * 17) % worldWidth;
      const py = (i * 151 + ((i / 29) | 0) * 23) % worldHeight;
      const lightSpeck = i % 2 === 0;
      g.fillStyle(lightSpeck ? 0xfffaf0 : 0xb8a384, lightSpeck ? 0.34 : 0.24);
      g.fillRect(px, py, 1, 1);
    }

    // Concentric circumambulation (Tawaf) rings around Kaaba
    for (const radius of [126, 192, 258, 324]) {
      const steps = radius * 6;
      for (let s = 0; s < steps; s++) {
        if (s % 5 === 0) continue;
        const angle = (s / steps) * Math.PI * 2;
        const rx = Math.round(kaabaCenterX + Math.cos(angle) * radius);
        const ry = Math.round(kaabaCenterY + Math.sin(angle) * radius);
        if (rx >= 0 && rx < worldWidth && ry >= 0 && ry < worldHeight) {
          g.fillStyle(0xc59b43, 0.55);
          g.fillRect(rx, ry, 1, 1);
        }
      }
    }

    g.generateTexture(key, worldWidth, worldHeight);
    g.destroy();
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
    const key = `mp_kaaba_${width}x${height}`;
    if (scene.textures.exists(key)) return key;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);

    // Warm ground shadow
    g.fillStyle(0x3b2f1e, 0.28);
    g.fillRect(8, 12, width - 6, height - 8);

    const bx = 4;
    const by = 4;
    const bw = width - 12;
    const bh = height - 12;

    g.fillStyle(0x14171f, 1);
    g.fillRect(bx, by, bw, bh);

    // Micro-pixel textile weave + directional shading
    for (let y = by; y < by + bh; y++) {
      for (let x = bx; x < bx + bw; x++) {
        if ((x + y * 2) % 4 === 0) {
          g.fillStyle(0x232836, 0.7);
          g.fillRect(x, y, 1, 1);
        } else if ((x * 2 + y) % 7 === 0) {
          g.fillStyle(0x090b10, 0.65);
          g.fillRect(x, y, 1, 1);
        }

        if (y === by || x === bx) {
          g.fillStyle(0x64748b, 0.65);
          g.fillRect(x, y, 1, 1);
        } else if (y >= by + bh - 3 || x >= bx + bw - 3) {
          g.fillStyle(0x050608, 0.75);
          g.fillRect(x, y, 1, 1);
        }
      }
    }

    // Gold Hizam band
    const bandY = by + Math.floor(bh * 0.24);
    const bandH = 12;
    g.fillStyle(0xd4af37, 1);
    g.fillRect(bx, bandY, bw, bandH);

    for (let y = bandY; y < bandY + bandH; y++) {
      for (let x = bx; x < bx + bw; x++) {
        if (y === bandY) {
          g.fillStyle(0xfef08a, 0.92);
          g.fillRect(x, y, 1, 1);
        } else if (y === bandY + bandH - 1) {
          g.fillStyle(0x854d0e, 0.92);
          g.fillRect(x, y, 1, 1);
        } else if (x % 6 < 3 && y >= bandY + 3 && y <= bandY + 8) {
          g.fillStyle(y % 2 === 0 ? 0xfde047 : 0xa16207, 0.85);
          g.fillRect(x, y, 1, 1);
        }
      }
    }

    // Gold door detail
    const doorX = bx + Math.floor(bw * 0.62);
    const doorY = by + Math.floor(bh * 0.48);
    const doorW = 14;
    const doorH = 26;
    g.fillStyle(0xeab308, 1);
    g.fillRect(doorX, doorY, doorW, doorH);
    g.fillStyle(0x713f12, 0.88);
    g.fillRect(doorX + 1, doorY + 1, doorW - 2, doorH - 2);
    g.fillStyle(0xfacc15, 0.95);
    g.fillRect(doorX + 3, doorY + 4, doorW - 6, doorH - 7);

    g.generateTexture(key, width, height);
    g.destroy();
    return key;
  }

  /**
   * Generates a distinct micro-pixel exterior building sprite with roof trim,
   * directional shading, and an arched doorway mat.
   */
  public static generateCornerBuildingTexture(
    scene: Phaser.Scene,
    bldg: CornerBuildingDef
  ): string {
    const key = `mp_bldg_${bldg.id}_${bldg.w}x${bldg.h}`;
    if (scene.textures.exists(key)) return key;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const roofTintByRoom: Record<Exclude<RoomId, 'courtyard'>, number> = {
      quran_center: 0x1e3a5f,
      library: 0x293241,
      prayer_hall: 0x1b4332,
      history_hall: 0x3d2c1e
    };

    const roofColor = roofTintByRoom[bldg.roomId as Exclude<RoomId, 'courtyard'>] ?? 0x1e293b;

    // Shadow
    g.fillStyle(0x000000, 0.25);
    g.fillRect(5, 6, bldg.w - 4, bldg.h - 4);

    // Main building body
    g.fillStyle(roofColor, 1);
    g.fillRect(0, 0, bldg.w - 4, bldg.h - 4);

    // Micro-pixel stone/roof grain & top-left highlight
    for (let y = 0; y < bldg.h - 4; y += 2) {
      for (let x = 0; x < bldg.w - 4; x += 2) {
        if ((x + y) % 8 === 0) {
          g.fillStyle(0xffffff, 0.08);
          g.fillRect(x, y, 2, 2);
        }
      }
    }

    // Gold cornice border
    g.lineStyle(2, 0xd4af37, 0.9);
    g.strokeRect(2, 2, bldg.w - 8, bldg.h - 8);

    // Inner courtyard trim panel
    g.fillStyle(0x0f172a, 0.45);
    g.fillRect(14, 14, bldg.w - 32, bldg.h - 32);
    g.lineStyle(1, 0xfacc15, 0.5);
    g.strokeRect(14, 14, bldg.w - 32, bldg.h - 32);

    // Doorway threshold on bottom or top edge
    const doorLocalX = Math.floor((bldg.w - 4) / 2 - 14);
    const doorLocalY = bldg.corner === 'nw' || bldg.corner === 'ne' ? bldg.h - 12 : 4;
    g.fillStyle(0xfacc15, 0.95);
    g.fillRect(doorLocalX, doorLocalY, 28, 8);

    g.generateTexture(key, bldg.w, bldg.h);
    g.destroy();
    return key;
  }

  /**
   * Generates a walkable interior room floor + walls + station pedestals.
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
    const key = `mp_room_${roomId}_${roomW}x${roomH}`;
    if (scene.textures.exists(key)) return key;

    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    const tile = 24;

    // Warm interior stone/carpet floor
    for (let y = 0; y < roomH; y += tile) {
      for (let x = 0; x < roomW; x += tile) {
        const even = (((x / tile) | 0) + ((y / tile) | 0)) % 2 === 0;
        g.fillStyle(even ? 0xe9dcc6 : 0xdfd0b5, 1);
        g.fillRect(x, y, tile, tile);

        g.fillStyle(0xf7efe2, 0.65);
        g.fillRect(x, y, tile, 1);
        g.fillRect(x, y, 1, tile);
      }
    }

    // Perimeter walls
    const wallT = 48;
    g.fillStyle(0x162032, 1);
    g.fillRect(0, 0, roomW, wallT);
    g.fillRect(0, roomH - wallT, roomW, wallT);
    g.fillRect(0, 0, wallT, roomH);
    g.fillRect(roomW - wallT, 0, wallT, roomH);

    // Gold inner wall trim
    g.lineStyle(2, 0xd4af37, 0.85);
    g.strokeRect(wallT, wallT, roomW - wallT * 2, roomH - wallT * 2);

    // Decorative micro-pixel shelves / pillars along top wall
    for (let sx = 96; sx < roomW - 120; sx += 96) {
      g.fillStyle(0x5c3d24, 1);
      g.fillRect(sx, 14, 52, 20);
      g.fillStyle(0xd4af37, 0.8);
      g.fillRect(sx + 2, 16, 48, 2);
    }

    // Station pedestals
    for (const st of stations) {
      g.fillStyle(0x0f172a, 0.92);
      g.fillRoundedRect(st.x - 24, st.y - 18, 48, 36, 6);
      g.lineStyle(2, 0xfacc15, 0.95);
      g.strokeRoundedRect(st.x - 24, st.y - 18, 48, 36, 6);
      g.fillStyle(0xfacc15, 0.9);
      g.fillRect(st.x - 10, st.y - 6, 20, 12);
    }

    // Exit mat
    g.fillStyle(0xb45309, 0.92);
    g.fillRoundedRect(exitX - 32, exitY - 12, 64, 24, 6);
    g.lineStyle(2, 0xfde047, 0.9);
    g.strokeRoundedRect(exitX - 32, exitY - 12, 64, 24, 6);

    g.generateTexture(key, roomW, roomH);
    g.destroy();
    return key;
  }
}
