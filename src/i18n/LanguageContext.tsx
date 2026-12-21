import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  AnomalyType,
  ReportStatus,
  RescueTeam,
  UrgencyLevel,
} from '../types/report';
import {
  Language,
  translateAnimalOption,
  translateAnomaly,
  translateStatus,
  translateTeam,
  translateUrgency,
  Translations,
  TRANSLATIONS,
} from './translations';

const STORAGE_KEY = 'aas-language';

function readInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'zh-TW') {
      return saved;
    }
  } catch {
    // Ignore storage access errors (e.g. restricted browser contexts)
  }
  return 'en';
}

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: Translations;
  tStatus: (status: ReportStatus) => string;
  tUrgency: (urgency: UrgencyLevel) => string;
  tAnomaly: (anomaly: AnomalyType) => string;
  tAnimal: (animalType: string) => string;
  tTeam: (team: RescueTeam) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(readInitialLanguage);

  useEffect(() => {
    document.documentElement.lang =
      language === 'zh-TW' ? 'zh-Hant-TW' : 'en';
    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage write errors
    }
  }, [language]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'en' ? 'zh-TW' : 'en'));
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
      t: TRANSLATIONS[language],
      tStatus: (status) => translateStatus(status, language),
      tUrgency: (urgency) => translateUrgency(urgency, language),
      tAnomaly: (anomaly) => translateAnomaly(anomaly, language),
      tAnimal: (animalType) => translateAnimalOption(animalType, language),
      tTeam: (team) => translateTeam(team, language),
    }),
    [language, setLanguage, toggleLanguage]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
