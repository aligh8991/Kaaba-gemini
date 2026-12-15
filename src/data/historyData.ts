// src/data/historyData.ts
import { HistoryMilestoneRecord } from '../types/project';
import { SOURCE_REFS } from './sources';

export const HISTORY_MILESTONES: HistoryMilestoneRecord[] = [
  {
    id: 'hist_bayt_foundations',
    era_en: 'Foundational Era',
    era_ar: 'الجذور التأسيسية',
    title_en: 'The Sacred House in Bakkah / Makkah',
    title_ar: 'البيت العتيق في مكة',
    summary_en:
      'Established as the central sanctuary of monotheism and pilgrimage, anchoring communal prayer and Tawaf.',
    summary_ar:
      'أُسس ليكون قبلة التوحيد ومقصد الحج والطواف ومجمع القلوب.',
    references: [SOURCE_REFS.makkah_history_ref, SOURCE_REFS.kfgqpc_hafs]
  },
  {
    id: 'hist_mataf_expansion',
    era_en: 'Architectural & Courtyard Evolution',
    era_ar: 'تطور الصحن والعمارة',
    title_en: 'Expansion of the Mataf & Arcades',
    title_ar: 'توسعة صحن المطاف والأروقة',
    summary_en:
      'Over centuries, the courtyard and surrounding colonnades/arcades were expanded to welcome growing numbers of worshippers while keeping the Kaaba at the center.',
    summary_ar:
      'توسّع الصحن والأروقة عبر العصور لاستيعاب الزوار مع بقاء الكعبة في القلب.',
    references: [SOURCE_REFS.makkah_history_ref]
  }
];
