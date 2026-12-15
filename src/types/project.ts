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
  urlOrNote?: string;
}

export type EducationalContentType = 'quran' | 'prayer_lesson' | 'article';
export type ReviewStatus = 'draft' | 'source_verified' | 'published';

export interface EducationalContentRecord {
  id: string;
  content_type: EducationalContentType;
  title_en: string;
  title_ar: string;
  summary_en: string;
  summary_ar: string;
  category_id: string;
  source_references: SourceReference[];
  review_status: ReviewStatus;
  updated_at: string;
}

export interface CategoryRecord {
  id: string;
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  parent_category_id?: string;
  display_order: number;
}

export type WorldInteractionType = 'station' | 'zone' | 'entrance';
export type PresentationType = 'fullscreen' | 'overlay';

export interface WorldInteractionRecord {
  id: string;
  map_object_id: string;
  interaction_type: WorldInteractionType;
  display_name_en: string;
  display_name_ar: string;
  world_x: number;
  world_y: number;
  interaction_radius: number;
  presentation_type: PresentationType;
  target_module: 'quran_center' | 'prayer_education' | 'encyclopedia';
  linked_topic_id?: string;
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
  readonly license_note: string;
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

export type ActivePanelId =
  | null
  | 'encyclopedia'
  | 'quran_center'
  | 'prayer_education'
  | 'settings';
