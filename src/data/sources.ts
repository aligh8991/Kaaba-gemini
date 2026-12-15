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
  quranenc_ar_muyassar: {
    id: 'quranenc_ar_muyassar',
    title_en: 'At-Tafsir Al-Muyassar (Concise Arabic Explanation)',
    title_ar: 'التفسير الميسر',
    authorOrBody_en: 'King Fahd Complex Scholarly Committee',
    authorOrBody_ar: 'نخبة من العلماء — مجمع الملك فهد'
  },
  prayer_fiqh_compendium: {
    id: 'prayer_fiqh_compendium',
    title_en: 'Comparative Fiqh of Salah & Purification Overview',
    title_ar: 'مدخل منهجي إلى أحكام الطهارة والصلاة والمذاهب الفقهية',
    authorOrBody_en: 'Published Classical & Contemporary Fiqh Reference Works',
    authorOrBody_ar: 'مراجع الفقه الإسلامي المعتمدة والمقارنة'
  }
};
