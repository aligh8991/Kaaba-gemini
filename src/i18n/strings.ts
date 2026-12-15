export type LocaleCode = 'en' | 'ar';

export interface UiStrings {
  appTitle: string;
  subtitle: string;
  loading: string;
  enterWorld: string;
  languageButton: string;
  landscapeTitle: string;
  landscapeMessage: string;
  placeholderNotice: string;
  backToMenu: string;
  worldHint: string;
  genderLabel: string;
  maleLabel: string;
  femaleLabel: string;
  skinLabel: string;
  headwearLabel: string;
  attireLabel: string;
  makkahTimeMode: string;
  manualTimeMode: string;
  audioPanelTitle: string;
  catFootsteps: string;
  catCrowd: string;
  catWind: string;
  catMosque: string;
  muteLabel: string;
  unmuteLabel: string;
}

const STRINGS: Record<LocaleCode, UiStrings> = {
  en: {
    appTitle: 'PROJECT KAABA',
    subtitle: 'Interactive Courtyard Encyclopedia',
    loading: 'Generating micro-pixel foundations...',
    enterWorld: 'ENTER COURTYARD',
    languageButton: 'العربية',
    landscapeTitle: 'Portrait Mode Required',
    landscapeMessage:
      'Project Kaaba is designed for portrait mobile screens. Please rotate your device to portrait.',
    placeholderNotice: 'Milestone 1 Stage Ready — World & Gameplay arrive in Milestone 2.',
    backToMenu: 'MENU',
    worldHint: 'Tap to walk • Pinch to zoom',
    genderLabel: 'Pilgrim',
    maleLabel: 'Male (Ihram)',
    femaleLabel: 'Female (Modest)',
    skinLabel: 'Skin Tone',
    headwearLabel: 'Head / Cover',
    attireLabel: 'Attire Style',
    makkahTimeMode: 'Makkah Time',
    manualTimeMode: 'Manual Time',
    audioPanelTitle: 'Ambient Audio & Time',
    catFootsteps: 'Footsteps',
    catCrowd: 'Crowd',
    catWind: 'Wind',
    catMosque: 'Mosque Ambience',
    muteLabel: 'Mute',
    unmuteLabel: 'On'
  },
  ar: {
    appTitle: 'مشروع الكعبة',
    subtitle: 'موسوعة تفاعلية لساحة المسجد الحرام',
    loading: 'جارٍ إنشاء العناصر البصرية الدقيقة...',
    enterWorld: 'دخول الساحة',
    languageButton: 'English',
    landscapeTitle: 'الوضع الرأسي مطلوب',
    landscapeMessage:
      'تم تصميم مشروع الكعبة للشاشات الرأسية. يرجى تدوير الجهاز إلى الوضع الرأسي للمتابعة.',
    placeholderNotice: 'أساس المرحلة الأولى جاهز — ستُضاف الخريطة واللعب في المرحلة الثانية.',
    backToMenu: 'القائمة',
    worldHint: 'انقر للمشي • قرّب أو بعّد بإصبعين',
    genderLabel: 'الشخصية',
    maleLabel: 'ذكر (إحرام)',
    femaleLabel: 'أنثى (لباس محتشم)',
    skinLabel: 'لون البشرة',
    headwearLabel: 'الغطاء',
    attireLabel: 'تفاصيل اللباس',
    makkahTimeMode: 'توقيت مكة',
    manualTimeMode: 'وقت يدوي',
    audioPanelTitle: 'الصوت المحيط والوقت',
    catFootsteps: 'الخطوات',
    catCrowd: 'الحشود',
    catWind: 'النسيم',
    catMosque: 'أجواء الحرم',
    muteLabel: 'كتم',
    unmuteLabel: 'مفعل'
  }
};

export function getStrings(locale: LocaleCode): UiStrings {
  return STRINGS[locale] ?? STRINGS.en;
}

export function applyDocumentLocale(locale: LocaleCode): void {
  const isRtl = locale === 'ar';
  document.documentElement.lang = locale;
  document.documentElement.dir = isRtl ? 'rtl' : 'ltr';

  const strings = getStrings(locale);
  const titleEl = document.getElementById('landscape-title');
  const msgEl = document.getElementById('landscape-message');
  if (titleEl) titleEl.textContent = strings.landscapeTitle;
  if (msgEl) msgEl.textContent = strings.landscapeMessage;
}
