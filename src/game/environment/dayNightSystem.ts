export interface LightingState {
  phaseLabelEn: string;
  phaseLabelAr: string;
  overlayColor: number;
  overlayAlpha: number;
  isNight: boolean;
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
 * Uses warm amber/gold at dawn/sunset and deep midnight-indigo at night
 * rather than a flat gray screen wash.
 */
export function computeLightingForHour(hourFloat: number): LightingState {
  const h = ((hourFloat % 24) + 24) % 24;

  if (h >= 5.5 && h < 7.5) {
    return {
      phaseLabelEn: 'Dawn',
      phaseLabelAr: 'الفجر',
      overlayColor: 0xf59e0b,
      overlayAlpha: 0.11,
      isNight: false
    };
  }
  if (h >= 7.5 && h < 16.5) {
    return {
      phaseLabelEn: 'Day',
      phaseLabelAr: 'النهار',
      overlayColor: 0xfffbeb,
      overlayAlpha: 0.0,
      isNight: false
    };
  }
  if (h >= 16.5 && h < 18.5) {
    return {
      phaseLabelEn: 'Sunset',
      phaseLabelAr: 'الغروب',
      overlayColor: 0xd97706,
      overlayAlpha: 0.15,
      isNight: false
    };
  }
  return {
    phaseLabelEn: 'Night',
    phaseLabelAr: 'الليل',
    overlayColor: 0x071024,
    overlayAlpha: 0.28,
    isNight: true
  };
}
