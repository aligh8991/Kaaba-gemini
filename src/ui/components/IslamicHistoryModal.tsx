// src/ui/components/IslamicHistoryModal.tsx
import React from 'react';
import { HISTORY_MILESTONES } from '../../data/historyData';
import { getStrings } from '../../i18n/strings';
import { LocaleCode } from '../../types/project';

interface IslamicHistoryModalProps {
  locale: LocaleCode;
  onClose: () => void;
}

export const IslamicHistoryModal: React.FC<IslamicHistoryModalProps> = ({
  locale,
  onClose
}) => {
  const s = getStrings(locale);
  const isAr = locale === 'ar';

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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
        <h2 style={{ margin: 0, fontSize: '18px', color: 'var(--accent-gold-bright)' }}>
          {s.islamicHistoryTitle}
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

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {HISTORY_MILESTONES.map((item) => (
          <article
            key={item.id}
            style={{
              padding: '14px',
              borderRadius: '12px',
              background: '#111b2e',
              border: '1px solid var(--border-subtle)'
            }}
          >
            <div style={{ fontSize: '12px', color: '#fde047', fontWeight: 600, marginBottom: '4px' }}>
              {isAr ? item.era_ar : item.era_en}
            </div>
            <h3 style={{ margin: '0 0 6px', fontSize: '16px', color: 'var(--accent-gold-bright)' }}>
              {isAr ? item.title_ar : item.title_en}
            </h3>
            <p style={{ margin: '0 0 8px', fontSize: '14px', color: 'var(--text-primary)' }}>
              {isAr ? item.summary_ar : item.summary_en}
            </p>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              <strong>{s.sourceLabel}:</strong>{' '}
              {item.references.map((r) => (isAr ? r.title_ar : r.title_en)).join(' • ')}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
