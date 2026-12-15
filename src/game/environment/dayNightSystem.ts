export interface LightingState {
  hourFloat: number;
  phaseLabelEn: string;
  phaseLabelAr: string;
  overlayColor: number;
  overlayAlpha: number;
}

/**
 * Computes current time in Makkah (Asia/Riyadh, UTC+3) and derives a respectful
 * day/night lighting tint while preserving architectural readability at all hours[span_38](start_span)[span_38](end_span).
 */
export function getMakkahHourFloat(now: Date = new Date()): number {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Riyadh',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  const parts = formatter.formatToParts(now);
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const second = Number(parts.find((p) => p.type === 'second')?.value ?? '0');

  return hour + minute / 60 + second / 3600;
}

export function computeLightingForHour(rawHour: number): LightingState {
  const h = ((rawHour % 24) + 24) % 24;

  // Dawn / Fajr transition (04:30 - 06:30)
  if (h >= 4.5 && h < 6.5) {
    const t = (h - 4.5) / 2;
    return {
      hourFloat: h,
      phaseLabelEn: 'Dawn',
      phaseLabelAr: 'الفجر',
      overlayColor: 0x5c6bc0,
      overlayAlpha: lerp(0.28, 0.08, t)
    };
  }

  // Morning & Midday (06:30 - 16:30)
  if (h >= 6.5 && h < 16.5) {
    return {
      hourFloat: h,
      phaseLabelEn: 'Daytime',
      phaseLabelAr: 'النهار',
      overlayColor: 0xfff8e7,
      overlayAlpha: 0.03
    };
  }

  // Sunset / Maghrib transition (16:30 - 19:00)
  if (h >= 16.5 && h < 19.0) {
    const t = (h - 16.5) / 2.5;
    return {
      hourFloat: h,
      phaseLabelEn: 'Sunset',
      phaseLabelAr: 'الغروب',
      overlayColor: 0xd97736,
      overlayAlpha: lerp(0.06, 0.24, t)
    };
  }

  // Evening & Night (19:00 - 04:30)
  return {
    hourFloat: h,
    phaseLabelEn: 'Night',
    phaseLabelAr: 'الليل',
    overlayColor: 0x0f1c38,
    overlayAlpha: 0.34
  };
}

export function formatHourClock(hourFloat: number): string {
  const h = ((hourFloat % 24) + 24) % 24;
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}
