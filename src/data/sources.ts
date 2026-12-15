import { SourceReference } from '../types/project';

export const SOURCE_REFS: Record<string, SourceReference> = {
  kfgqpc_hafs: {
    id: 'kfgqpc_hafs',
    title_en: 'King Fahd Complex (KFGQPC) — Mushaf Al-Madinah (Hafs an Asim)',
    title_ar: 'مجمع الملك فهد لطباعة المصحف الشريف — مصحف المدينة (حفص عن عاصم)',
    authorOrBody_en: 'King Fahd Glorious Quran Printing Complex',
    authorOrBody_ar: 'مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة',
    editionOrDetail: 'Uthmani Hafs Standard'
  },
  quranenc_en_saheeh: {
    id: 'quranenc_en_saheeh',
    title_en: 'English Translation of Meanings (Saheeh International)',
    title_ar: 'الترجمة الإنجليزية لمعاني القرآن (صحيح إنترناشيونال)',
    authorOrBody_en: 'Saheeh International / QuranEnc Verified Catalog',
    authorOrBody_ar: 'موسوعة القرآن المترجم (QuranEnc)'
  },
  prayer_fiqh_compendium: {
    id: 'prayer_fiqh_compendium',
    title_en: 'Comparative Fiqh of Salah & Purification Overview',
    title_ar: 'مدخل منهجي إلى أحكام الطهارة والصلاة والمذاهب الفقهية',
    authorOrBody_en: 'Classical & Contemporary Fiqh Reference Works',
    authorOrBody_ar: 'مراجع الفقه الإسلامي المعتمدة والمقارنة'
  },
  makkah_history_ref: {
    id: 'makkah_history_ref',
    title_en: 'Chronicles of Makkah & Masjid al-Haram Architecture',
    title_ar: 'أخبار مكة وتاريخ عمارة المسجد الحرام',
    authorOrBody_en: 'Classical Islamic Historiography & Architectural Records',
    authorOrBody_ar: 'كتب التاريخ المكي وعمارة الحرم الشريف'
  }
};
