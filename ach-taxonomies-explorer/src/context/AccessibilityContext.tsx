import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

export type TextScale = 'normal' | 'large' | 'xlarge';

export interface AccessibilitySettings {
  textScale: TextScale;
  highContrast: boolean;
  reducedMotion: boolean;
  dyslexiaFriendly: boolean;
}

interface AccessibilityContextValue {
  settings: AccessibilitySettings;
  setTextScale: (scale: TextScale) => void;
  toggleHighContrast: () => void;
  toggleReducedMotion: () => void;
  toggleDyslexiaFriendly: () => void;
  resetSettings: () => void;
}

const STORAGE_KEY = 'ach-explorer-a11y-v1';

function getInitialSettings(): AccessibilitySettings {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<AccessibilitySettings>;
        return {
          textScale:
            parsed.textScale === 'large' || parsed.textScale === 'xlarge'
              ? parsed.textScale
              : 'normal',
          highContrast: Boolean(parsed.highContrast),
          reducedMotion:
            typeof parsed.reducedMotion === 'boolean'
              ? parsed.reducedMotion
              : Boolean(prefersReduced),
          dyslexiaFriendly: Boolean(parsed.dyslexiaFriendly),
        };
      }
    } catch {
      // Ignore storage errors
    }
  }

  return {
    textScale: 'normal',
    highContrast: false,
    reducedMotion: Boolean(prefersReduced),
    dyslexiaFriendly: false,
  };
}

const AccessibilityContext = createContext<AccessibilityContextValue | null>(
  null
);

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AccessibilitySettings>(getInitialSettings);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.textScale = settings.textScale;
    root.classList.toggle('a11y-high-contrast', settings.highContrast);
    root.classList.toggle('a11y-reduced-motion', settings.reducedMotion);
    root.classList.toggle('a11y-dyslexia', settings.dyslexiaFriendly);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  const value: AccessibilityContextValue = {
    settings,
    setTextScale: (textScale) =>
      setSettings((prev) => ({ ...prev, textScale })),
    toggleHighContrast: () =>
      setSettings((prev) => ({ ...prev, highContrast: !prev.highContrast })),
    toggleReducedMotion: () =>
      setSettings((prev) => ({ ...prev, reducedMotion: !prev.reducedMotion })),
    toggleDyslexiaFriendly: () =>
      setSettings((prev) => ({
        ...prev,
        dyslexiaFriendly: !prev.dyslexiaFriendly,
      })),
    resetSettings: () =>
      setSettings({
        textScale: 'normal',
        highContrast: false,
        reducedMotion: false,
        dyslexiaFriendly: false,
      }),
  };

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used within AccessibilityProvider');
  }
  return ctx;
}
