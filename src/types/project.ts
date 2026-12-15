export type LocaleCode = 'en' | 'ar';

export type PilgrimGender = 'male' | 'female';
export type SkinToneId = 'light' | 'olive' | 'tan' | 'brown' | 'deep';
export type HeadwearId = 'natural' | 'cap_or_scarf_soft' | 'hood_or_shawl_gold';
export type AttireDetailId = 'classic' | 'bordered' | 'layered';

export interface CharacterAppearanceConfig {
  gender: PilgrimGender;
  skinTone: SkinToneId;
  headwear: HeadwearId;
  attireDetail: AttireDetailId;
}

export type AudioCategoryId = 'footsteps' | 'crowd' | 'wind' | 'mosque';

export interface AudioCategoryState {
  volume: number; // 0.0 to 1.0
  muted: boolean;
}

export type AudioSettingsMap = Record<AudioCategoryId, AudioCategoryState>;

export interface SourceReference {
  id: string;
  title_en: string;
  title_ar: string;
  authorOrBody_en: string;
  authorOrBody_ar: string;
  editionOrDetail?: string;
}

export type RoomId =
  | 'courtyard'
  | 'quran_center'
  | 'library'
  | 'prayer_hall'
  | 'history_hall';

export type EducationalModuleId =
  | 'quran_center'
  | 'prayer_education'
  | 'encyclopedia'
  | 'islamic_history';

export interface InteriorStationDef {
  id: string;
  title_en: string;
  title_ar: string;
  x: number;
  y: number;
  radius: number;
  module: EducationalModuleId;
  topicId?: string;
}

export interface CornerBuildingDef {
  id: string;
  roomId: RoomId;
  corner: 'nw' | 'ne' | 'sw' | 'se';
  name_en: string;
  name_ar: string;
  /** Exterior building footprint in courtyard world coordinates */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Doorway position in courtyard world coordinates where the player enters */
  doorX: number;
  doorY: number;
  enterRadius: number;
}

/**
 * Immutable Quranic Arabic verse record (KFGQPC Uthmani Hafs).
 * Strictly separate from translations, commentary, and search normalization.
 */
export interface QuranVerseRecord {
  readonly surah: number;
  readonly ayah: number;
  readonly surah_name_en: string;
  readonly surah_name_ar: string;
  readonly uthmani_text: string;
  readonly script_standard: 'KFGQPC Uthmani Hafs';
  readonly source_attribution_en: string;
  readonly source_attribution_ar: string;
}

export interface QuranTranslationRecord {
  surah: number;
  ayah: number;
  translator_id: string;
  translator_name_en: string;
  translator_name_ar: string;
  language: 'en' | 'ar';
  text: string;
}

export interface ScholarlyNote {
  topic_en: string;
  topic_ar: string;
  viewpoints_en: string[];
  viewpoints_ar: string[];
}

export interface PrayerLessonRecord {
  id: string;
  order: number;
  title_en: string;
  title_ar: string;
  summary_en: string;
  summary_ar: string;
  key_points_en: string[];
  key_points_ar: string[];
  scholarly_differences?: ScholarlyNote[];
  references: SourceReference[];
}

export interface HistoryMilestoneRecord {
  id: string;
  era_en: string;
  era_ar: string;
  title_en: string;
  title_ar: string;
  summary_en: string;
  summary_ar: string;
  references: SourceReference[];
}

export type ActiveOverlayId =
  | null
  | 'quran_center'
  | 'prayer_education'
  | 'encyclopedia'
  | 'islamic_history'
  | 'settings';

export interface NearbyPromptState {
  kind: 'enter_building' | 'exit_room' | 'station';
  title_en: string;
  title_ar: string;
  targetRoom?: RoomId;
  targetModule?: EducationalModuleId;
}
