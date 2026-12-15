// src/ui/components/SettingsModal.tsx
import React, { useState } from 'react';
import { getStrings } from '../../i18n/strings';
import { AudioCategoryId, AudioSettingsMap, LocaleCode } from '../../types/project';

interface SettingsModalProps {
  locale: LocaleCode;
  audioState: AudioSettingsMap;
  onToggleLocale: () => void;
  onToggleDayNight: () => void;
  onSetVolume: (cat: AudioCategoryId, volume: number) => void;
  onToggleMute: (cat: AudioCategoryId) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  locale,
  audioState,
  onToggleLocale,
  onToggleDayNight,
  onSetVolume,
  onToggleMute,
  onClose
}) => {
  const s = getStrings(locale);
  const isAr = locale === 'ar';
  const [, forceTick] = useState(0);

  const categories: Array<{ id: AudioCategoryId; label: string }> = [
    { id: 'footsteps', label: s.catFootsteps },
    { id: 'crowd', label: s.catCrowd },
    { id: 'wind', label: s.catWind },
    { id: 'mosque', label: s.catMosque }
  ];

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 40,
        background: 'rgba(11, 19, 32, 0.96)',
        display: 'flex',
        flexDirection: 'column',
        padding: '16px',
        overflowY: 'auto'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2 style={{ margin: 0, fontSize: '18px', color: 'var(--accent-gold-bright)' }}>
          {s.settingsTitle}
        </h2>
        <button
          type="button"
          onClick={onClose}
          style={{
            padding: '8px 14px',
            borderRadius: '8px',
            border: '1px solid var(--border-subtle)',
            background: '#18253d',
            color: '#f8fafc',
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          {s.closeLabel}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '18px' }}>
        <button
          type="button"
          onClick={onToggleLocale}
          style={{
            padding: '12px',
            borderRadius: '10px',
            border: '1px solid var(--border-subtle)',
            background: '#18253d',
            color: 'var(--accent-gold-bright)',
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          {s.languageToggleLabel}
        </button>
        <button
          type="button"
          onClick={onToggleDayNight}
          style={{
            padding: '12px',
            borderRadius: '10px',
            border: 'none',
            background: 'var(--accent-gold)',
            color: '#0b1320',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          {s.dayLabel} / {s.nightLabel}
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {categories.map((cat) => {
          const st = audioState[cat.id];
          const pct = Math.round(st.volume * 100);
          return (
            <div
              key={cat.id}
              style={{
                padding: '12px',
                borderRadius: '10px',
                background: '#111b2e',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px'
              }}
            >
              <div style={{ fontSize: '14px', fontWeight: 600 }}>
                {cat.label}: {pct}%
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => {
                    const next = st.volume >= 0.99 ? 0.25 : Math.min(1, st.volume + 0.25);
                    onSetVolume(cat.id, next);
                    forceTick((n) => n + 1);
                  }}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    background: '#18253d',
                    color: 'var(--accent-gold-bright)',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  VOL +
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleMute(cat.id);
                    forceTick((n) => n + 1);
                  }}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: 'none',
                    background: st.muted ? '#991b1b' : '#1e293b',
                    color: '#f8fafc',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {st.muted ? s.unmuteLabel : s.muteLabel}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
