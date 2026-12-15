import React, { useState } from 'react';
import { IMMUTABLE_QURAN_VERSES, QURAN_TRANSLATIONS } from '../../data/quranData';
import { getStrings } from '../../i18n/strings';
import { LocaleCode } from '../../types/project';

interface QuranCenterModalProps {
  locale: LocaleCode;
  onClose: () => void;
}

export const QuranCenterModal: React.FC<QuranCenterModalProps> = ({ locale, onClose }) => {
  const s = getStrings(locale);
  const isAr = locale === 'ar';
  const [selectedSurah, setSelectedSurah] = useState<number | 'all'>('all');

  const verses =
    selectedSurah === 'all'
      ? IMMUTABLE_QURAN_VERSES
      : IMMUTABLE_QURAN_VERSES.filter((v) => v.surah === selectedSurah);

  const uniqueSurahs = Array.from(
    new Map(
      IMMUTABLE_QURAN_VERSES.map((v) => [
        v.surah,
        { surah: v.surah, en: v.surah_name_en, ar: v.surah_name_ar }
      ])
    ).values()
  );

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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h2 style={{ margin: 0, fontSize: '18px', color: 'var(--accent-gold-bright)' }}>
          {s.quranCenterTitle}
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

      <div
        style={{
          padding: '10px 12px',
          borderRadius: '10px',
          background: '#18253d',
          border: '1px solid var(--border-subtle)',
          fontSize: '12px',
          color: 'var(--text-muted)',
          marginBottom: '12px'
        }}
      >
        {s.quranScriptNotice}
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>
        <button
          type="button"
          onClick={() => setSelectedSurah('all')}
          style={{
            padding: '6px 12px',
            borderRadius: '8px',
            border: '1px solid var(--border-subtle)',
            background: selectedSurah === 'all' ? 'var(--accent-gold)' : '#111b2e',
            color: selectedSurah === 'all' ? '#0b1320' : '#f8fafc',
            fontWeight: 600,
            fontSize: '12px',
            cursor: 'pointer'
          }}
        >
          {s.allCategories}
        </button>
        {uniqueSurahs.map((item) => (
          <button
            key={item.surah}
            type="button"
            onClick={() => setSelectedSurah(item.surah)}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid var(--border-subtle)',
              background: selectedSurah === item.surah ? 'var(--accent-gold)' : '#111b2e',
              color: selectedSurah === item.surah ? '#0b1320' : '#f8fafc',
              fontWeight: 600,
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            {item.surah}. {isAr ? item.ar : item.en}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {verses.map((verse) => {
          const translation = QURAN_TRANSLATIONS.find(
            (t) => t.surah === verse.surah && t.ayah === verse.ayah && t.language === 'en'
          );

          return (
            <article
              key={`${verse.surah}:${verse.ayah}`}
              style={{
                padding: '14px',
                borderRadius: '12px',
                background: '#111b2e',
                border: '1px solid var(--border-subtle)'
              }}
            >
              <div style={{ fontSize: '12px', color: 'var(--accent-gold-bright)', marginBottom: '8px' }}>
                {isAr ? verse.surah_name_ar : verse.surah_name_en} ({verse.surah}:{verse.ayah}) •{' '}
                {verse.script_standard}
              </div>

              <div
                className="quran-arabic-text"
                style={{
                  fontSize: '24px',
                  color: '#ffffff',
                  marginBottom: '10px',
                  textAlign: 'right'
                }}
              >
                {verse.uthmani_text}
              </div>

              {translation && (
                <p style={{ margin: '0 0 8px', fontSize: '14px', color: 'var(--text-primary)' }}>
                  {translation.text}
                </p>
              )}

              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                {s.sourceLabel}: {isAr ? verse.source_attribution_ar : verse.source_attribution_en}
                {translation
                  ? ` | ${isAr ? translation.translator_name_ar : translation.translator_name_en}`
                  : ''}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
