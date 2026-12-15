import Phaser from 'phaser';
import { WorldLayoutData } from '../map/worldLayout';

interface AmbientBird {
  sprite: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  wingPhase: number;
}

interface AmbientButterfly {
  sprite: Phaser.GameObjects.Graphics;
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  phase: number;
  speed: number;
}

export class AmbientLifeSystem {
  private birds: AmbientBird[] = [];
  private butterflies: AmbientButterfly[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly layout: WorldLayoutData
  ) {}

  public spawnAll(): void {
    // Spawn 7 micro-pixel birds
    for (let i = 0; i < 7; i++) {
      const x = 140 + ((i * 137) % (this.layout.worldWidth - 280));
      const y = 140 + ((i * 97) % 420);
      const sprite = this.scene.add.graphics().setDepth(12);
      this.birds.push({
        sprite,
        x,
        y,
        vx: (i % 2 === 0 ? 1 : -1) * (26 + (i % 3) * 8),
        vy: Math.sin(i) * 5,
        wingPhase: i * 1.1
      });
    }

    // Spawn 10 micro-pixel butterflies around outer courtyard & stations
    const colors = [0xfef08a, 0xfde68a, 0xe2e8f0, 0xfdba74];
    for (let i = 0; i < 10; i++) {
      const baseX = 160 + ((i * 173) % (this.layout.worldWidth - 320));
      const baseY = 220 + ((i * 151) % (this.layout.worldHeight - 420));
      const sprite = this.scene.add.graphics().setDepth(7);
      this.butterflies.push({
        sprite,
        baseX,
        baseY,
        x: baseX,
        y: baseY,
        phase: i * 0.9,
        speed: 1.6 + (i % 3) * 0.45
      });
      sprite.setData('color', colors[i % colors.length]);
    }
  }

  public update(deltaMs: number): void {
    const dt = deltaMs / 1000;

    for (const b of this.birds) {
      b.x += b.vx * dt;
      b.y += (b.vy + Math.sin(b.wingPhase * 0.7) * 6) * dt;
      b.wingPhase += dt * 9;

      if (b.x < 90) {
        b.x = 90;
        b.vx = Math.abs(b.vx);
      } else if (b.x > this.layout.worldWidth - 90) {
        b.x = this.layout.worldWidth - 90;
        b.vx = -Math.abs(b.vx);
      }

      if (b.y < 95) b.vy = Math.abs(b.vy) || 4;
      else if (b.y > this.layout.worldHeight - 180) b.vy = -(Math.abs(b.vy) || 4);

      const flap = Math.round(Math.sin(b.wingPhase) * 3);
      b.sprite.clear();
      b.sprite.fillStyle(0x1e293b, 0.85);
      // Center body pixel
      b.sprite.fillRect(Math.round(b.x), Math.round(b.y), 2, 2);
      // Left & right wing pixels
      b.sprite.fillRect(Math.round(b.x) - 3, Math.round(b.y) + flap, 3, 2);
      b.sprite.fillRect(Math.round(b.x) + 2, Math.round(b.y) + flap, 3, 2);
    }

    for (const bf of this.butterflies) {
      bf.phase += dt * bf.speed;
      bf.x = bf.baseX + Math.cos(bf.phase) * 18;
      bf.y = bf.baseY + Math.sin(bf.phase * 1.4) * 12;

      const wingOpen = Math.sin(bf.phase * 6) >= 0;
      const color = (bf.sprite.getData('color') as number | undefined) ?? 0xfef08a;

      bf.sprite.clear();
      bf.sprite.fillStyle(color, 0.9);
      if (wingOpen) {
        bf.sprite.fillRect(Math.round(bf.x) - 2, Math.round(bf.y) - 1, 2, 2);
        bf.sprite.fillRect(Math.round(bf.x) + 1, Math.round(bf.y) - 1, 2, 2);
      } else {
        bf.sprite.fillRect(Math.round(bf.x), Math.round(bf.y) - 1, 1, 2);
      }
      bf.sprite.fillStyle(0x334155, 0.85);
      bf.sprite.fillRect(Math.round(bf.x), Math.round(bf.y), 1, 2);
    }
  }

  public destroy(): void {
    for (const b of this.birds) b.sprite.destroy();
    for (const bf of this.butterflies) bf.sprite.destroy();
    this.birds = [];
    this.butterflies = [];
  }
}
