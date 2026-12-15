import React from 'react';
import { PRAYER_LESSONS } from '../../data/prayerLessonsData';
import { getStrings } from '../../i18n/strings';
import { LocaleCode } from '../../types/project';

interface PrayerEducationModalProps {
  locale: LocaleCode;
  onClose: () => void;
}

export const PrayerEducationModal: React.FC<PrayerEducationModalProps> = ({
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
          {s.prayerEducationTitle}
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

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {PRAYER_LESSONS.map((lesson) => {
          const title = isAr ? lesson.title_ar : lesson.title_en;
          const summary = isAr ? lesson.summary_ar : lesson.summary_en;
          const points = isAr ? lesson.key_points_ar : lesson.key_points_en;

          return (
            <section
              key={lesson.id}
              style={{
                padding: '14px',
                borderRadius: '12px',
                background: '#111b2e',
                border: '1px solid var(--border-subtle)'
              }}
            >
              <h3 style={{ margin: '0 0 6px', fontSize: '16px', color: 'var(--accent-gold-bright)' }}>
                {lesson.order}. {title}
              </h3>
              <p style={{ margin: '0 0 10px', fontSize: '14px', color: 'var(--text-primary)' }}>
                {summary}
              </p>

              <ul style={{ margin: '0 0 10px', paddingInlineStart: '20px', fontSize: '13px', color: 'var(--text-muted)' }}>
                {points.map((pt, i) => (
                  <li key={i} style={{ marginBottom: '4px' }}>
                    {pt}
                  </li>
                ))}
              </ul>

              {lesson.scholarly_differences && lesson.scholarly_differences.length > 0 && (
                <div
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    background: '#18253d',
                    marginBottom: '10px',
                    fontSize: '12px'
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#fde047', marginBottom: '4px' }}>
                    {s.scholarlyNotesLabel}
                  </div>
                  {lesson.scholarly_differences.map((note, idx) => (
                    <div key={idx}>
                      <div style={{ fontWeight: 600, marginBottom: '2px' }}>
                        {isAr ? note.topic_ar : note.topic_en}
                      </div>
                      {(isAr ? note.viewpoints_ar : note.viewpoints_en).map((vp, vIdx) => (
                        <p key={vIdx} style={{ margin: 0, color: 'var(--text-muted)' }}>
                          {vp}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                <strong>{s.sourceLabel}:</strong>{' '}
                {lesson.references
                  .map((r) => (isAr ? r.title_ar : r.title_en))
                  .join(' • ')}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
