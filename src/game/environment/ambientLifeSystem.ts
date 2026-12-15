import Phaser from 'phaser';

interface AmbientBird {
  gfx: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  wingPhase: number;
}

interface AmbientButterfly {
  gfx: Phaser.GameObjects.Graphics;
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  phase: number;
  speed: number;
  color: number;
}

export class AmbientLifeSystem {
  private birds: AmbientBird[] = [];
  private butterflies: AmbientButterfly[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly boundsWidth: number,
    private readonly boundsHeight: number
  ) {}

  public spawnAll(birdCount = 8, butterflyCount = 12): void {
    for (let i = 0; i < birdCount; i++) {
      const x = 140 + ((i * 149) % Math.max(200, this.boundsWidth - 280));
      const y = 140 + ((i * 107) % Math.max(200, this.boundsHeight - 360));
      this.birds.push({
        gfx: this.scene.add.graphics().setDepth(12),
        x,
        y,
        vx: (i % 2 === 0 ? 1 : -1) * (28 + (i % 3) * 8),
        vy: Math.cos(i) * 5,
        wingPhase: i * 1.2
      });
    }

    const palette = [0xfef08a, 0xfde68a, 0xf8fafc, 0xfdba74];
    for (let i = 0; i < butterflyCount; i++) {
      const baseX = 160 + ((i * 167) % Math.max(220, this.boundsWidth - 320));
      const baseY = 220 + ((i * 139) % Math.max(220, this.boundsHeight - 380));
      this.butterflies.push({
        gfx: this.scene.add.graphics().setDepth(7),
        baseX,
        baseY,
        x: baseX,
        y: baseY,
        phase: i * 0.85,
        speed: 1.7 + (i % 3) * 0.4,
        color: palette[i % palette.length]
      });
    }
  }

  public update(deltaMs: number): void {
    const dt = deltaMs / 1000;

    for (const b of this.birds) {
      b.x += b.vx * dt;
      b.y += (b.vy + Math.sin(b.wingPhase * 0.65) * 6) * dt;
      b.wingPhase += dt * 9.5;

      if (b.x < 90) {
        b.x = 90;
        b.vx = Math.abs(b.vx);
      } else if (b.x > this.boundsWidth - 90) {
        b.x = this.boundsWidth - 90;
        b.vx = -Math.abs(b.vx);
      }

      if (b.y < 95) b.vy = Math.abs(b.vy) || 4;
      else if (b.y > this.boundsHeight - 160) b.vy = -(Math.abs(b.vy) || 4);

      const flap = Math.round(Math.sin(b.wingPhase) * 3);
      const bx = Math.round(b.x);
      const by = Math.round(b.y);

      b.gfx.clear();
      b.gfx.fillStyle(0x1e293b, 0.88);
      b.gfx.fillRect(bx, by, 2, 2);
      b.gfx.fillRect(bx - 3, by + flap, 3, 2);
      b.gfx.fillRect(bx + 2, by + flap, 3, 2);
    }

    for (const bf of this.butterflies) {
      bf.phase += dt * bf.speed;
      bf.x = bf.baseX + Math.cos(bf.phase) * 18;
      bf.y = bf.baseY + Math.sin(bf.phase * 1.4) * 12;

      const wingOpen = Math.sin(bf.phase * 6) >= 0;
      const fx = Math.round(bf.x);
      const fy = Math.round(bf.y);

      bf.gfx.clear();
      bf.gfx.fillStyle(bf.color, 0.92);
      if (wingOpen) {
        bf.gfx.fillRect(fx - 2, fy - 1, 2, 2);
        bf.gfx.fillRect(fx + 1, fy - 1, 2, 2);
      } else {
        bf.gfx.fillRect(fx, fy - 1, 1, 2);
      }
      bf.gfx.fillStyle(0x334155, 0.85);
      bf.gfx.fillRect(fx, fy, 1, 2);
    }
  }

  public destroy(): void {
    for (const b of this.birds) b.gfx.destroy();
    for (const bf of this.butterflies) bf.gfx.destroy();
    this.birds = [];
    this.butterflies = [];
  }
}
