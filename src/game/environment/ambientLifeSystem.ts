import Phaser from 'phaser';
import { WorldLayoutData } from '../map/worldLayout';

interface GlidingBird {
  sprite: Phaser.GameObjects.Sprite;
  wingUpKey: string;
  wingDownKey: string;
  vx: number;
  vy: number;
  flapTimer: number;
  wingUp: boolean;
}

interface FlutterInsect {
  sprite: Phaser.GameObjects.Sprite;
  frameAKey: string;
  frameBKey: string;
  centerX: number;
  centerY: number;
  radiusX: number;
  radiusY: number;
  phase: number;
  speed: number;
  flapTimer: number;
  toggle: boolean;
}

/**
 * Adds micro-pixel ambient wildlife (gliding birds, fluttering butterflies, and
 * hovering bees) plus gentle courtyard highlights so the world feels alive
 * without cluttering or altering real architectural features[span_14](start_span)[span_14](end_span)[span_15](start_span)[span_15](end_span).
 */
export class AmbientLifeSystem {
  private birds: GlidingBird[] = [];
  private insects: FlutterInsect[] = [];
  private pulseGraphics?: Phaser.GameObjects.Graphics;
  private elapsedSec = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly layout: WorldLayoutData
  ) {}

  public spawnAll(): void {
    this.createTextures();
    this.spawnBirds(7);
    this.spawnButterflies(10);
    this.spawnBees(12);
    this.pulseGraphics = this.scene.add.graphics().setDepth(2);
  }

  public update(deltaMs: number): void {
    const dt = deltaMs / 1000;
    this.elapsedSec += dt;

    const { worldWidth, worldHeight } = this.layout;

    // Update birds gliding across the courtyard space
    for (const b of this.birds) {
      b.sprite.x += b.vx * dt;
      b.sprite.y += b.vy * dt + Math.sin(this.elapsedSec * 2 + b.sprite.x * 0.01) * 8 * dt;

      if (b.sprite.x > worldWidth + 60) b.sprite.x = -60;
      if (b.sprite.x < -60) b.sprite.x = worldWidth + 60;
      if (b.sprite.y > worldHeight + 60) b.sprite.y = -60;
      if (b.sprite.y < -60) b.sprite.y = worldHeight + 60;

      b.flapTimer += dt;
      if (b.flapTimer >= 0.24) {
        b.flapTimer = 0;
        b.wingUp = !b.wingUp;
        b.sprite.setTexture(b.wingUp ? b.wingUpKey : b.wingDownKey);
      }
    }

    // Update butterflies and bees fluttering in gentle loops
    for (const ins of this.insects) {
      const t = this.elapsedSec * ins.speed + ins.phase;
      ins.sprite.x = ins.centerX + Math.cos(t) * ins.radiusX;
      ins.sprite.y = ins.centerY + Math.sin(t * 1.4) * ins.radiusY;

      ins.flapTimer += dt;
      if (ins.flapTimer >= 0.11) {
        ins.flapTimer = 0;
        ins.toggle = !ins.toggle;
        ins.sprite.setTexture(ins.toggle ? ins.frameAKey : ins.frameBKey);
      }
    }

    // Subtle soft marble/lantern shimmer around courtyard perimeter
    if (this.pulseGraphics) {
      this.pulseGraphics.clear();
      const alpha = 0.14 + Math.sin(this.elapsedSec * 2.2) * 0.06;
      this.pulseGraphics.fillStyle(0xfde68a, alpha);
      const spots: Array<[number, number]> = [
        [390, 360],
        [1050, 360],
        [390, 1060],
        [1050, 1060],
        [720, 430],
        [720, 1010]
      ];
      for (const [sx, sy] of spots) {
        this.pulseGraphics.fillCircle(sx, sy, 6);
      }
    }
  }

  public destroy(): void {
    for (const b of this.birds) b.sprite.destroy();
    for (const ins of this.insects) ins.sprite.destroy();
    this.pulseGraphics?.destroy();
    this.birds = [];
    this.insects = [];
  }

  private createTextures(): void {
    this.makeCanvasSprite('life_bird_up', 16, 12, (ctx) => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(7, 5, 2, 2);
      ctx.fillRect(2, 2, 5, 2);
      ctx.fillRect(9, 2, 5, 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(4, 4, 3, 1);
      ctx.fillRect(9, 4, 3, 1);
    });

    this.makeCanvasSprite('life_bird_down', 16, 12, (ctx) => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(7, 5, 2, 2);
      ctx.fillRect(3, 6, 4, 2);
      ctx.fillRect(9, 6, 4, 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(4, 5, 3, 1);
      ctx.fillRect(9, 5, 3, 1);
    });

    this.makeCanvasSprite('life_bfly_a', 10, 10, (ctx) => {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(1, 2, 3, 3);
      ctx.fillRect(6, 2, 3, 3);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(2, 2, 1, 1);
      ctx.fillRect(7, 2, 1, 1);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(4, 2, 2, 5);
    });

    this.makeCanvasSprite('life_bfly_b', 10, 10, (ctx) => {
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(2, 3, 2, 2);
      ctx.fillRect(6, 3, 2, 2);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(4, 2, 2, 5);
    });

    this.makeCanvasSprite('life_bee_a', 8, 8, (ctx) => {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(2, 3, 4, 2);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(3, 3, 1, 2);
      ctx.fillRect(5, 3, 1, 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(3, 1, 2, 2);
    });

    this.makeCanvasSprite('life_bee_b', 8, 8, (ctx) => {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(2, 3, 4, 2);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(3, 3, 1, 2);
      ctx.fillRect(5, 3, 1, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, 2, 1, 1);
      ctx.fillRect(5, 2, 1, 1);
    });
  }

  private makeCanvasSprite(
    key: string,
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D) => void
  ): void {
    if (this.scene.textures.exists(key)) return;
    const tex = this.scene.textures.createCanvas(key, w, h);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);
    draw(ctx);
    tex.refresh();
  }

  private spawnBirds(count: number): void {
    for (let i = 0; i < count; i++) {
      const x = ((i * 210) % (this.layout.worldWidth - 120)) + 60;
      const y = ((i * 170 + 120) % (this.layout.worldHeight - 160)) + 80;
      const dir = i % 2 === 0 ? 1 : -1;
      const speed = 34 + (i % 3) * 10;

      const sprite = this.scene.add
        .sprite(x, y, 'life_bird_up')
        .setScale(1.5)
        .setAlpha(0.82)
        .setDepth(8);
      if (dir < 0) sprite.setFlipX(true);

      this.birds.push({
        sprite,
        wingUpKey: 'life_bird_up',
        wingDownKey: 'life_bird_down',
        vx: dir * speed,
        vy: (i % 2 === 0 ? 1 : -1) * 7,
        flapTimer: i * 0.06,
        wingUp: true
      });
    }
  }

  private spawnButterflies(count: number): void {
    const anchors: Array<[number, number]> = [
      [340, 320],
      [1100, 320],
      [340, 1120],
      [1100, 1120],
      [540, 480],
      [900, 480],
      [540, 960],
      [900, 960],
      [280, 720],
      [1160, 720]
    ];

    for (let i = 0; i < count; i++) {
      const [cx, cy] = anchors[i % anchors.length];
      const sprite = this.scene.add
        .sprite(cx, cy, 'life_bfly_a')
        .setScale(1.35)
        .setDepth(7);

      this.insects.push({
        sprite,
        frameAKey: 'life_bfly_a',
        frameBKey: 'life_bfly_b',
        centerX: cx,
        centerY: cy,
        radiusX: 22 + (i % 3) * 8,
        radiusY: 16 + (i % 2) * 7,
        phase: i * 0.9,
        speed: 1.1 + (i % 3) * 0.25,
        flapTimer: 0,
        toggle: true
      });
    }
  }

  private spawnBees(count: number): void {
    for (let i = 0; i < count; i++) {
      const cx = 300 + ((i * 97) % 840);
      const cy = 300 + ((i * 131) % 840);
      const sprite = this.scene.add
        .sprite(cx, cy, 'life_bee_a')
        .setScale(1.2)
        .setDepth(7);

      this.insects.push({
        sprite,
        frameAKey: 'life_bee_a',
        frameBKey: 'life_bee_b',
        centerX: cx,
        centerY: cy,
        radiusX: 14 + (i % 3) * 5,
        radiusY: 12 + (i % 2) * 5,
        phase: i * 1.3,
        speed: 1.8 + (i % 3) * 0.35,
        flapTimer: 0,
        toggle: true
      });
    }
  }
}
