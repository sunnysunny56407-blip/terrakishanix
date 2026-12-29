import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { SupportedLanguage } from '@/types/database';

export interface LanguageMeta {
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
}

/**
 * Extensible locale registry — add new Indian languages here without rebuilding the app.
 */
export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
];

type TranslationDict = Record<string, string>;

const translations: Record<SupportedLanguage, TranslationDict> = {
  en: {
    'brand.tagline': 'Intelligence Rooted in Agriculture.',
    'nav.home': 'Home',
    'nav.myFarm': 'My Farm',
    'nav.cropScan': 'Crop Scan',
    'nav.aiSaathi': 'AI Saathi',
    'nav.profile': 'Profile',
    'nav.journey': 'Health Journey',
    'nav.experts': 'Expert Connect',
    'nav.weather': 'Weather',
    'nav.diary': 'Farm Diary',
    'nav.mandi': 'Mandi Prices',
    'nav.schemes': 'Govt Schemes',
    'nav.marketplace': 'Marketplace',
    'nav.equipment': 'Equipment Rental',
    'nav.store': 'Agri Store',
    'nav.notifications': 'Notifications',
    'nav.admin': 'Admin Console',
    'nav.about': 'About & Team',
    'nav.signOut': 'Sign Out',
    'nav.signIn': 'Sign In',
    'nav.getStarted': 'Get Started',
    'dashboard.welcome': 'Namaste',
    'dashboard.subtitle': 'Your intelligent farming companion with real farm records and verified agri knowledge.',
    'dashboard.addFirstFarm': 'Set up your first farm',
    'dashboard.addFirstFarmDesc': 'Add your farm, fields, and active crops so AI Saathi and Crop Scan remember your crop journey.',
    'dashboard.quickActions': 'Quick Actions',
    'dashboard.activeFarms': 'Active Farms',
    'dashboard.activeCrops': 'Active Crops',
    'dashboard.recentScans': 'Recent Crop Scans',
    'dashboard.recentChats': 'Recent AI Saathi Chats',
    'dashboard.weatherTitle': 'Weather Intelligence',
    'dashboard.refreshWeather': 'Refresh Live Weather',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.loading': 'Loading...',
    'common.retry': 'Try again',
    'common.optional': 'Optional',
    'common.comingSoon': 'Early Preview',
    'auth.email': 'Email address',
    'auth.password': 'Password',
    'auth.fullName': 'Full name',
    'auth.loginTitle': 'Welcome back to TerraKisanix',
    'auth.registerTitle': 'Create your TerraKisanix account',
    'auth.forgotPassword': 'Forgot password?',
  },
  te: {
    'brand.tagline': 'వ్యవసాయంలో వేళ్లూనుకున్న మేధస్సు.',
    'nav.home': 'హోమ్',
    'nav.myFarm': 'నా పొలం',
    'nav.cropScan': 'పంట స్కాన్',
    'nav.aiSaathi': 'AI సాథీ',
    'nav.profile': 'ప్రొఫైల్',
    'nav.journey': 'పంట ఆరోగ్య ప్రయాణం',
    'nav.experts': 'నిపుణుల సలహా',
    'nav.weather': 'వాతావరణం',
    'nav.diary': 'వ్యవసాయ డైరీ',
    'nav.mandi': 'మండి ధరలు',
    'nav.schemes': 'ప్రభుత్వ పథకాలు',
    'nav.marketplace': 'మార్కెట్‌ప్లేస్',
    'nav.equipment': 'యంత్రాల అద్దె',
    'nav.store': 'అగ్రి స్టోర్',
    'nav.notifications': 'నోటిఫికేషన్లు',
    'nav.admin': 'అడ్మిన్ కన్సోల్',
    'nav.about': 'మా గురించి',
    'nav.signOut': 'లాగ్ అవుట్',
    'nav.signIn': 'లాగిన్',
    'nav.getStarted': 'ప్రారంభించండి',
    'dashboard.welcome': 'నమస్కారం',
    'dashboard.subtitle': 'మీ పొలం వివరాలు మరియు ధృవీకరించిన వ్యవసాయ జ్ఞానంతో మీ స్మార్ట్ సహచరుడు.',
    'dashboard.addFirstFarm': 'మీ మొదటి పొలాన్ని జోడించండి',
    'dashboard.addFirstFarmDesc': 'AI సాథీ మరియు పంట స్కాన్ మీ పంట ప్రయాణాన్ని గుర్తుంచుకునేందుకు మీ పొలం, భూములు మరియు పంటలను నమోదు చేయండి.',
    'dashboard.quickActions': 'త్వరిత చర్యలు',
    'dashboard.activeFarms': 'సక్రియ పొలాలు',
    'dashboard.activeCrops': 'సక్రియ పంటలు',
    'dashboard.recentScans': 'ఇటీవలి పంట స్కాన్లు',
    'dashboard.recentChats': 'ఇటీవలి AI సాథీ సంభాషణలు',
    'dashboard.weatherTitle': 'వాతావరణ సమాచారం',
    'dashboard.refreshWeather': 'తాజా వాతావరణం చూడండి',
    'common.save': 'భద్రపరచు',
    'common.cancel': 'రద్దు',
    'common.delete': 'తొలగించు',
    'common.loading': 'లోడ్ అవుతోంది...',
    'common.retry': 'మళ్లీ ప్రయత్నించండి',
    'common.optional': 'ఐచ్ఛికం',
    'common.comingSoon': 'ప్రారంభ దశ',
    'auth.email': 'ఈమెయిల్ చిరునామా',
    'auth.password': 'పాస్‌వర్డ్',
    'auth.fullName': 'పూర్తి పేరు',
    'auth.loginTitle': 'TerraKisanix కి స్వాగతం',
    'auth.registerTitle': 'TerraKisanix ఖాతా సృష్టించండి',
    'auth.forgotPassword': 'పాస్‌వర్డ్ మర్చిపోయారా?',
  },
  hi: {
    'brand.tagline': 'कृषि में निहित बुद्धिमत्ता।',
    'nav.home': 'होम',
    'nav.myFarm': 'मेरा खेत',
    'nav.cropScan': 'फसल स्कैन',
    'nav.aiSaathi': 'AI साथी',
    'nav.profile': 'प्रोफ़ाइल',
    'nav.journey': 'फसल स्वास्थ्य यात्रा',
    'nav.experts': 'विशेषज्ञ सहायता',
    'nav.weather': 'मौसम',
    'nav.diary': 'खेत डायरी',
    'nav.mandi': 'मंडी भाव',
    'nav.schemes': 'सरकारी योजनाएं',
    'nav.marketplace': 'मार्केटप्लेस',
    'nav.equipment': 'उपकरण किराया',
    'nav.store': 'एग्री स्टोर',
    'nav.notifications': 'सूचनाएं',
    'nav.admin': 'एडमिन कंसोल',
    'nav.about': 'हमारे बारे में',
    'nav.signOut': 'लॉग आउट',
    'nav.signIn': 'लॉग इन',
    'nav.getStarted': 'शुरू करें',
    'dashboard.welcome': 'नमस्ते',
    'dashboard.subtitle': 'आपके खेत के रिकॉर्ड और सत्यापित कृषि ज्ञान के साथ आपका बुद्धिमान कृषि साथी।',
    'dashboard.addFirstFarm': 'अपना पहला खेत जोड़ें',
    'dashboard.addFirstFarmDesc': 'अपने खेत, प्लॉट और सक्रिय फसलें जोड़ें ताकि AI साथी और फसल स्कैन आपकी फसल यात्रा याद रख सकें।',
    'dashboard.quickActions': 'त्वरित कार्य',
    'dashboard.activeFarms': 'सक्रिय खेत',
    'dashboard.activeCrops': 'सक्रिय फसलें',
    'dashboard.recentScans': 'हाल के फसल स्कैन',
    'dashboard.recentChats': 'हाल की AI साथी बातचीत',
    'dashboard.weatherTitle': 'मौसम जानकारी',
    'dashboard.refreshWeather': 'ताज़ा मौसम देखें',
    'common.save': 'सहेजें',
    'common.cancel': 'रद्द करें',
    'common.delete': 'हटाएं',
    'common.loading': 'लोड हो रहा है...',
    'common.retry': 'पुनः प्रयास करें',
    'common.optional': 'वैकल्पिक',
    'common.comingSoon': 'प्रारंभिक झलक',
    'auth.email': 'ईमेल पता',
    'auth.password': 'पासवर्ड',
    'auth.fullName': 'पूरा नाम',
    'auth.loginTitle': 'TerraKisanix में आपका स्वागत है',
    'auth.registerTitle': 'अपना TerraKisanix खाता बनाएं',
    'auth.forgotPassword': 'पासवर्ड भूल गए?',
  },
};

interface I18nContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: (key: string, fallback?: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  language: 'en',
  setLanguage: () => {},
  t: (key, fallback) => fallback || key,
});

const STORAGE_KEY = 'terrakisanix_lang';

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLangState] = useState<SupportedLanguage>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'te' || saved === 'hi' || saved === 'en') return saved;
    return 'en';
  });

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = (lang: SupportedLanguage) => {
    setLangState(lang);
    localStorage.setItem(STORAGE_KEY, lang);
  };

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      setLanguage,
      t: (key: string, fallback?: string) => translations[language]?.[key] ?? translations.en[key] ?? fallback ?? key,
    }),
    [language]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
