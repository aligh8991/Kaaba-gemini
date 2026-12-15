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
    worldHint: 'Tap floor to walk • Pinch to zoom'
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
    worldHint: 'انقر للمشي • قرّب أو بعّد بإصبعين'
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
