import { useCallback, useEffect, useState } from 'react';

export type ActiveLanguageCode = 'en' | 'am' | 'om' | 'so' | 'sw' | 'zh';

export interface LanguageLocaleOption {
  code: string;
  nativeName: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
  activeBundle: boolean;
}

export const SUPPORTED_LANGUAGES: LanguageLocaleOption[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', dir: 'ltr', activeBundle: true },
  { code: 'am', nativeName: 'አማርኛ', englishName: 'Amharic', dir: 'ltr', activeBundle: true },
  { code: 'om', nativeName: 'Afaan Oromoo', englishName: 'Oromo', dir: 'ltr', activeBundle: true },
  { code: 'so', nativeName: 'Af-Soomaali', englishName: 'Somali', dir: 'ltr', activeBundle: true },
  { code: 'sw', nativeName: 'Kiswahili (Kenya)', englishName: 'Swahili', dir: 'ltr', activeBundle: true },
  { code: 'zh', nativeName: '中文 (简体)', englishName: 'Chinese (Simplified)', dir: 'ltr', activeBundle: true },
];

// Extensible RTL & regional locale registry prepared for additional translation files
export const EXTENSIBLE_LOCALE_REGISTRY: LanguageLocaleOption[] = [
  ...SUPPORTED_LANGUAGES,
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', dir: 'rtl', activeBundle: false },
  { code: 'ti', nativeName: 'ትግርኛ', englishName: 'Tigrinya', dir: 'ltr', activeBundle: false },
  { code: 'fr', nativeName: 'Français', englishName: 'French', dir: 'ltr', activeBundle: false },
];

export interface TranslationDictionary {
  nav: {
    home: string;
    products: string;
    order: string;
    blog: string;
    about: string;
    contact: string;
    faq: string;
    helpCenter: string;
    admin: string;
    signIn: string;
    account: string;
    searchPlaceholder: string;
  };
  hero: {
    tagline: string;
    headline: string;
    subtitle: string;
    exploreProducts: string;
    orderNow: string;
    learnAboutUs: string;
  };
  sections: {
    categoriesTitle: string;
    categoriesSubtitle: string;
    featuredTitle: string;
    featuredSubtitle: string;
    benefitsTitle: string;
    blogTitle: string;
    blogSubtitle: string;
    videosTitle: string;
    appTitle: string;
    staffTitle: string;
    newsletterTitle: string;
  };
  actions: {
    viewProducts: string;
    viewDetails: string;
    orderNow: string;
    addToCart: string;
    readMore: string;
    exploreMore: string;
    subscribe: string;
    submitOrder: string;
    contactForPrice: string;
  };
}

const DEFAULT_EN: TranslationDictionary = {
  nav: {
    home: 'Home',
    products: 'Products',
    order: 'Order',
    blog: 'Blog',
    about: 'About',
    contact: 'Contact',
    faq: 'FAQ',
    helpCenter: 'Help Center',
    admin: 'Admin',
    signIn: 'Sign In',
    account: 'Account',
    searchPlaceholder: 'Search products, categories, blog...',
  },
  hero: {
    tagline: 'The Home of Quality Product',
    headline: 'Build an Business with seven Sunday',
    subtitle:
      'Seven Sunday Manufacturing & Trading PLC manufactures and supplies durable carpets, prayer mats, aluminum insulation sheets, mattresses, acoustic soundproofing, and studio materials across Ethiopia.',
    exploreProducts: 'Explore Products',
    orderNow: 'Order Now',
    learnAboutUs: 'Learn About Us',
  },
  sections: {
    categoriesTitle: 'Product Categories',
    categoriesSubtitle: 'Explore all eight Seven Sunday Ethiopia manufacturing and trading collections.',
    featuredTitle: 'Featured Products',
    featuredSubtitle: 'Handpicked bedding and comfort essentials — Tirase & Konferete berede lebese.',
    benefitsTitle: 'Why Partner With Seven Sunday',
    blogTitle: 'Latest Insights & Stories',
    blogSubtitle: 'Read all case studies about our product',
    videosTitle: 'Manufacturing & Product Showcase',
    appTitle: 'Click here to download our app',
    staffTitle: 'Leadership & Team',
    newsletterTitle: 'Stay Updated With New Arrivals',
  },
  actions: {
    viewProducts: 'View Products',
    viewDetails: 'View Details',
    orderNow: 'Order Now',
    addToCart: 'Add to Basket',
    readMore: 'Read More',
    exploreMore: 'Explore More',
    subscribe: 'Subscribe',
    submitOrder: 'Submit Order',
    contactForPrice: 'Contact for Price',
  },
};

const BUNDLE_CACHE: Partial<Record<ActiveLanguageCode, TranslationDictionary>> = {
  en: DEFAULT_EN,
};

export function useTranslation() {
  const [lang, setLangState] = useState<ActiveLanguageCode>(() => {
    const saved = localStorage.getItem('ss_lang');
    if (saved === 'en' || saved === 'am' || saved === 'om' || saved === 'so' || saved === 'sw' || saved === 'zh') {
      return saved;
    }
    return 'en';
  });
  const [t, setT] = useState<TranslationDictionary>(() => BUNDLE_CACHE[lang] || DEFAULT_EN);

  useEffect(() => {
    const meta = EXTENSIBLE_LOCALE_REGISTRY.find((l) => l.code === lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = meta?.dir || 'ltr';

    let active = true;
    const cached = BUNDLE_CACHE[lang];
    if (cached) {
      setT(cached);
      return;
    }

    fetch(`/assets/translations/${lang}.json`)
      .then((res) => (res.ok ? res.json() : DEFAULT_EN))
      .then((json: TranslationDictionary) => {
        if (!active) return;
        BUNDLE_CACHE[lang] = json;
        setT(json);
      })
      .catch(() => {
        if (active) setT(DEFAULT_EN);
      });

    return () => {
      active = false;
    };
  }, [lang]);

  const setLanguage = useCallback((next: ActiveLanguageCode) => {
    localStorage.setItem('ss_lang', next);
    setLangState(next);
  }, []);

  return { lang, setLanguage, t, languages: SUPPORTED_LANGUAGES };
}
