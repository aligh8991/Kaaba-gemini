import React from 'react';
import { getStrings } from '../../i18n/strings';
import {
  AttireDetailId,
  CharacterAppearanceConfig,
  HeadwearId,
  LocaleCode,
  PilgrimGender,
  SkinToneId
} from '../../types/project';

interface MenuScreenProps {
  locale: LocaleCode;
  appearance: CharacterAppearanceConfig;
  onToggleLocale: () => void;
  onChangeAppearance: (next: CharacterAppearanceConfig) => void;
  onEnterCourtyard: () => void;
}

const SKIN_TONES: Array<{ id: SkinToneId; color: string }> = [
  { id: 'light', color: '#f3d2b3' },
  { id: 'olive', color: '#d9a87c' },
  { id: 'tan', color: '#c28b5e' },
  { id: 'brown', color: '#8d5b38' },
  { id: 'deep', color: '#563520' }
];

const HEADWEAR_OPTIONS: Array<{ id: HeadwearId; en: string; ar: string }> = [
  { id: 'natural', en: 'Natural', ar: 'طبيعي' },
  { id: 'cap_or_scarf_soft', en: 'Soft', ar: 'ناعم' },
  { id: 'hood_or_shawl_gold', en: 'Trimmed', ar: 'مُطرّز' }
];

const ATTIRE_OPTIONS: Array<{ id: AttireDetailId; en: string; ar: string }> = [
  { id: 'classic', en: 'Classic', ar: 'كلاسيكي' },
  { id: 'bordered', en: 'Bordered', ar: 'بحواف' },
  { id: 'layered', en: 'Layered', ar: 'متعدد الطبقات' }
];

export const MenuScreen: React.FC<MenuScreenProps> = ({
  locale,
  appearance,
  onToggleLocale,
  onChangeAppearance,
  onEnterCourtyard
}) => {
  const s = getStrings(locale);
  const isAr = locale === 'ar';

  const setGender = (gender: PilgrimGender) =>
    onChangeAppearance({ ...appearance, gender });

  const setSkinTone = (skinTone: SkinToneId) =>
    onChangeAppearance({ ...appearance, skinTone });

  const setHeadwear = (headwear: HeadwearId) =>
    onChangeAppearance({ ...appearance, headwear });

  const setAttireDetail = (attireDetail: AttireDetailId) =>
    onChangeAppearance({ ...appearance, attireDetail });

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      style={{
        position: 'relative',
        zIndex: 30,
        width: '100%',
        height: '100%',
        overflowY: 'auto',
        padding: '20px 16px 28px',
        background: 'linear-gradient(180deg, #0b1320 0%, #111b2e 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '16px'
      }}
    >
      <div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}>
          <button
            type="button"
            onClick={onToggleLocale}
            style={{
              padding: '8px 16px',
              borderRadius: '10px',
              border: '1px solid var(--border-subtle)',
              background: '#18253d',
              color: 'var(--accent-gold-bright)',
              fontWeight: 600,
              fontSize: '14px',
              cursor: 'pointer'
            }}
          >
            {s.languageToggleLabel}
          </button>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '18px' }}>
          <h1
            style={{
              margin: 0,
              fontSize: '26px',
              fontWeight: 700,
              color: 'var(--accent-gold-bright)',
              letterSpacing: isAr ? '0' : '0.04em'
            }}
          >
            {s.appTitle}
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: '14px', color: 'var(--text-muted)' }}>
            {s.appSubtitle}
          </p>
        </div>

        {/* Gender / Attire Mode */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}>
            {s.genderLabel}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {(['male', 'female'] as PilgrimGender[]).map((g) => {
              const active = appearance.gender === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  style={{
                    padding: '11px 10px',
                    borderRadius: '10px',
                    border: active ? '2px solid var(--accent-gold-bright)' : '1px solid var(--border-subtle)',
                    background: active ? 'var(--accent-gold)' : '#18253d',
                    color: active ? '#0b1320' : 'var(--text-primary)',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer'
                  }}
                >
                  {g === 'male' ? s.malePilgrim : s.femalePilgrim}
                </button>
              );
            })}
          </div>
        </div>

        {/* Skin Tone */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '10px' }}>
            {s.skinToneLabel}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '14px' }}>
            {SKIN_TONES.map((tone) => {
              const active = appearance.skinTone === tone.id;
              return (
                <button
                  key={tone.id}
                  type="button"
                  aria-label={tone.id}
                  onClick={() => setSkinTone(tone.id)}
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '999px',
                    backgroundColor: tone.color,
                    border: active ? '3px solid var(--accent-gold-bright)' : '2px solid rgba(255,255,255,0.2)',
                    cursor: 'pointer',
                    transform: active ? 'scale(1.1)' : 'scale(1)'
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* Headwear */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}>
            {s.headwearLabel}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            {HEADWEAR_OPTIONS.map((opt) => {
              const active = appearance.headwear === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setHeadwear(opt.id)}
                  style={{
                    padding: '10px 8px',
                    borderRadius: '10px',
                    border: active ? '2px solid var(--accent-gold-bright)' : '1px solid var(--border-subtle)',
                    background: active ? 'var(--accent-gold)' : '#18253d',
                    color: active ? '#0b1320' : 'var(--text-primary)',
                    fontWeight: 600,
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  {isAr ? opt.ar : opt.en}
                </button>
              );
            })}
          </div>
        </div>

        {/* Attire Detail */}
        <div>
          <div style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}>
            {s.attireStyleLabel}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            {ATTIRE_OPTIONS.map((opt) => {
              const active = appearance.attireDetail === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAttireDetail(opt.id)}
                  style={{
                    padding: '10px 8px',
                    borderRadius: '10px',
                    border: active ? '2px solid var(--accent-gold-bright)' : '1px solid var(--border-subtle)',
                    background: active ? 'var(--accent-gold)' : '#18253d',
                    color: active ? '#0b1320' : 'var(--text-primary)',
                    fontWeight: 600,
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  {isAr ? opt.ar : opt.en}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onEnterCourtyard}
        style={{
          width: '100%',
          padding: '15px 18px',
          borderRadius: '12px',
          border: 'none',
          background: 'var(--accent-gold)',
          color: '#0b1320',
          fontWeight: 700,
          fontSize: '16px',
          cursor: 'pointer'
        }}
      >
        {s.enterCourtyard}
      </button>
    </div>
  );
};
