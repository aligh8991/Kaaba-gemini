import { LocaleCode } from '../types/project';

export type { LocaleCode };

export interface UiStrings {
  appTitle: string;
  appSubtitle: string;
  languageToggleLabel: string;
  genderLabel: string;
  malePilgrim: string;
  femalePilgrim: string;
  skinToneLabel: string;
  headwearLabel: string;
  attireStyleLabel: string;
  enterCourtyard: string;
  menuButton: string;
  dayLabel: string;
  nightLabel: string;
  makkahTimeLabel: string;
  manualTimeLabel: string;
  interactButton: string;
  worldHint: string;
  quranCenterTitle: string;
  prayerEducationTitle: string;
  encyclopediaTitle: string;
  settingsTitle: string;
  searchPlaceholder: string;
  allCategories: string;
  sourceLabel: string;
  scholarlyNotesLabel: string;
  quranScriptNotice: string;
  catFootsteps: string;
  catCrowd: string;
  catWind: string;
  catMosque: string;
  muteLabel: string;
  unmuteLabel: string;
  closeLabel: string;
  landscapeNoticeTitle: string;
  landscapeNoticeBody: string;
}

const EN_STRINGS: UiStrings = {
  appTitle: 'PROJECT KAABA',
  appSubtitle: 'Interactive Courtyard Encyclopedia',
  languageToggleLabel: 'العربية',
  genderLabel: 'Pilgrim',
  malePilgrim: 'Male (Ihram)',
  femalePilgrim: 'Female (Modest)',
  skinToneLabel: 'Skin Tone',
  headwearLabel: 'Head / Cover',
  attireStyleLabel: 'Attire Style',
  enterCourtyard: 'ENTER COURTYARD',
  menuButton: 'MENU',
  dayLabel: 'Day',
  nightLabel: 'Night',
  makkahTimeLabel: 'Makkah',
  manualTimeLabel: 'Manual',
  interactButton: 'Open',
  worldHint: 'Tap to walk • Pinch to zoom • Approach stations to open',
  quranCenterTitle: 'Quran Center (Uthmani Hafs)',
  prayerEducationTitle: 'Prayer Education',
  encyclopediaTitle: 'Courtyard Encyclopedia & Search',
  settingsTitle: 'Audio, Time & Display Settings',
  searchPlaceholder: 'Search lessons, verses, topics...',
  allCategories: 'All Sections',
  sourceLabel: 'Sources & References',
  scholarlyNotesLabel: 'Notes on Scholarly Differences',
  quranScriptNotice:
    'Canonical KFGQPC Uthmani Hafs text is stored immutably and kept separate from translations.',
  catFootsteps: 'Footsteps',
  catCrowd: 'Courtyard Crowd',
  catWind: 'Breeze & Air',
  catMosque: 'Haram Ambience',
  muteLabel: 'Mute',
  unmuteLabel: 'Unmute',
  closeLabel: 'Close',
  landscapeNoticeTitle: 'Portrait Mode Required',
  landscapeNoticeBody: 'Please rotate your device back to portrait orientation to explore Project Kaaba.'
};

const AR_STRINGS: UiStrings = {
  appTitle: 'مشروع الكعبة',
  appSubtitle: 'موسوعة صحن المسجد الحرام التفاعلية',
  languageToggleLabel: 'English',
  genderLabel: 'الزائر / المعتمر',
  malePilgrim: 'ذكر (إحرام)',
  femalePilgrim: 'أنثى (لباس محتشم)',
  skinToneLabel: 'لون البشرة',
  headwearLabel: 'غطاء الرأس',
  attireStyleLabel: 'نمط اللباس',
  enterCourtyard: 'دخول الصحن',
  menuButton: 'القائمة',
  dayLabel: 'نهار',
  nightLabel: 'ليل',
  makkahTimeLabel: 'مكة',
  manualTimeLabel: 'يدوي',
  interactButton: 'فتح',
  worldHint: 'انقر للمشي • قرّب للتكبير • اقترب من المحطات التعليمية',
  quranCenterTitle: 'مركز القرآن الكريم (حفص العثماني)',
  prayerEducationTitle: 'تعليم الصلاة',
  encyclopediaTitle: 'الموسوعة والبحث',
  settingsTitle: 'إعدادات الصوت والوقت والعرض',
  searchPlaceholder: 'ابحث في الدروس والآيات والموضوعات...',
  allCategories: 'جميع الأقسام',
  sourceLabel: 'المصادر والمراجع',
  scholarlyNotesLabel: 'تنبيهات حول الفروق الفقهية',
  quranScriptNotice:
    'النص القرآني برسم المصحف العثماني (حفص - مجمع الملك فهد) محفوظ دون تعديل ومفصول عن الترجمة.',
  catFootsteps: 'وقع الخطوات',
  catCrowd: 'أجواء الصحن',
  catWind: 'نسيم الهواء',
  catMosque: 'أجواء الحرم',
  muteLabel: 'كتم',
  unmuteLabel: 'تشغيل',
  closeLabel: 'إغلاق',
  landscapeNoticeTitle: 'الوضع الرأسي مطلوب',
  landscapeNoticeBody: 'يرجى تدوير الهاتف إلى الوضع الرأسي لمتابعة تجربة مشروع الكعبة.'
};

export function getStrings(locale: LocaleCode): UiStrings {
  return locale === 'ar' ? AR_STRINGS : EN_STRINGS;
}

export function applyDocumentLocale(locale: LocaleCode): void {
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
}
