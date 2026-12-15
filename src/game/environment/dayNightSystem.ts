export interface LightingState {
  phaseLabelEn: string;
  phaseLabelAr: string;
  /** Deep indigo at night or warm amber at dawn/sunset; never flat gray */
  overlayColor: number;
  overlayAlpha: number;
  isNight: boolean;
  warmGlowAlpha: number;
}

/**
 * Returns current real-world hour (0..24) in Makkah (UTC+3).
 */
export function getMakkahHourFloat(now: Date = new Date()): number {
  const makkahMs = now.getTime() + 3 * 60 * 60 * 1000;
  const d = new Date(makkahMs);
  return (
    d.getUTCHours() +
    d.getUTCMinutes() / 60 +
    d.getUTCSeconds() / 3600
  );
}

export function formatHourClock(hourFloat: number): string {
  const normalized = ((hourFloat % 24) + 24) % 24;
  const totalMinutes = Math.floor(normalized * 60);
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Computes rich atmospheric lighting:
 * - Dawn / Sunset: warm golden-amber glow
 * - Day: bright natural marble clarity
 * - Night: deep midnight-indigo mood paired with warm golden courtyard light pools
 */
export function computeLightingForHour(hourFloat: number): LightingState {
  const h = ((hourFloat % 24) + 24) % 24;

  if (h >= 5.5 && h < 7.5) {
    return {
      phaseLabelEn: 'Dawn',
      phaseLabelAr: 'الفجر',
      overlayColor: 0xd97706,
      overlayAlpha: 0.12,
      isNight: false,
      warmGlowAlpha: 0.25
    };
  }
  if (h >= 7.5 && h < 16.5) {
    return {
      phaseLabelEn: 'Day',
      phaseLabelAr: 'النهار',
      overlayColor: 0xfffbeb,
      overlayAlpha: 0.0,
      isNight: false,
      warmGlowAlpha: 0.06
    };
  }
  if (h >= 16.5 && h < 18.5) {
    return {
      phaseLabelEn: 'Sunset',
      phaseLabelAr: 'الغروب',
      overlayColor: 0xb45309,
      overlayAlpha: 0.16,
      isNight: false,
      warmGlowAlpha: 0.32
    };
  }
  return {
    phaseLabelEn: 'Night',
    phaseLabelAr: 'الليل',
    overlayColor: 0x060f26,
    overlayAlpha: 0.34,
    isNight: true,
    warmGlowAlpha: 0.52
  };
}
