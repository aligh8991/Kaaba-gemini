// src/App.tsx
import React, { useEffect, useRef, useState } from 'react';
import { DEFAULT_APPEARANCE } from './game/character/characterAppearance';
import { EventBus, GameEvents } from './game/events/EventBus';
import { KaabaGameController } from './game/phaserBridge';
import { getStrings } from './i18n/strings';
import {
  ActivePanelId,
  AudioCategoryId,
  AudioSettingsMap,
  CharacterAppearanceConfig,
  LocaleCode,
  WorldInteractionRecord
} from './types/project';
import { MenuScreen } from './ui/components/MenuScreen';
import { QuranCenterModal } from './ui/components/QuranCenterModal';
import { PrayerEducationModal } from './ui/components/PrayerEducationModal';
import { EncyclopediaModal } from './ui/components/EncyclopediaModal';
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
  const [nearbyStation, setNearbyStation] = useState<WorldInteractionRecord | null>(null);
  const [activePanel, setActivePanel] = useState<ActivePanelId>(null);
  const [audioState, setAudioState] = useState<AudioSettingsMap>(DEFAULT_AUDIO);

  const s = getStrings(locale);
  const isAr = locale === 'ar';

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';
  }, [locale, isAr]);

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
      setActivePanel(null);
      setNearbyStation(null);
    });

    const offNearby = EventBus.on(GameEvents.NEARBY_INTERACTION_CHANGED, (station) => {
      setNearbyStation(station);
    });

    return () => {
      offMenu();
      offNearby();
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

  const handleEnterCourtyard = () => {
    setInWorld(true);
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

  return (
    <div className="app-shell">
      {/* Portrait-only guard on landscape small screens */}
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
            onEnterCourtyard={handleEnterCourtyard}
          />
        ) : (
          <>
            <div ref={hostRef} className="phaser-host" />

            {/* Quick-access React triggers for Encyclopedia & Settings */}
            <div
              dir={isAr ? 'rtl' : 'ltr'}
              style={{
                position: 'absolute',
                top: '66px',
                insetInlineStart: '12px',
                zIndex: 25,
                display: 'flex',
                gap: '8px'
              }}
            >
              <button
                type="button"
                onClick={() => setActivePanel('encyclopedia')}
                style={{
                  padding: '7px 11px',
                  borderRadius: '9px',
                  border: '1px solid var(--border-subtle)',
                  background: 'rgba(11, 19, 32, 0.92)',
                  color: 'var(--accent-gold-bright)',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {isAr ? 'الموسوعة' : 'Encyclopedia'}
              </button>
              <button
                type="button"
                onClick={() => setActivePanel('settings')}
                style={{
                  padding: '7px 11px',
                  borderRadius: '9px',
                  border: '1px solid var(--border-subtle)',
                  background: 'rgba(11, 19, 32, 0.92)',
                  color: '#f8fafc',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {isAr ? 'الإعدادات' : 'Settings'}
              </button>
            </div>

            {/* Contextual station prompt when player is near a station */}
            {nearbyStation && (
              <div
                dir={isAr ? 'rtl' : 'ltr'}
                style={{
                  position: 'absolute',
                  bottom: '64px',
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
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>
                  {isAr ? nearbyStation.display_name_ar : nearbyStation.display_name_en}
                </div>
                <button
                  type="button"
                  onClick={() => setActivePanel(nearbyStation.target_module)}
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
                  {s.interactButton}
                </button>
              </div>
            )}
          </>
        )}

        {activePanel === 'quran_center' && (
          <QuranCenterModal locale={locale} onClose={() => setActivePanel(null)} />
        )}
        {activePanel === 'prayer_education' && (
          <PrayerEducationModal locale={locale} onClose={() => setActivePanel(null)} />
        )}
        {activePanel === 'encyclopedia' && (
          <EncyclopediaModal
            locale={locale}
            onOpenModule={(panel) => setActivePanel(panel)}
            onClose={() => setActivePanel(null)}
          />
        )}
        {activePanel === 'settings' && (
          <SettingsModal
            locale={locale}
            audioState={audioState}
            onToggleLocale={handleToggleLocale}
            onToggleDayNight={handleToggleDayNight}
            onSetVolume={handleSetVolume}
            onToggleMute={handleToggleMute}
            onClose={() => setActivePanel(null)}
          />
        )}
      </div>
    </div>
  );
};
