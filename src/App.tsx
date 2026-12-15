// src/App.tsx
import React, { useEffect, useRef, useState } from 'react';
import { DEFAULT_APPEARANCE } from './game/character/characterAppearance';
import { EventBus, GameEvents } from './game/events/EventBus';
import { KaabaGameController } from './game/phaserBridge';
import { applyDocumentLocale, getStrings } from './i18n/strings';
import {
  ActiveOverlayId,
  AudioCategoryId,
  AudioSettingsMap,
  CharacterAppearanceConfig,
  LocaleCode,
  NearbyPromptState
} from './types/project';
import { MenuScreen } from './ui/components/MenuScreen';
import { QuranCenterModal } from './ui/components/QuranCenterModal';
import { PrayerEducationModal } from './ui/components/PrayerEducationModal';
import { EncyclopediaModal } from './ui/components/EncyclopediaModal';
import { IslamicHistoryModal } from './ui/components/IslamicHistoryModal';
import { SettingsModal } from './ui/components/SettingsModal';

const DEFAULT_AUDIO: AudioSettingsMap = {
  footsteps: { volume: 0.45, muted: false },
  crowd: { volume: 0.25, muted: false },
  wind: { volume: 0.2, muted: false },
  mosque: { volume: 0.25, muted: false }
};

export const App: React.FC = () => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<KaabaGameController | null>(null);

  const [locale, setLocale] = useState<LocaleCode>('en');
  const [appearance, setAppearance] = useState<CharacterAppearanceConfig>(DEFAULT_APPEARANCE);
  const [inWorld, setInWorld] = useState<boolean>(false);
  const [nearbyPrompt, setNearbyPrompt] = useState<NearbyPromptState | null>(null);
  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlayId>(null);
  const [audioState, setAudioState] = useState<AudioSettingsMap>(DEFAULT_AUDIO);

  const s = getStrings(locale);
  const isAr = locale === 'ar';

  useEffect(() => {
    applyDocumentLocale(locale);
  }, [locale]);

  useEffect(() => {
    if (!inWorld || !hostRef.current) return;

    const ctrl = new KaabaGameController();
    controllerRef.current = ctrl;
    ctrl.mount(hostRef.current, locale, appearance);

    const worldScene = ctrl.getWorldScene();
    if (worldScene) {
      setAudioState({ ...worldScene.audioSystem.state });
    }

    const offMenu = EventBus.on(GameEvents.RETURN_MENU, () => {
      setInWorld(false);
      setActiveOverlay(null);
      setNearbyPrompt(null);
    });

    const offPrompt = EventBus.on(GameEvents.NEARBY_PROMPT_CHANGED, (prompt) => {
      setNearbyPrompt(prompt);
    });

    const offOpenModule = EventBus.on(GameEvents.OPEN_MODULE, (mod) => {
      setActiveOverlay(mod);
    });

    return () => {
      offMenu();
      offPrompt();
      offOpenModule();
      ctrl.destroy();
      controllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inWorld]);

  const handleToggleLocale = () => {
    const next: LocaleCode = locale === 'en' ? 'ar' : 'en';
    setLocale(next);
    controllerRef.current?.setLocale(next);
  };

  const handleChangeAppearance = (next: CharacterAppearanceConfig) => {
    setAppearance(next);
    controllerRef.current?.setAppearance(next);
  };

  const handleToggleDayNight = () => {
    EventBus.emit(GameEvents.TOGGLE_DAY_NIGHT);
  };

  const handleSetVolume = (cat: AudioCategoryId, vol: number) => {
    const world = controllerRef.current?.getWorldScene();
    if (world) {
      world.audioSystem.unlock();
      world.audioSystem.setCategoryVolume(cat, vol);
      setAudioState({ ...world.audioSystem.state });
    }
  };

  const handleToggleMute = (cat: AudioCategoryId) => {
    const world = controllerRef.current?.getWorldScene();
    if (world) {
      world.audioSystem.unlock();
      world.audioSystem.toggleCategoryMute(cat);
      setAudioState({ ...world.audioSystem.state });
    }
  };

  const promptActionLabel =
    nearbyPrompt?.kind === 'enter_building'
      ? s.enterBuildingAction
      : nearbyPrompt?.kind === 'exit_room'
        ? s.exitRoomAction
        : s.inspectStationAction;

  return (
    <div className="app-shell">
      <div className="landscape-guard" dir={isAr ? 'rtl' : 'ltr'}>
        <h2 style={{ margin: '0 0 8px', color: 'var(--accent-gold-bright)' }}>
          {s.landscapeNoticeTitle}
        </h2>
        <p style={{ margin: 0, maxWidth: '340px', color: 'var(--text-muted)' }}>
          {s.landscapeNoticeBody}
        </p>
      </div>

      <div className="portrait-stage">
        {!inWorld ? (
          <MenuScreen
            locale={locale}
            appearance={appearance}
            onToggleLocale={handleToggleLocale}
            onChangeAppearance={handleChangeAppearance}
            onEnterCourtyard={() => setInWorld(true)}
          />
        ) : (
          <>
            <div ref={hostRef} className="phaser-host" />

            {/* Contextual prompt only when near a corner building door, interior station, or exit */}
            {nearbyPrompt && (
              <div
                dir={isAr ? 'rtl' : 'ltr'}
                style={{
                  position: 'absolute',
                  bottom: '60px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 25,
                  width: 'calc(100% - 24px)',
                  maxWidth: '380px',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  background: 'rgba(11, 19, 32, 0.96)',
                  border: '1.5px solid var(--accent-gold-bright)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px'
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#f8fafc' }}>
                  {isAr ? nearbyPrompt.title_ar : nearbyPrompt.title_en}
                </div>
                <button
                  type="button"
                  onClick={() => EventBus.emit(GameEvents.ACTIVATE_PROMPT)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'var(--accent-gold)',
                    color: '#0b1320',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer',
                    flexShrink: 0
                  }}
                >
                  {promptActionLabel}
                </button>
              </div>
            )}
          </>
        )}

        {activeOverlay === 'quran_center' && (
          <QuranCenterModal locale={locale} onClose={() => setActiveOverlay(null)} />
        )}
        {activeOverlay === 'prayer_education' && (
          <PrayerEducationModal locale={locale} onClose={() => setActiveOverlay(null)} />
        )}
        {activeOverlay === 'encyclopedia' && (
          <EncyclopediaModal
            locale={locale}
            onOpenModule={(panel) => setActiveOverlay(panel)}
            onClose={() => setActiveOverlay(null)}
          />
        )}
        {activeOverlay === 'islamic_history' && (
          <IslamicHistoryModal locale={locale} onClose={() => setActiveOverlay(null)} />
        )}
        {activeOverlay === 'settings' && (
          <SettingsModal
            locale={locale}
            audioState={audioState}
            onToggleLocale={handleToggleLocale}
            onToggleDayNight={handleToggleDayNight}
            onSetVolume={handleSetVolume}
            onToggleMute={handleToggleMute}
            onClose={() => setActiveOverlay(null)}
          />
        )}
      </div>
    </div>
  );
};
