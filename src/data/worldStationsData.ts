// src/data/prayerLessonsData.ts
import { PrayerLessonRecord } from '../types/project';
import { SOURCE_REFS } from './sources';

export const PRAYER_LESSONS: PrayerLessonRecord[] = [
  {
    id: 'prayer_overview_five_daily',
    order: 1,
    title_en: 'The Five Daily Prayers (As-Salah)',
    title_ar: 'الصلوات الخمس المفروضة',
    summary_en:
      'Foundational structure, prescribed times (Fajr, Dhuhr, Asr, Maghrib, Isha), and core pillars of daily prayer.',
    summary_ar:
      'الإطار الأساسي للصلوات الخمس (الفجر، الظهر، العصر، المغرب، العشاء) وأركانها العامة.',
    key_points_en: [
      'Performed at prescribed windows across day and night with ritual purification (wudu).',
      'Includes standing (qiyam), recitation (especially Al-Fatihah), bowing (ruku), prostration (sujud), and sitting (tashahhud/salam).'
    ],
    key_points_ar: [
      'تُؤدى في أوقاتها المعتبرة مع الطهارة (الوضوء).',
      'تشمل القيام والقراءة (وعلى رأسها الفاتحة) والركوع والسجود والتشهد والتسليم.'
    ],
    scholarly_differences: [
      {
        topic_en: 'Recitation of Al-Fatihah & Audible/Silent Recitation Details',
        topic_ar: 'أحكام قراءة الفاتحة والجهر والإسرار',
        viewpoints_en: [
          'Schools of jurisprudence differ on whether reciting Al-Fatihah is obligatory in every rak‘ah for someone following an imam in congregational prayer, and on specific details of qunut or hand placement.'
        ],
        viewpoints_ar: [
          'تتنوع آراء المذاهب الفقهية في وجوب قراءة الفاتحة للمأموم خلف الإمام، وفي بعض التفاصيل كالقنوت وهيئة اليدين.'
        ]
      }
    ],
    references: [SOURCE_REFS.prayer_fiqh_compendium, SOURCE_REFS.kfgqpc_hafs]
  },
  {
    id: 'prayer_qiblah_direction',
    order: 2,
    title_en: 'Facing the Qiblah & Masjid al-Haram',
    title_ar: 'استقبال القبلة والمسجد الحرام',
    summary_en:
      'How facing toward the Kaaba in Makkah anchors Salah, and how proximity to the Sacred Mosque affects direction.',
    summary_ar:
      'معنى استقبال القبلة في الصلاة وكيفية تحديد الاتجاه بحسب القرب أو البعد عن المسجد الحرام.',
    key_points_en: [
      'Facing the Qiblah is a primary condition of valid prayer when able.',
      'Inside or immediately adjacent to Masjid al-Haram, orientation relates directly to the Kaaba itself.'
    ],
    key_points_ar: [
      'استقبال القبلة شرط من شروط صحة الصلاة مع القدرة.',
      'داخل المسجد الحرام أو في محيطه المباشر يرتبط الاتجاه بالكعبة المشرفة نفسها.'
    ],
    scholarly_differences: [
      {
        topic_en: 'Exact Direction vs. General Direction (Jihat al-Ka‘bah)',
        topic_ar: 'الإصابة الدقيقة للعين مقابل جهة القبلة',
        viewpoints_en: [
          'Scholars distinguish between direct visual/spatial alignment when close to the Kaaba and facing the general direction (jihat al-Ka‘bah) from distant regions.'
        ],
        viewpoints_ar: [
          'يفرّق الفقهاء بين من يشاهد الكعبة أو يقرب منها جداً وبين من يبعد عنها في مراعاة عين الكعبة أو جهتها.'
        ]
      }
    ],
    references: [SOURCE_REFS.prayer_fiqh_compendium, SOURCE_REFS.quranenc_en_saheeh]
  }
];
