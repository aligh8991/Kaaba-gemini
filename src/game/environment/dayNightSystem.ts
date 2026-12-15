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

export function computeLightingForHour(hourFloat: number): LightingState {
  const h = ((hourFloat % 24) + 24) % 24;

  if (h >= 5.5 && h < 7.5) {
    // Dawn / Fajr transition
    return {
      phaseLabelEn: 'Dawn',
      phaseLabelAr: 'الفجر',
      overlayColor: 0xf59e0b,
      overlayAlpha: 0.14,
      isNight: false
    };
  }
  if (h >= 7.5 && h < 16.5) {
    // Bright courtyard daytime
    return {
      phaseLabelEn: 'Day',
      phaseLabelAr: 'النهار',
      overlayColor: 0xfffbeb,
      overlayAlpha: 0.04,
      isNight: false
    };
  }
  if (h >= 16.5 && h < 18.5) {
    // Sunset / Maghrib transition
    return {
      phaseLabelEn: 'Sunset',
      phaseLabelAr: 'الغروب',
      overlayColor: 0xea580c,
      overlayAlpha: 0.22,
      isNight: false
    };
  }
  // Evening / Night
  return {
    phaseLabelEn: 'Night',
    phaseLabelAr: 'الليل',
    overlayColor: 0x0f172a,
    overlayAlpha: 0.44,
    isNight: true
  };
}
