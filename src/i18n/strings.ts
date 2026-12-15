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
  enterBuildingAction: string;
  exitRoomAction: string;
  inspectStationAction: string;
  courtyardHint: string;
  interiorHint: string;
  quranCenterTitle: string;
  prayerEducationTitle: string;
  encyclopediaTitle: string;
  islamicHistoryTitle: string;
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
  appSubtitle: 'Interactive Mataf & Corner Halls',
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
  enterBuildingAction: 'Enter',
  exitRoomAction: 'Exit to Courtyard',
  inspectStationAction: 'Explore',
  courtyardHint: 'Tap to walk • Pinch to zoom • Walk to corner doors to enter',
  interiorHint: 'Tap to walk • Approach stations to study • Tap doorway mat to exit',
  quranCenterTitle: 'Quran Center (Uthmani Hafs)',
  prayerEducationTitle: 'Prayer Education Hall',
  encyclopediaTitle: 'Courtyard Library & Search',
  islamicHistoryTitle: 'Islamic History Hall',
  settingsTitle: 'Audio & Display Settings',
  searchPlaceholder: 'Search verses, prayer lessons, history...',
  allCategories: 'All',
  sourceLabel: 'Sources & References',
  scholarlyNotesLabel: 'Notes on Scholarly Differences',
  quranScriptNotice:
    'Canonical KFGQPC Uthmani Hafs text is stored immutably and separated from translations.',
  catFootsteps: 'Footsteps',
  catCrowd: 'Courtyard Crowd',
  catWind: 'Breeze & Air',
  catMosque: 'Haram Ambience',
  muteLabel: 'Mute',
  unmuteLabel: 'Unmute',
  closeLabel: 'Close',
  landscapeNoticeTitle: 'Portrait Mode Required',
  landscapeNoticeBody: 'Please rotate your device back to portrait orientation.'
};

const AR_STRINGS: UiStrings = {
  appTitle: 'مشروع الكعبة',
  appSubtitle: 'الصحن التفاعلي وقاعات الأركان',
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
  enterBuildingAction: 'دخول',
  exitRoomAction: 'العودة إلى الصحن',
  inspectStationAction: 'استعراض',
  courtyardHint: 'انقر للمشي • قرّب للتكبير • توجّه إلى أبواب الأركان للدخول',
  interiorHint: 'انقر للمشي • اقترب من المنصات للدراسة • توجّه للمخرج للعودة',
  quranCenterTitle: 'مركز القرآن الكريم (حفص العثماني)',
  prayerEducationTitle: 'قاعة تعليم الصلاة',
  encyclopediaTitle: 'مكتبة الصحن والبحث',
  islamicHistoryTitle: 'قاعة التاريخ الإسلامي',
  settingsTitle: 'إعدادات الصوت والعرض',
  searchPlaceholder: 'ابحث في الآيات ودروس الصلاة والتاريخ...',
  allCategories: 'الكل',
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
  landscapeNoticeBody: 'يرجى تدوير الهاتف إلى الوضع الرأسي لمتابعة التجربة.'
};

export function getStrings(locale: LocaleCode): UiStrings {
  return locale === 'ar' ? AR_STRINGS : EN_STRINGS;
}

export function applyDocumentLocale(locale: LocaleCode): void {
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
}
