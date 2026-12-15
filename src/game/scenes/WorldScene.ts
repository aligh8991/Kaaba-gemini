import Phaser from 'phaser';
import { getStrings, LocaleCode } from '../../i18n/strings';
import { EventBus, GameEvents } from '../events/EventBus';
import { CourtyardArtGenerator } from '../art/courtyardArtGenerator';
import {
  CharacterAppearanceConfig,
  DEFAULT_APPEARANCE,
  generateCharacterSprites
} from '../character/characterAppearance';
import { RoamingNpcSystem } from '../npc/npcSystem';
import {
  computeLightingForHour,
  formatHourClock,
  getMakkahHourFloat
} from '../environment/dayNightSystem';
import { AmbientAudioSystem, AudioCategoryId } from '../audio/ambientAudioSystem';
import {
  findGridPath,
  gridPathToWorldWaypoints,
  WorldPoint
} from '../map/pathfinding';
import {
  createCourtyardLayout,
  findNearestWalkableCell,
  WorldLayoutData
} from '../map/worldLayout';

export class WorldScene extends Phaser.Scene {
  private layout!: WorldLayoutData;
  private player?: Phaser.GameObjects.Sprite;
  private playerSprites?: { idleKey: string; walkAKey: string; walkBKey: string };
  private targetMarker?: Phaser.GameObjects.Graphics;
  private lightingOverlay?: Phaser.GameObjects.Rectangle;
  private npcSystem?: RoamingNpcSystem;
  private audioSystem = new AmbientAudioSystem();

  private waypoints: WorldPoint[] = [];
  private readonly moveSpeed = 145;
  private walkAnimTimer = 0;
  private walkStepFlag = false;
  private footstepSoundTimer = 0;

  // Makkah time vs manual toggle
  private useMakkahTime = true;
  private manualHour = 12;
  private timeBadgeText?: Phaser.GameObjects.Text;
  private panelContainer?: Phaser.GameObjects.Container;
  private panelOpen = false;

  // Pinch-to-zoom & pointer tracking state
  private activePointers = new Map<number, { x: number; y: number }>();
  private isPinching = false;
  private lastPinchDistance = 0;
  private pointerDownPos: { x: number; y: number; time: number } | null = null;
  private readonly minZoom = 0.45;
  private readonly maxZoom = 2.2;

  constructor() {
    super({ key: 'WorldScene' });
  }

  public create(): void {
    this.layout = createCourtyardLayout();
    this.waypoints = [];
    this.activePointers.clear();
    this.isPinching = false;
    this.panelOpen = false;
    this.useMakkahTime = true;
    this.manualHour = getMakkahHourFloat();

    const { width, height } = this.scale;
    const locale = (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';
    const strings = getStrings(locale);
    const appearance =
      (this.game.registry.get('appearance') as CharacterAppearanceConfig | undefined) ??
      DEFAULT_APPEARANCE;

    this.cameras.main.setBounds(0, 0, this.layout.worldWidth, this.layout.worldHeight);
    this.cameras.main.setZoom(0.85);

    // 1. Ground & courtyard micro-pixel layer
    const groundKey = CourtyardArtGenerator.generateCourtyardGround(this, this.layout);
    this.add.image(0, 0, groundKey).setOrigin(0, 0).setDepth(0);

    // 2. Architectural structures, arcades & columns
    this.layout.obstacles.forEach((obs) => {
      if (obs.kind === 'kaaba') {
        const kaabaKey = CourtyardArtGenerator.generateKaabaTexture(this, obs.w, obs.h);
        this.add
          .image(obs.x + obs.w / 2, obs.y + obs.h / 2, kaabaKey)
          .setOrigin(0.5, 0.5)
          .setDepth(3);
      } else {
        const texKey = `micro_${obs.kind}_${obs.w}x${obs.h}`;
        CourtyardArtGenerator.generateStructureTexture(this, obs.w, obs.h, obs.kind, texKey);
        this.add
          .image(obs.x + obs.w / 2, obs.y + obs.h / 2, texKey)
          .setOrigin(0.5, 0.5)
          .setDepth(obs.kind === 'column' ? 2 : 1);
      }
    });

    // 3. Target destination indicator
    this.targetMarker = this.add.graphics().setDepth(4);

    // 4. Non-interactive roaming NPCs
    this.npcSystem = new RoamingNpcSystem(this, this.layout);
    this.npcSystem.spawnCrowd(10);

    // 5. Player character with selected appearance
    this.playerSprites = generateCharacterSprites(this, appearance, 'player_world');
    this.player = this.add
      .sprite(this.layout.spawnX, this.layout.spawnY, this.playerSprites.idleKey)
      .setOrigin(0.5, 0.78)
      .setDepth(5);

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

    // 6. Day/night atmospheric lighting overlay
    this.lightingOverlay = this.add
      .rectangle(0, 0, width * 2, height * 2, 0x000000, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(15);
    this.applyLighting(locale);

    // 7. Input listeners & HUD
    this.setupInputHandlers();
    this.createHud(width, height, locale, strings.backToMenu, strings.worldHint);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupInputHandlers();
      this.npcSystem?.destroy();
      this.audioSystem.destroy();
    });
  }

  public update(_time: number, delta: number): void {
    const dtSeconds = delta / 1000;
    const locale = (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';

    this.npcSystem?.update(delta);
    this.applyLighting(locale);

    if (!this.player || !this.playerSprites) return;

    if (this.waypoints.length === 0) {
      this.player.setTexture(this.playerSprites.idleKey);
      this.walkAnimTimer = 0;
      this.footstepSoundTimer = 0;
      return;
    }

    const next = this.waypoints[0];
    const dx = next.x - this.player.x;
    const dy = next.y - this.player.y;
    const dist = Math.hypot(dx, dy);
    const step = this.moveSpeed * dtSeconds;

    if (dx < -0.5) this.player.setFlipX(true);
    else if (dx > 0.5) this.player.setFlipX(false);

    if (dist <= step || dist < 1.5) {
      this.player.x = next.x;
      this.player.y = next.y;
      this.waypoints.shift();
      if (this.waypoints.length === 0) {
        this.targetMarker?.clear();
        this.player.setTexture(this.playerSprites.idleKey);
      }
    } else {
      this.player.x += (dx / dist) * step;
      this.player.y += (dy / dist) * step;

      this.walkAnimTimer += dtSeconds;
      if (this.walkAnimTimer >= 0.16) {
        this.walkAnimTimer = 0;
        this.walkStepFlag = !this.walkStepFlag;
        this.player.setTexture(
          this.walkStepFlag ? this.playerSprites.walkAKey : this.playerSprites.walkBKey
        );
      }

      this.footstepSoundTimer += dtSeconds;
      if (this.footstepSoundTimer >= 0.32) {
        this.footstepSoundTimer = 0;
        this.audioSystem.playFootstep();
      }
    }
  }

  private applyLighting(locale: LocaleCode): void {
    const activeHour = this.useMakkahTime ? getMakkahHourFloat() : this.manualHour;
    const state = computeLightingForHour(activeHour);

    if (this.lightingOverlay) {
      this.lightingOverlay.setFillStyle(state.overlayColor, state.overlayAlpha);
    }

    if (this.timeBadgeText) {
      const modeTag = this.useMakkahTime
        ? locale === 'ar'
          ? 'مكة'
          : 'Makkah'
        : locale === 'ar'
          ? 'يدوي'
          : 'Manual';
      const phase = locale === 'ar' ? state.phaseLabelAr : state.phaseLabelEn;
      this.timeBadgeText.setText(`${modeTag} ${formatHourClock(activeHour)} • ${phase}`);
    }
  }

  private setupInputHandlers(): void {
    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.on('pointermove', this.handlePointerMove, this);
    this.input.on('pointerup', this.handlePointerUp, this);
    this.input.on('wheel', this.handleWheelZoom, this);
  }

  private cleanupInputHandlers(): void {
    this.input.off('pointerdown', this.handlePointerDown, this);
    this.input.off('pointermove', this.handlePointerMove, this);
    this.input.off('pointerup', this.handlePointerUp, this);
    this.input.off('wheel', this.handleWheelZoom, this);
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    this.audioSystem.unlock();
    this.activePointers.set(pointer.id, { x: pointer.x, y: pointer.y });

    if (this.activePointers.size >= 2) {
      this.isPinching = true;
      this.pointerDownPos = null;
      const pts = Array.from(this.activePointers.values());
      this.lastPinchDistance = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      return;
    }

    if (!this.isPinching) {
      this.pointerDownPos = { x: pointer.x, y: pointer.y, time: this.time.now };
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.activePointers.has(pointer.id)) return;
    this.activePointers.set(pointer.id, { x: pointer.x, y: pointer.y });

    if (this.activePointers.size >= 2) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (this.lastPinchDistance > 4) {
        const scaleFactor = dist / this.lastPinchDistance;
        const currentZoom = this.cameras.main.zoom;
        const nextZoom = Phaser.Math.Clamp(
          currentZoom * scaleFactor,
          this.minZoom,
          this.maxZoom
        );
        this.cameras.main.setZoom(nextZoom);
      }
      this.lastPinchDistance = dist;
    }
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    const downInfo = this.pointerDownPos;
    this.activePointers.delete(pointer.id);

    if (this.activePointers.size < 2) {
      this.isPinching = false;
      this.lastPinchDistance = 0;
    }

    if (this.isPinching || !downInfo || this.activePointers.size > 0 || this.panelOpen) {
      this.pointerDownPos = null;
      return;
    }

    const movedDist = Math.hypot(pointer.x - downInfo.x, pointer.y - downInfo.y);
    const elapsed = this.time.now - downInfo.time;
    this.pointerDownPos = null;

    if (movedDist < 16 && elapsed < 450) {
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.requestMoveToWorldPoint(worldPt.x, worldPt.y);
    }
  }

  private handleWheelZoom(
    _pointer: Phaser.Input.Pointer,
    _gameObjects: Phaser.GameObjects.GameObject[],
    _dx: number,
    dy: number
  ): void {
    const step = dy > 0 ? -0.1 : 0.1;
    const nextZoom = Phaser.Math.Clamp(
      this.cameras.main.zoom + step,
      this.minZoom,
      this.maxZoom
    );
    this.cameras.main.setZoom(nextZoom);
  }

  private requestMoveToWorldPoint(targetX: number, targetY: number): void {
    if (!this.player) return;

    const cellSize = this.layout.navCellSize;
    const startCol = Math.floor(this.player.x / cellSize);
    const startRow = Math.floor(this.player.y / cellSize);
    const rawGoalCol = Math.floor(targetX / cellSize);
    const rawGoalRow = Math.floor(targetY / cellSize);

    const startCell = findNearestWalkableCell(this.layout.walkableGrid, startCol, startRow, 4);
    const goalCell = findNearestWalkableCell(this.layout.walkableGrid, rawGoalCol, rawGoalRow, 6);

    if (!startCell || !goalCell) {
      this.waypoints = [];
      this.targetMarker?.clear();
      return;
    }

    const gridPath = findGridPath(this.layout.walkableGrid, startCell, goalCell);
    this.waypoints = gridPathToWorldWaypoints(gridPath, cellSize);

    if (this.waypoints.length > 0 && this.targetMarker) {
      const dest = this.waypoints[this.waypoints.length - 1];
      this.targetMarker.clear();
      this.targetMarker.lineStyle(2, 0xd4af37, 0.9);
      this.targetMarker.strokeCircle(dest.x, dest.y, 10);
    } else {
      this.targetMarker?.clear();
    }
  }

  private createHud(
    width: number,
    height: number,
    locale: LocaleCode,
    menuLabel: string,
    hintLabel: string
  ): void {
    const strings = getStrings(locale);

    // Top-left MENU button
    const btnW = 96;
    const btnH = 36;
    const btnX = 14;
    const btnY = 14;

    const btnBg = this.add.graphics().setScrollFactor(0).setDepth(20);
    btnBg.fillStyle(0x132033, 0.92);
    btnBg.fillRoundedRect(btnX, btnY, btnW, btnH, 8);
    btnBg.lineStyle(1, 0xd4af37, 0.65);
    btnBg.strokeRoundedRect(btnX, btnY, btnW, btnH, 8);

    this.add
      .text(btnX + btnW / 2, btnY + btnH / 2, menuLabel, {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#e5c158'
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(21);

    const menuHit = this.add
      .zone(btnX + btnW / 2, btnY + btnH / 2, btnW, btnH)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(22)
      .setInteractive({ useHandCursor: true });

    menuHit.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
    });
    menuHit.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      EventBus.emit(GameEvents.RETURN_MENU);
      this.scene.start('MenuScene');
    });

    // Top-right Time & Audio drawer toggle button
    const ctrlW = 168;
    const ctrlH = 36;
    const ctrlX = width - ctrlW - 14;
    const ctrlY = 14;

    const ctrlBg = this.add.graphics().setScrollFactor(0).setDepth(20);
    ctrlBg.fillStyle(0x132033, 0.92);
    ctrlBg.fillRoundedRect(ctrlX, ctrlY, ctrlW, ctrlH, 8);
    ctrlBg.lineStyle(1, 0xd4af37, 0.55);
    ctrlBg.strokeRoundedRect(ctrlX, ctrlY, ctrlW, ctrlH, 8);

    this.timeBadgeText = this.add
      .text(ctrlX + ctrlW / 2, ctrlY + ctrlH / 2, '', {
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f8fafc'
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(21);
    this.applyLighting(locale);

    const ctrlHit = this.add
      .zone(ctrlX + ctrlW / 2, ctrlY + ctrlH / 2, ctrlW, ctrlH)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(22)
      .setInteractive({ useHandCursor: true });

    ctrlHit.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.audioSystem.unlock();
    });
    ctrlHit.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.panelOpen = !this.panelOpen;
      this.rebuildControlPanel(width, locale, strings);
    });

    // Bottom hint banner
    const hintBg = this.add.graphics().setScrollFactor(0).setDepth(20);
    const hintW = Math.min(340, width - 32);
    const hintH = 32;
    const hintX = (width - hintW) / 2;
    const hintY = height - hintH - 14;

    hintBg.fillStyle(0x0b1320, 0.82);
    hintBg.fillRoundedRect(hintX, hintY, hintW, hintH, 8);
    hintBg.lineStyle(1, 0xd4af37, 0.35);
    hintBg.strokeRoundedRect(hintX, hintY, hintW, hintH, 8);

    this.add
      .text(width / 2, hintY + hintH / 2, hintLabel, {
        fontSize: '12px',
        color: '#e2e8f0'
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(21);
  }

  private rebuildControlPanel(
    width: number,
    locale: LocaleCode,
    strings: ReturnType<typeof getStrings>
  ): void {
    this.panelContainer?.destroy(true);
    this.panelContainer = undefined;

    if (!this.panelOpen) return;

    const pw = Math.min(360, width - 28);
    const ph = 310;
    const px = (width - pw) / 2;
    const py = 62;

    const container = this.add.container(0, 0).setScrollFactor(0).setDepth(25);
    const bg = this.add.graphics();
    bg.fillStyle(0x132033, 0.97);
    bg.fillRoundedRect(px, py, pw, ph, 14);
    bg.lineStyle(1.5, 0xd4af37, 0.65);
    bg.strokeRoundedRect(px, py, pw, ph, 14);
    container.add(bg);

    // Block clicks inside drawer from moving character
    const blocker = this.add.zone(px + pw / 2, py + ph / 2, pw, ph).setInteractive();
    blocker.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.audioSystem.unlock();
    });
    blocker.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
    });
    container.add(blocker);

    container.add(
      this.add
        .text(px + pw / 2, py + 20, strings.audioPanelTitle, {
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#e5c158'
        })
        .setOrigin(0.5)
    );

    // Time mode toggle (Makkah Time vs Manual Time)
    const modeBtnW = 140;
    const modeBtnH = 30;
    const modeBtnX = px + 16;
    const modeBtnY = py + 44;

    const modeBg = this.add.graphics();
    modeBg.fillStyle(0x1e314d, 1);
    modeBg.fillRoundedRect(modeBtnX, modeBtnY, modeBtnW, modeBtnH, 7);
    modeBg.lineStyle(1, 0xd4af37, 0.5);
    modeBg.strokeRoundedRect(modeBtnX, modeBtnY, modeBtnW, modeBtnH, 7);
    container.add(modeBg);

    container.add(
      this.add
        .text(
          modeBtnX + modeBtnW / 2,
          modeBtnY + modeBtnH / 2,
          this.useMakkahTime ? strings.makkahTimeMode : strings.manualTimeMode,
          { fontSize: '12px', fontStyle: 'bold', color: '#f8fafc' }
        )
        .setOrigin(0.5)
    );

    const modeHit = this.add
      .zone(modeBtnX + modeBtnW / 2, modeBtnY + modeBtnH / 2, modeBtnW, modeBtnH)
      .setInteractive();
    modeHit.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.useMakkahTime = !this.useMakkahTime;
      if (this.useMakkahTime) {
        this.manualHour = getMakkahHourFloat();
      }
      this.applyLighting(locale);
      this.rebuildControlPanel(width, locale, strings);
    });
    container.add(modeHit);

    // Step manual hour (+3h) button
    const stepBtnW = 150;
    const stepBtnH = 30;
    const stepBtnX = px + pw - stepBtnW - 16;
    const stepBtnY = py + 44;

    const stepBg = this.add.graphics();
    stepBg.fillStyle(this.useMakkahTime ? 0x152236 : 0xd4af37, 1);
    stepBg.fillRoundedRect(stepBtnX, stepBtnY, stepBtnW, stepBtnH, 7);
    container.add(stepBg);

    container.add(
      this.add
        .text(
          stepBtnX + stepBtnW / 2,
          stepBtnY + stepBtnH / 2,
          locale === 'ar' ? '+3 ساعات (وقت يدوي)' : '+3h Manual Hour',
          {
            fontSize: '11px',
            fontStyle: 'bold',
            color: this.useMakkahTime ? '#64748b' : '#0b1320'
          }
        )
        .setOrigin(0.5)
    );

    const stepHit = this.add
      .zone(stepBtnX + stepBtnW / 2, stepBtnY + stepBtnH / 2, stepBtnW, stepBtnH)
      .setInteractive();
    stepHit.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.useMakkahTime = false;
      this.manualHour = (this.manualHour + 3) % 24;
      this.applyLighting(locale);
      this.rebuildControlPanel(width, locale, strings);
    });
    container.add(stepHit);

    // Audio categories with independent volume step & mute buttons
    const categories: Array<{ id: AudioCategoryId; label: string }> = [
      { id: 'footsteps', label: strings.catFootsteps },
      { id: 'crowd', label: strings.catCrowd },
      { id: 'wind', label: strings.catWind },
      { id: 'mosque', label: strings.catMosque }
    ];

    categories.forEach((cat, idx) => {
      const rowY = py + 104 + idx * 46;
      const st = this.audioSystem.state[cat.id];
      const pct = Math.round(st.volume * 100);

      container.add(
        this.add.text(px + 16, rowY - 8, `${cat.label}: ${pct}%`, {
          fontSize: '12px',
          color: '#f8fafc'
        })
      );

      // Volume cycle button (25% -> 50% -> 80% -> 100%)
      const volW = 68;
      const volH = 28;
      const volX = px + pw - 146;
      const volBg = this.add.graphics();
      volBg.fillStyle(0x1e314d, 1);
      volBg.fillRoundedRect(volX, rowY - 12, volW, volH, 6);
      container.add(volBg);

      container.add(
        this.add
          .text(volX + volW / 2, rowY + 2, 'VOL +', {
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#e5c158'
          })
          .setOrigin(0.5)
      );

      const volHit = this.add.zone(volX + volW / 2, rowY + 2, volW, volH).setInteractive();
      volHit.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
        ev.stopPropagation();
        this.audioSystem.unlock();
        const nextVol = st.volume >= 0.99 ? 0.25 : Math.min(1, st.volume + 0.25);
        this.audioSystem.setCategoryVolume(cat.id, nextVol);
        this.rebuildControlPanel(width, locale, strings);
      });
      container.add(volHit);

      // Mute toggle button
      const muteW = 62;
      const muteH = 28;
      const muteX = px + pw - 72;
      const muteBg = this.add.graphics();
      muteBg.fillStyle(st.muted ? 0x7f1d1d : 0x1e314d, 1);
      muteBg.fillRoundedRect(muteX, rowY - 12, muteW, muteH, 6);
      container.add(muteBg);

      container.add(
        this.add
          .text(muteX + muteW / 2, rowY + 2, st.muted ? strings.muteLabel : strings.unmuteLabel, {
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#f8fafc'
          })
          .setOrigin(0.5)
      );

      const muteHit = this.add
        .zone(muteX + muteW / 2, rowY + 2, muteW, muteH)
        .setInteractive();
      muteHit.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
        ev.stopPropagation();
        this.audioSystem.unlock();
        this.audioSystem.toggleCategoryMute(cat.id);
        this.rebuildControlPanel(width, locale, strings);
      });
      container.add(muteHit);
    });

    this.panelContainer = container;
  }
}
