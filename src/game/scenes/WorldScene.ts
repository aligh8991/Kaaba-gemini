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
import { AmbientLifeSystem } from '../environment/ambientLifeSystem';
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

const UI_FONT =
  '"Inter", "Noto Sans Arabic", "Noto Naskh Arabic", system-ui, -apple-system, sans-serif';

export class WorldScene extends Phaser.Scene {
  private layout!: WorldLayoutData;
  private player?: Phaser.GameObjects.Sprite;
  private playerSprites?: { idleKey: string; walkAKey: string; walkBKey: string };
  private targetMarker?: Phaser.GameObjects.Graphics;
  private lightingOverlay?: Phaser.GameObjects.Rectangle;
  private npcSystem?: RoamingNpcSystem;
  private ambientLife?: AmbientLifeSystem;
  private audioSystem = new AmbientAudioSystem();

  private waypoints: WorldPoint[] = [];
  private readonly moveSpeed = 150;
  private walkAnimTimer = 0;
  private walkStepFlag = false;
  private footstepSoundTimer = 0;

  // Makkah time vs manual day/night toggle
  private useMakkahTime = true;
  private manualHour = 12;
  private timeBadgeText?: Phaser.GameObjects.Text;
  private dayNightToggleText?: Phaser.GameObjects.Text;
  private panelContainer?: Phaser.GameObjects.Container;
  private panelOpen = false;

  // Pinch-to-zoom & pointer tracking state
  private activePointers = new Map<number, { x: number; y: number }>();
  private isPinching = false;
  private lastPinchDistance = 0;
  private pointerDownPos: { x: number; y: number; time: number } | null = null;
  private readonly minZoom = 0.4;
  private readonly maxZoom = 2.5;

  constructor() {
    super({ key: 'WorldScene' });
  }

  public create(): void {
    this.layout = createCourtyardLayout();
    this.waypoints = [];
    this.activePointers.clear();
    this.isPinching = false;
    this.lastPinchDistance = 0;
    this.panelOpen = false;
    this.useMakkahTime = true;
    this.manualHour = getMakkahHourFloat();

    // Ensure multi-touch pointers are available on mobile browsers
    this.input.addPointer(2);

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
    this.npcSystem.spawnCrowd(26);

    // 5. Living environment
    this.ambientLife = new AmbientLifeSystem(this, this.layout);
    this.ambientLife.spawnAll();

    // 6. Player character with selected appearance
    this.playerSprites = generateCharacterSprites(this, appearance, 'player_world');
    this.player = this.add
      .sprite(this.layout.spawnX, this.layout.spawnY, this.playerSprites.idleKey)
      .setOrigin(0.5, 0.78)
      .setDepth(5);

    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);

    // 7. Day/night atmospheric lighting overlay
    this.lightingOverlay = this.add
      .rectangle(0, 0, this.layout.worldWidth, this.layout.worldHeight, 0x000000, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setSize(width * 2, height * 2)
      .setDepth(15);
    this.applyLighting(locale);

    // 8. Input listeners & HUD
    this.setupInputHandlers();
    this.createHud(width, height, locale, strings.backToMenu, strings.worldHint);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanupInputHandlers();
      this.npcSystem?.destroy();
      this.ambientLife?.destroy();
      this.audioSystem.destroy();
    });
  }

  public update(_time: number, delta: number): void {
    const dtSeconds = delta / 1000;
    const locale = (this.game.registry.get('locale') as LocaleCode | undefined) ?? 'en';

    this.npcSystem?.update(delta);
    this.ambientLife?.update(delta);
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

  private toggleDayNightMode(locale: LocaleCode): void {
    const activeHour = this.useMakkahTime ? getMakkahHourFloat() : this.manualHour;
    const currentlyNight = activeHour < 6 || activeHour >= 18.5;
    this.useMakkahTime = false;
    // Switch cleanly between midday (12:00) and night (22:30)
    this.manualHour = currentlyNight ? 12.0 : 22.5;
    this.applyLighting(locale);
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

    if (this.dayNightToggleText) {
      const isNight = activeHour < 6 || activeHour >= 18.5;
      this.dayNightToggleText.setText(
        locale === 'ar' ? (isNight ? 'نهار' : 'ليل') : isNight ? 'Day' : 'Night'
      );
    }
  }

  private createHudText(
    x: number,
    y: number,
    text: string,
    fontSize: number,
    color = '#f8fafc'
  ): Phaser.GameObjects.Text {
    const t = this.add
      .text(x, y, text, {
        fontFamily: UI_FONT,
        fontSize: `${fontSize}px`,
        fontStyle: '600',
        color,
        padding: { x: 4, y: 2 }
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    t.setResolution(Math.max(2, window.devicePixelRatio || 2));
    return t;
  }

  private setupInputHandlers(): void {
    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.on('pointermove', this.handlePointerMove, this);
    this.input.on('pointerup', this.handlePointerUp, this);
    this.input.on('pointerupoutside', this.handlePointerUp, this);
    this.input.on('wheel', this.handleWheelZoom, this);
  }

  private cleanupInputHandlers(): void {
    this.input.off('pointerdown', this.handlePointerDown, this);
    this.input.off('pointermove', this.handlePointerMove, this);
    this.input.off('pointerup', this.handlePointerUp, this);
    this.input.off('pointerupoutside', this.handlePointerUp, this);
    this.input.off('wheel', this.handleWheelZoom, this);
  }

  private getTwoPointerDistance(): number | null {
    const entries = Array.from(this.activePointers.values());
    if (entries.length < 2) return null;
    return Math.hypot(entries[1].x - entries[0].x, entries[1].y - entries[0].y);
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    this.audioSystem.unlock();
    this.activePointers.set(pointer.id, { x: pointer.x, y: pointer.y });

    const pinchDist = this.getTwoPointerDistance();
    if (pinchDist !== null) {
      this.isPinching = true;
      this.pointerDownPos = null;
      this.lastPinchDistance = Math.max(1, pinchDist);
      return;
    }

    if (!this.isPinching) {
      this.pointerDownPos = { x: pointer.x, y: pointer.y, time: this.time.now };
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.activePointers.has(pointer.id)) return;
    this.activePointers.set(pointer.id, { x: pointer.x, y: pointer.y });

    const pinchDist = this.getTwoPointerDistance();
    if (pinchDist !== null) {
      this.isPinching = true;
      this.pointerDownPos = null;

      if (this.lastPinchDistance > 4 && pinchDist > 4) {
        const ratio = pinchDist / this.lastPinchDistance;
        const clampedRatio = Phaser.Math.Clamp(ratio, 0.75, 1.35);
        const nextZoom = Phaser.Math.Clamp(
          this.cameras.main.zoom * clampedRatio,
          this.minZoom,
          this.maxZoom
        );
        this.cameras.main.setZoom(nextZoom);
      }
      this.lastPinchDistance = pinchDist;
    }
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    const downInfo = this.pointerDownPos;
    this.activePointers.delete(pointer.id);

    const remainingDist = this.getTwoPointerDistance();
    if (remainingDist !== null) {
      this.lastPinchDistance = remainingDist;
      return;
    }

    const wasPinching = this.isPinching;
    this.isPinching = false;
    this.lastPinchDistance = 0;

    if (wasPinching || !downInfo || this.activePointers.size > 0 || this.panelOpen) {
      this.pointerDownPos = null;
      return;
    }

    const movedDist = Math.hypot(pointer.x - downInfo.x, pointer.y - downInfo.y);
    const elapsed = this.time.now - downInfo.time;
    this.pointerDownPos = null;

    if (movedDist < 18 && elapsed < 500) {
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
    const step = dy > 0 ? -0.12 : 0.12;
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
      this.targetMarker.lineStyle(2.5, 0xfacc15, 0.95);
      this.targetMarker.strokeCircle(dest.x, dest.y, 11);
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
    const btnW = 92;
    const btnH = 44;
    const btnX = 12;
    const btnY = 14;

    const btnBg = this.add.graphics().setScrollFactor(0).setDepth(20);
    btnBg.fillStyle(0x0b1320, 0.94);
    btnBg.fillRoundedRect(btnX, btnY, btnW, btnH, 10);
    btnBg.lineStyle(1.5, 0xeab308, 0.85);
    btnBg.strokeRoundedRect(btnX, btnY, btnW, btnH, 10);

    this.createHudText(btnX + btnW / 2, btnY + btnH / 2, menuLabel, 15, '#facc15').setDepth(21);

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

    // Top-right Day/Night toggle button + Time/Audio drawer button
    const toggleW = 62;
    const ctrlW = Math.min(182, Math.max(128, width - btnX - btnW - toggleW - 28));
    const btnHTop = 44;
    const ctrlX = width - ctrlW - 12;
    const toggleX = ctrlX - toggleW - 6;
    const ctrlY = 14;

    // Quick Day / Night toggle button
    const toggleBg = this.add.graphics().setScrollFactor(0).setDepth(20);
    toggleBg.fillStyle(0x172554, 0.96);
    toggleBg.fillRoundedRect(toggleX, ctrlY, toggleW, btnHTop, 10);
    toggleBg.lineStyle(1.5, 0xfacc15, 0.8);
    toggleBg.strokeRoundedRect(toggleX, ctrlY, toggleW, btnHTop, 10);

    this.dayNightToggleText = this.createHudText(
      toggleX + toggleW / 2,
      ctrlY + btnHTop / 2,
      locale === 'ar' ? 'ليل' : 'Night',
      14,
      '#fde047'
    ).setDepth(21);

    const toggleHit = this.add
      .zone(toggleX + toggleW / 2, ctrlY + btnHTop / 2, toggleW, btnHTop)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(22)
      .setInteractive({ useHandCursor: true });

    toggleHit.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.audioSystem.unlock();
    });
    toggleHit.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.toggleDayNightMode(locale);
    });

    // Time & Audio panel button
    const ctrlBg = this.add.graphics().setScrollFactor(0).setDepth(20);
    ctrlBg.fillStyle(0x0b1320, 0.94);
    ctrlBg.fillRoundedRect(ctrlX, ctrlY, ctrlW, btnHTop, 10);
    ctrlBg.lineStyle(1.5, 0xeab308, 0.75);
    ctrlBg.strokeRoundedRect(ctrlX, ctrlY, ctrlW, btnHTop, 10);

    this.timeBadgeText = this.createHudText(
      ctrlX + ctrlW / 2,
      ctrlY + btnHTop / 2,
      '',
      13,
      '#f8fafc'
    ).setDepth(21);
    this.applyLighting(locale);

    const ctrlHit = this.add
      .zone(ctrlX + ctrlW / 2, ctrlY + btnHTop / 2, ctrlW, btnHTop)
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
    const hintW = Math.min(380, width - 24);
    const hintH = 40;
    const hintX = (width - hintW) / 2;
    const hintY = height - hintH - 14;

    hintBg.fillStyle(0x0b1320, 0.92);
    hintBg.fillRoundedRect(hintX, hintY, hintW, hintH, 10);
    hintBg.lineStyle(1.5, 0xeab308, 0.55);
    hintBg.strokeRoundedRect(hintX, hintY, hintW, hintH, 10);

    this.createHudText(width / 2, hintY + hintH / 2, hintLabel, 14, '#f8fafc').setDepth(21);
  }

  private rebuildControlPanel(
    width: number,
    locale: LocaleCode,
    strings: ReturnType<typeof getStrings>
  ): void {
    this.panelContainer?.destroy(true);
    this.panelContainer = undefined;

    if (!this.panelOpen) return;

    const pw = Math.min(390, width - 24);
    const ph = 340;
    const px = (width - pw) / 2;
    const py = 68;

    const container = this.add.container(0, 0).setScrollFactor(0).setDepth(25);
    const bg = this.add.graphics();
    bg.fillStyle(0x0b1320, 0.98);
    bg.fillRoundedRect(px, py, pw, ph, 14);
    bg.lineStyle(2, 0xeab308, 0.85);
    bg.strokeRoundedRect(px, py, pw, ph, 14);
    container.add(bg);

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
      this.createHudText(px + pw / 2, py + 24, strings.audioPanelTitle, 16, '#facc15')
    );

    // Time mode toggle (Makkah live vs Manual)
    const modeBtnW = Math.floor((pw - 36) / 2);
    const modeBtnH = 36;
    const modeBtnX = px + 14;
    const modeBtnY = py + 48;

    const modeBg = this.add.graphics();
    modeBg.fillStyle(0x1e293b, 1);
    modeBg.fillRoundedRect(modeBtnX, modeBtnY, modeBtnW, modeBtnH, 8);
    modeBg.lineStyle(1.5, 0xeab308, 0.65);
    modeBg.strokeRoundedRect(modeBtnX, modeBtnY, modeBtnW, modeBtnH, 8);
    container.add(modeBg);

    container.add(
      this.createHudText(
        modeBtnX + modeBtnW / 2,
        modeBtnY + modeBtnH / 2,
        this.useMakkahTime ? strings.makkahTimeMode : strings.manualTimeMode,
        13,
        '#f8fafc'
      )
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

    // Day / Night switch inside panel
    const dnBtnW = modeBtnW;
    const dnBtnH = 36;
    const dnBtnX = px + pw - dnBtnW - 14;
    const dnBtnY = py + 48;
    const activeHour = this.useMakkahTime ? getMakkahHourFloat() : this.manualHour;
    const isNight = activeHour < 6 || activeHour >= 18.5;

    const dnBg = this.add.graphics();
    dnBg.fillStyle(0xfacc15, 1);
    dnBg.fillRoundedRect(dnBtnX, dnBtnY, dnBtnW, dnBtnH, 8);
    container.add(dnBg);

    container.add(
      this.createHudText(
        dnBtnX + dnBtnW / 2,
        dnBtnY + dnBtnH / 2,
        locale === 'ar'
          ? isNight
            ? 'تبديل إلى نهار'
            : 'تبديل إلى ليل'
          : isNight
            ? 'Switch to Day'
            : 'Switch to Night',
        13,
        '#0b1320'
      )
    );

    const dnHit = this.add
      .zone(dnBtnX + dnBtnW / 2, dnBtnY + dnBtnH / 2, dnBtnW, dnBtnH)
      .setInteractive();
    dnHit.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.toggleDayNightMode(locale);
      this.rebuildControlPanel(width, locale, strings);
    });
    container.add(dnHit);

    // Audio categories
    const categories: Array<{ id: AudioCategoryId; label: string }> = [
      { id: 'footsteps', label: strings.catFootsteps },
      { id: 'crowd', label: strings.catCrowd },
      { id: 'wind', label: strings.catWind },
      { id: 'mosque', label: strings.catMosque }
    ];

    categories.forEach((cat, idx) => {
      const rowY = py + 112 + idx * 52;
      const st = this.audioSystem.state[cat.id];
      const pct = Math.round(st.volume * 100);

      const labelText = this.createHudText(px + 14, rowY - 10, `${cat.label}: ${pct}%`, 14, '#f8fafc');
      labelText.setOrigin(0, 0.5);
      container.add(labelText);

      const volW = 72;
      const volH = 32;
      const volX = px + pw - 154;
      const volBg = this.add.graphics();
      volBg.fillStyle(0x1e293b, 1);
      volBg.fillRoundedRect(volX, rowY - 26, volW, volH, 7);
      container.add(volBg);

      container.add(this.createHudText(volX + volW / 2, rowY - 10, 'VOL +', 12, '#facc15'));

      const volHit = this.add.zone(volX + volW / 2, rowY - 10, volW, volH).setInteractive();
      volHit.on('pointerup', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
        ev.stopPropagation();
        this.audioSystem.unlock();
        const nextVol = st.volume >= 0.99 ? 0.25 : Math.min(1, st.volume + 0.25);
        this.audioSystem.setCategoryVolume(cat.id, nextVol);
        this.rebuildControlPanel(width, locale, strings);
      });
      container.add(volHit);

      const muteW = 68;
      const muteH = 32;
      const muteX = px + pw - 76;
      const muteBg = this.add.graphics();
      muteBg.fillStyle(st.muted ? 0x991b1b : 0x1e293b, 1);
      muteBg.fillRoundedRect(muteX, rowY - 26, muteW, muteH, 7);
      container.add(muteBg);

      container.add(
        this.createHudText(
          muteX + muteW / 2,
          rowY - 10,
          st.muted ? strings.muteLabel : strings.unmuteLabel,
          12,
          '#f8fafc'
        )
      );

      const muteHit = this.add
        .zone(muteX + muteW / 2, rowY - 10, muteW, muteH)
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
