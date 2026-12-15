import React, { useEffect, useRef } from 'react';
import {
  ATTIRE_OPTIONS,
  GENDER_OPTIONS,
  HEADWEAR_OPTIONS,
  SKIN_CSS_SWATCH,
  SKIN_OPTIONS
} from '../../game/character/characterAppearance';
import { getStrings } from '../../i18n/strings';
import {
  CharacterAppearanceConfig,
  LocaleCode
} from '../../types/project';

interface MenuScreenProps {
  locale: LocaleCode;
  appearance: CharacterAppearanceConfig;
  onToggleLocale: () => void;
  onChangeAppearance: (next: CharacterAppearanceConfig) => void;
  onEnterCourtyard: () => void;
}

export const MenuScreen: React.FC<MenuScreenProps> = ({
  locale,
  appearance,
  onToggleLocale,
  onChangeAppearance,
  onEnterCourtyard
}) => {
  const s = getStrings(locale);
  const isAr = locale === 'ar';
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 96;
    const h = 128;
    canvas.width = w;
    canvas.height = h;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);

    const scale = 4;
    const ox = 0;
    const oy = 0;
    const px = (x: number, y: number, rw: number, rh: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(ox + x * scale, oy + y * scale, rw * scale, rh * scale);
    };

    const skinMap: Record<CharacterAppearanceConfig['skinTone'], string> = {
      light: '#f4ccb0',
      olive: '#e0ac7b',
      tan: '#c68652',
      brown: '#8d5524',
      deep: '#5c3618'
    };
    const skin = skinMap[appearance.skinTone];

    ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 10, 28, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    px(8, 26, 3, 2, '#3b2f2f');
    px(13, 26, 3, 2, '#3b2f2f');

    if (appearance.gender === 'male') {
      px(7, 15, 10, 11, '#f8fafc');
      px(15, 15, 2, 11, '#cbd5e1');
      if (appearance.attireDetail === 'bordered') {
        px(7, 24, 10, 2, '#eab308');
      } else if (appearance.attireDetail === 'layered') {
        px(6, 15, 12, 6, '#ffffff');
        px(6, 20, 12, 1, '#94a3b8');
      }
    } else {
      px(6, 15, 12, 11, '#f1f5f9');
      px(16, 15, 2, 11, '#cbd5e1');
      if (appearance.attireDetail === 'bordered') {
        px(6, 24, 12, 2, '#eab308');
      } else if (appearance.attireDetail === 'layered') {
        px(5, 15, 14, 7, '#e2e8f0');
      }
    }

    px(5, 16, 2, 6, skin);
    px(17, 16, 2, 6, skin);
    px(8, 6, 8, 8, skin);
    px(10, 9, 1, 2, '#0f172a');
    px(14, 9, 1, 2, '#0f172a');

    if (appearance.gender === 'female') {
      const scarf =
        appearance.headwear === 'hood_or_shawl_gold'
          ? '#fef08a'
          : appearance.headwear === 'cap_or_scarf_soft'
            ? '#e2e8f0'
            : '#f8fafc';
      px(7, 4, 10, 4, scarf);
      px(6, 7, 2, 8, scarf);
      px(16, 7, 2, 8, scarf);
    } else if (appearance.headwear === 'cap_or_scarf_soft') {
      px(8, 4, 8, 3, '#e2e8f0');
    } else if (appearance.headwear === 'hood_or_shawl_gold') {
      px(7, 4, 10, 3, '#eab308');
    } else {
      px(8, 5, 8, 2, '#1e293b');
    }
  }, [appearance]);

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      style={{
        width: '100%',
        height: '100%',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflowY: 'auto'
      }}
    >
      <div
        style={{
          border: '1.5px solid var(--border-subtle)',
          borderRadius: '18px',
          background: 'rgba(13, 25, 51, 0.92)',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: '21px',
                fontWeight: 700,
                letterSpacing: isAr ? '0' : '0.04em',
                color: 'var(--accent-gold-bright)'
              }}
            >
              {s.appTitle}
            </h1>
            <p style={{ margin: '3px 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
              {s.appSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleLocale}
            style={{
              padding: '7px 12px',
              borderRadius: '9px',
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-card-elevated)',
              color: 'var(--accent-gold-bright)',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            {s.languageToggleLabel}
          </button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', padding: '2px 0' }}>
          <canvas
            ref={previewCanvasRef}
            style={{ width: '96px', height: '128px', imageRendering: 'pixelated' }}
          />
        </div>

        <div>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
            {s.genderLabel}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            {GENDER_OPTIONS.map((g) => {
              const active = appearance.gender === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => onChangeAppearance({ ...appearance, gender: g })}
                  style={{
                    padding: '9px 10px',
                    borderRadius: '10px',
                    border: active ? '1.5px solid var(--accent-gold-bright)' : '1px solid var(--border-subtle)',
                    background: active ? 'var(--accent-gold)' : 'var(--bg-card-elevated)',
                    color: active ? '#060f26' : 'var(--text-primary)',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  {g === 'male' ? s.malePilgrim : s.femalePilgrim}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
            {s.skinToneLabel}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-around', gap: '8px' }}>
            {SKIN_OPTIONS.map((tone) => {
              const active = appearance.skinTone === tone;
              return (
                <button
                  key={tone}
                  type="button"
                  aria-label={tone}
                  onClick={() => onChangeAppearance({ ...appearance, skinTone: tone })}
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '999px',
                    background: SKIN_CSS_SWATCH[tone],
                    border: active ? '3px solid var(--accent-gold-bright)' : '2px solid rgba(255,255,255,0.2)',
                    cursor: 'pointer'
                  }}
                />
              );
            })}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
            {s.headwearLabel}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
            {HEADWEAR_OPTIONS.map((hw) => {
              const active = appearance.headwear === hw.id;
              return (
                <button
                  key={hw.id}
                  type="button"
                  onClick={() => onChangeAppearance({ ...appearance, headwear: hw.id })}
                  style={{
                    padding: '8px 6px',
                    borderRadius: '9px',
                    border: active ? '1.5px solid var(--accent-gold-bright)' : '1px solid var(--border-subtle)',
                    background: active ? 'var(--accent-gold)' : 'var(--bg-card-elevated)',
                    color: active ? '#060f26' : 'var(--text-primary)',
                    fontWeight: 600,
                    fontSize: '12px',
                    cursor: 'pointer'
                  }}
                >
                  {isAr ? hw.labelAr : hw.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
            {s.attireStyleLabel}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
            {ATTIRE_OPTIONS.map((at) => {
              const active = appearance.attireDetail === at.id;
              return (
                <button
                  key={at.id}
                  type="button"
                  onClick={() => onChangeAppearance({ ...appearance, attireDetail: at.id })}
                  style={{
                    padding: '8px 6px',
                    borderRadius: '9px',
                    border: active ? '1.5px solid var(--accent-gold-bright)' : '1px solid var(--border-subtle)',
                    background: active ? 'var(--accent-gold)' : 'var(--bg-card-elevated)',
                    color: active ? '#060f26' : 'var(--text-primary)',
                    fontWeight: 600,
                    fontSize: '12px',
                    cursor: 'pointer'
                  }}
                >
                  {isAr ? at.labelAr : at.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onEnterCourtyard}
          style={{
            marginTop: '4px',
            width: '100%',
            padding: '14px',
            borderRadius: '12px',
            border: 'none',
            background: 'linear-gradient(180deg, #facc15 0%, #eab308 100%)',
            color: '#060f26',
            fontWeight: 800,
            fontSize: '15px',
            letterSpacing: isAr ? '0' : '0.04em',
            cursor: 'pointer'
          }}
        >
          {s.enterCourtyard}
        </button>
      </div>
    </div>
  );
};
