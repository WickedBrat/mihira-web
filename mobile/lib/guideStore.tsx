import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { noteHistoryValueChanged } from '@/lib/historyLedger';
import { onHistoryUpdated } from '@/lib/historySync';

export const GUIDE_STORAGE_KEY = '@aksha/guide';

export async function readGuide(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(GUIDE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export async function saveGuide(name: string): Promise<void> {
  try {
    await AsyncStorage.setItem(GUIDE_STORAGE_KEY, name);
    void noteHistoryValueChanged('guide');
  } catch (err) {
    console.error('[guideStore] save error', err);
  }
}

export async function removeGuide(): Promise<void> {
  try {
    await AsyncStorage.removeItem(GUIDE_STORAGE_KEY);
    void noteHistoryValueChanged('guide');
  } catch (err) {
    console.error('[guideStore] remove error', err);
  }
}

interface GuideContextValue {
  guide: string | null;
  isLoading: boolean;
  commitToGuide: (name: string) => Promise<void>;
  clearGuide: () => Promise<void>;
}

const GuideContext = createContext<GuideContextValue>({
  guide: null,
  isLoading: true,
  commitToGuide: async () => {},
  clearGuide: async () => {},
});

export function GuideProvider({ children }: { children: React.ReactNode }) {
  const [guide, setGuide] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    readGuide().then(value => {
      setGuide(value);
      setIsLoading(false);
    });
    // Sync (another phone's newer choice) or sign-out changed the stored guide: show it.
    return onHistoryUpdated(() => {
      void readGuide().then(setGuide);
    });
  }, []);

  const commitToGuide = async (name: string) => {
    await saveGuide(name);
    setGuide(name);
  };

  const clearGuide = async () => {
    await removeGuide();
    setGuide(null);
  };

  return (
    <GuideContext.Provider value={{ guide, isLoading, commitToGuide, clearGuide }}>
      {children}
    </GuideContext.Provider>
  );
}

export function useGuide(): GuideContextValue {
  return useContext(GuideContext);
}
