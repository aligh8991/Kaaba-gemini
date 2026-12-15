// src/data/prayerLessonsData.ts
import { PrayerLessonRecord } from '../types/project';
import { SOURCE_REFS } from './sources';

export const PRAYER_LESSONS: PrayerLessonRecord[] = [
  {
    id: 'prayer_five_daily',
    order: 1,
    title_en: 'The Five Daily Prayers (As-Salah)',
    title_ar: 'الصلوات الخمس المفروضة',
    summary_en:
      'Overview of Fajr, Dhuhr, Asr, Maghrib, and Isha and the core actions that structure daily Salah.',
    summary_ar:
      'تعريف بالصلوات الخمس (الفجر، الظهر، العصر، المغرب، العشاء) وأركانها العامة.',
    key_points_en: [
      'Performed at their designated times following ritual ablution (wudu).',
      'Comprises standing (qiyam), recitation (with Al-Fatihah), bowing (ruku), prostration (sujud), and sitting (tashahhud & taslim).'
    ],
    key_points_ar: [
      'تُؤدى في أوقاتها المعتبرة بعد الطهارة (الوضوء).',
      'تشمل القيام والقراءة (وعلى رأسها الفاتحة) والركوع والسجود والتشهد والتسليم.'
    ],
    scholarly_differences: [
      {
        topic_en: 'Recitation Behind the Imam & Prayer Details',
        topic_ar: 'القراءة خلف الإمام وبعض هيئات الصلاة',
        viewpoints_en: [
          'Jurists hold differing views across schools regarding reciting Al-Fatihah behind an imam, raising hands at specific transitions, and qunut details.'
        ],
        viewpoints_ar: [
          'تتنوع آراء المذاهب الفقهية حول قراءة الفاتحة للمأموم خلف الإمام، ورفع اليدين في مواضع الانتقال، وتفاصيل القنوت.'
        ]
      }
    ],
    references: [SOURCE_REFS.prayer_fiqh_compendium, SOURCE_REFS.kfgqpc_hafs]
  },
  {
    id: 'prayer_qiblah_wudu',
    order: 2,
    title_en: 'Purification (Wudu) & Facing the Qiblah',
    title_ar: 'الوضوء واستقبال القبلة',
    summary_en:
      'Essential conditions of ritual readiness and turning toward Masjid al-Haram in Makkah.',
    summary_ar:
      'شروط الطهارة الأساسية واستقبال القبلة شطر المسجد الحرام في مكة.',
    key_points_en: [
      'Wudu prepares the worshipper with intention and washing/wiping designated limbs.',
      'Facing toward the Kaaba / Masjid al-Haram is a core condition when able.'
    ],
    key_points_ar: [
      'يتهيأ المصلي بالوضوء بالنية وغسل ومسح الأعضاء المشروعة.',
      'استقبال القبلة شطر المسجد الحرام شرط معتبر مع القدرة.'
    ],
    scholarly_differences: [
      {
        topic_en: 'Exact Kaaba Direction vs. General Qiblah Direction',
        topic_ar: 'إصابة عين الكعبة مقابل جهة القبلة',
        viewpoints_en: [
          'Scholars distinguish between alignment when close to or inside Masjid al-Haram versus facing the general direction (jihat al-Ka‘bah) from afar.'
        ],
        viewpoints_ar: [
          'يفرّق الفقهاء بين القرب من الكعبة ومشاهدتها وبين البعد عنها في مراعاة عين الكعبة أو جهتها.'
        ]
      }
    ],
    references: [SOURCE_REFS.prayer_fiqh_compendium, SOURCE_REFS.quranenc_en_saheeh]
  }
];
