// src/ui/components/EncyclopediaModal.tsx
import React, { useMemo, useState } from 'react';
import { IMMUTABLE_QURAN_VERSES } from '../../data/quranData';
import { PRAYER_LESSONS } from '../../data/prayerLessonsData';
import { getStrings } from '../../i18n/strings';
import { ActivePanelId, LocaleCode } from '../../types/project';

interface EncyclopediaModalProps {
  locale: LocaleCode;
  onOpenModule: (panel: ActivePanelId) => void;
  onClose: () => void;
}

export const EncyclopediaModal: React.FC<EncyclopediaModalProps> = ({
  locale,
  onOpenModule,
  onClose
}) => {
  const s = getStrings(locale);
  const isAr = locale === 'ar';
  const [query, setQuery] = useState('');

  // Query normalization only matches search input; never mutates immutable Quran text.
  const q = query.trim().toLowerCase();

  const matchingLessons = useMemo(() => {
    if (!q) return PRAYER_LESSONS;
    return PRAYER_LESSONS.filter((l) =>
      `${l.title_en} ${l.title_ar} ${l.summary_en} ${l.summary_ar}`.toLowerCase().includes(q)
    );
  }, [q]);

  const matchingVerses = useMemo(() => {
    if (!q) return IMMUTABLE_QURAN_VERSES;
    return IMMUTABLE_QURAN_VERSES.filter((v) =>
      `${v.surah_name_en} ${v.surah_name_ar} ${v.uthmani_text}`.toLowerCase().includes(q)
    );
  }, [q]);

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
          {s.encyclopediaTitle}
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

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={s.searchPlaceholder}
        style={{
          width: '100%',
          padding: '11px 14px',
          borderRadius: '10px',
          border: '1px solid var(--border-subtle)',
          background: '#111b2e',
          color: '#f8fafc',
          fontSize: '14px',
          marginBottom: '14px'
        }}
      />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
        <button
          type="button"
          onClick={() => onOpenModule('quran_center')}
          style={{
            padding: '12px',
            borderRadius: '10px',
            border: '1px solid var(--border-subtle)',
            background: '#18253d',
            color: 'var(--accent-gold-bright)',
            fontWeight: 600,
            fontSize: '13px',
            cursor: 'pointer'
          }}
        >
          {s.quranCenterTitle}
        </button>
        <button
          type="button"
          onClick={() => onOpenModule('prayer_education')}
          style={{
            padding: '12px',
            borderRadius: '10px',
            border: '1px solid var(--border-subtle)',
            background: '#18253d',
            color: 'var(--accent-gold-bright)',
            fontWeight: 600,
            fontSize: '13px',
            cursor: 'pointer'
          }}
        >
          {s.prayerEducationTitle}
        </button>
      </div>

      <h3 style={{ margin: '0 0 8px', fontSize: '14px', color: 'var(--text-muted)' }}>
        {s.prayerEducationTitle} ({matchingLessons.length})
      </h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
        {matchingLessons.map((lesson) => (
          <div
            key={lesson.id}
            style={{
              padding: '12px',
              borderRadius: '10px',
              background: '#111b2e',
              border: '1px solid var(--border-subtle)'
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '14px', color: '#f8fafc' }}>
              {isAr ? lesson.title_ar : lesson.title_en}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
              {isAr ? lesson.summary_ar : lesson.summary_en}
            </div>
          </div>
        ))}
      </div>

      <h3 style={{ margin: '0 0 8px', fontSize: '14px', color: 'var(--text-muted)' }}>
        {s.quranCenterTitle} ({matchingVerses.length})
      </h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {matchingVerses.map((v) => (
          <div
            key={`${v.surah}:${v.ayah}`}
            style={{
              padding: '12px',
              borderRadius: '10px',
              background: '#111b2e',
              border: '1px solid var(--border-subtle)'
            }}
          >
            <div style={{ fontSize: '12px', color: 'var(--accent-gold-bright)' }}>
              {isAr ? v.surah_name_ar : v.surah_name_en} ({v.surah}:{v.ayah})
            </div>
            <div className="quran-arabic-text" style={{ fontSize: '20px', color: '#fff', textAlign: 'right' }}>
              {v.uthmani_text}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
