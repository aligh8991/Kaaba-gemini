import Phaser from 'phaser';
import { createGameConfig } from './game/config/gameConfig';
import { applyDocumentLocale, LocaleCode } from './i18n/strings';

function updateOrientationGuard(game: Phaser.Game): void {
  const guardEl = document.getElementById('landscape-guard');
  if (!guardEl) return;

  const isLandscape = window.innerWidth > window.innerHeight;
  guardEl.classList.toggle('hidden', !isLandscape);

  // Pause active scenes while in unsupported landscape orientation
  game.scene.getScenes(true).forEach((scene) => {
    if (isLandscape) {
      scene.scene.pause();
    } else {
      scene.scene.resume();
    }
  });
}

window.addEventListener('DOMContentLoaded', () => {
  const defaultLocale: LocaleCode = 'en';
  applyDocumentLocale(defaultLocale);

  const config = createGameConfig('game-container');
  const game = new Phaser.Game(config);
  game.registry.set('locale', defaultLocale);

  updateOrientationGuard(game);

  window.addEventListener('resize', () => updateOrientationGuard(game));
  window.addEventListener('orientationchange', () => {
    window.setTimeout(() => updateOrientationGuard(game), 100);
  });
});
