import { QuranTranslationRecord, QuranVerseRecord } from '../types/project';
import { SOURCE_REFS } from './sources';

/**
 * Immutable canonical Quranic verses (KFGQPC Uthmani Hafs).
 * Never mutate or alter these strings during search or UI rendering.
 */
export const IMMUTABLE_QURAN_VERSES: readonly QuranVerseRecord[] = Object.freeze([
  Object.freeze({
    surah: 1,
    ayah: 1,
    surah_name_en: 'Al-Fatihah',
    surah_name_ar: 'الفاتحة',
    uthmani_text: 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ',
    script_standard: 'KFGQPC Uthmani Hafs',
    source_attribution_en: SOURCE_REFS.kfgqpc_hafs.title_en,
    source_attribution_ar: SOURCE_REFS.kfgqpc_hafs.title_ar,
    license_note: 'KFGQPC Uthmani Hafs reference text'
  }),
  Object.freeze({
    surah: 1,
    ayah: 2,
    surah_name_en: 'Al-Fatihah',
    surah_name_ar: 'الفاتحة',
    uthmani_text: 'ٱلۡحَمۡدُ لِلَّهِ رَبِّ ٱلۡعَٰلَمِينَ',
    script_standard: 'KFGQPC Uthmani Hafs',
    source_attribution_en: SOURCE_REFS.kfgqpc_hafs.title_en,
    source_attribution_ar: SOURCE_REFS.kfgqpc_hafs.title_ar,
    license_note: 'KFGQPC Uthmani Hafs reference text'
  }),
  Object.freeze({
    surah: 2,
    ayah: 144,
    surah_name_en: 'Al-Baqarah',
    surah_name_ar: 'البقرة',
    uthmani_text: 'فَوَلِّ وَجۡهَكَ شَطۡرَ ٱلۡمَسۡجِدِ ٱلۡحَرَامِ',
    script_standard: 'KFGQPC Uthmani Hafs',
    source_attribution_en: SOURCE_REFS.kfgqpc_hafs.title_en,
    source_attribution_ar: SOURCE_REFS.kfgqpc_hafs.title_ar,
    license_note: 'KFGQPC Uthmani Hafs reference text'
  }),
  Object.freeze({
    surah: 3,
    ayah: 96,
    surah_name_en: 'Ali Imran',
    surah_name_ar: 'آل عمران',
    uthmani_text: 'إِنَّ أَوَّلَ بَيۡتٍ وُضِعَ لِلنَّاسِ لَلَّذِي بِبَكَّةَ مُبَارَكٗا وَهُدٗى لِّلۡعَٰلَمِينَ',
    script_standard: 'KFGQPC Uthmani Hafs',
    source_attribution_en: SOURCE_REFS.kfgqpc_hafs.title_en,
    source_attribution_ar: SOURCE_REFS.kfgqpc_hafs.title_ar,
    license_note: 'KFGQPC Uthmani Hafs reference text'
  })
]);

export const QURAN_TRANSLATIONS: QuranTranslationRecord[] = [
  {
    surah: 1,
    ayah: 1,
    translator_id: 'quranenc_en_saheeh',
    translator_name_en: 'Saheeh International (via QuranEnc)',
    translator_name_ar: 'صحيح إنترناشيونال (عبر موسوعة القرآن المترجم)',
    language: 'en',
    text: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.'
  },
  {
    surah: 1,
    ayah: 2,
    translator_id: 'quranenc_en_saheeh',
    translator_name_en: 'Saheeh International (via QuranEnc)',
    translator_name_ar: 'صحيح إنترناشيونال (عبر موسوعة القرآن المترجم)',
    language: 'en',
    text: '[All] praise is [due] to Allah, Lord of the worlds -'
  },
  {
    surah: 2,
    ayah: 144,
    translator_id: 'quranenc_en_saheeh',
    translator_name_en: 'Saheeh International (via QuranEnc)',
    translator_name_ar: 'صحيح إنترناشيونال (عبر موسوعة القرآن المترجم)',
    language: 'en',
    text: 'So turn your face toward al-Masjid al-Haram.'
  },
  {
    surah: 3,
    ayah: 96,
    translator_id: 'quranenc_en_saheeh',
    translator_name_en: 'Saheeh International (via QuranEnc)',
    translator_name_ar: 'صحيح إنترناشيونال (عبر موسوعة القرآن المترجم)',
    language: 'en',
    text: 'Indeed, the first House [of worship] established for mankind was that at Bakkah - blessed and a guidance for the worlds.'
  }
];
