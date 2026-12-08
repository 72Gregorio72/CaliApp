import AsyncStorage from '@react-native-async-storage/async-storage';
import { THEMES, isThemeId, setPalette, type ThemeId } from '@/constants/theme';
import { setLbs as setStatsLbs } from '@/lib/stats';
import { createContext, useContext, useEffect, useState } from 'react';

type CustomThemeContextType = {
  primaryColor: string;
  secondaryColor: string;
  setPrimaryColor: (color: string) => Promise<void>;
  setSecondaryColor: (color: string) => Promise<void>;
  theme: ThemeId;
  setTheme: (t: ThemeId) => Promise<void>;
  darkMode: boolean; // derived from the theme

  lbs: boolean;
  setLbs: (lbs: boolean) => Promise<void>;
  /** Picture-in-Picture window when leaving the app mid-workout (Android). */
  pip: boolean;
  setPip: (on: boolean) => Promise<void>;
  isLoading: boolean;
};

const CustomThemeContext = createContext<CustomThemeContextType | null>(null);

const PRIMARY_KEY = '@gym_app_primary_color';
const SECONDARY_KEY = '@gym_app_secondary_color';
const DARK_KEY = '@gym_app_dark_mode'; // legacy, read once to migrate to THEME_KEY
const THEME_KEY = '@gym_app_theme';
const LBS_KEY = '@gym_app_lbs';
const PIP_KEY = '@gym_app_pip';

// Colori di default
export const DEFAULT_PRIMARY = '#C9F04A'; // Lime
export const DEFAULT_SECONDARY = '#FF8A65'; // Arancio

export const PRIMARY_COLOR_OPTIONS = [
  { name: 'Lime', value: '#C9F04A' },
  { name: 'Azzurro', value: '#7AA0FF' },
  { name: 'Smeraldo', value: '#4CAF50' },
  { name: 'Corallo', value: '#FF6B6B' },
  { name: 'Viola', value: '#BA68C8' },
  { name: 'Arancio', value: '#FF8A65' },
  { name: 'Giallo', value: '#FFD54F' },
];

export const SECONDARY_COLOR_OPTIONS = [
  { name: 'Arancio', value: '#FF8A65' },
  { name: 'Viola', value: '#BA68C8' },
  { name: 'Smeraldo', value: '#4CAF50' },
  { name: 'Azzurro', value: '#7AA0FF' },
  { name: 'Grigio', value: '#A0A0A0' },
  { name: 'Rosa', value: '#FF80AB' },
];

export function CustomThemeProvider({ children }: { children: React.ReactNode }) {
  const [primaryColor, setPrimaryState] = useState(DEFAULT_PRIMARY);
  const [secondaryColor, setSecondaryState] = useState(DEFAULT_SECONDARY);
  const [theme, setThemeState] = useState<ThemeId>('light');
  const [lbs, setLbsState] = useState(false);
  const [pip, setPipState] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  const loadThemeColors = async () => {
    try {
      const storedPrimary = await AsyncStorage.getItem(PRIMARY_KEY);
      const storedSecondary = await AsyncStorage.getItem(SECONDARY_KEY);
      const stored = await AsyncStorage.getItem(THEME_KEY);
      // older installs only had the dark mode switch
      const t: ThemeId = isThemeId(stored) ? stored : (await AsyncStorage.getItem(DARK_KEY)) === '1' ? 'dark' : 'light';
      if (t !== 'light') {
        setPalette(t); // before the state change so the remounted screens read the new palette
        setThemeState(t);
      }
      if ((await AsyncStorage.getItem(LBS_KEY)) === '1') {
        setStatsLbs(true);
        setLbsState(true);
      }
      if ((await AsyncStorage.getItem(PIP_KEY)) === '0') setPipState(false);
      if (storedPrimary) {
        setPrimaryState(storedPrimary);
      }
      if (storedSecondary) {
        setSecondaryState(storedSecondary);
      }
    } catch (error) {
      console.error('Errore nel caricamento del tema personalizzato:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Carica i colori memorizzati all'avvio
  useEffect(() => {
    loadThemeColors();
  }, []);

  const setPrimaryColor = async (color: string) => {
    try {
      setPrimaryState(color);
      await AsyncStorage.setItem(PRIMARY_KEY, color);
    } catch (error) {
      console.error('Errore nel salvataggio del colore primario:', error);
    }
  };

  const setSecondaryColor = async (color: string) => {
    try {
      setSecondaryState(color);
      await AsyncStorage.setItem(SECONDARY_KEY, color);
    } catch (error) {
      console.error('Errore nel salvataggio del colore secondario:', error);
    }
  };

  /** Switches palette and applies the theme's accents (still editable afterwards in Colori). */
  const setTheme = async (t: ThemeId) => {
    setPalette(t);
    setThemeState(t);
    setPrimaryState(THEMES[t].primary);
    setSecondaryState(THEMES[t].secondary);
    try {
      await AsyncStorage.multiSet([[THEME_KEY, t], [PRIMARY_KEY, THEMES[t].primary], [SECONDARY_KEY, THEMES[t].secondary]]);
    } catch (error) {
      console.error('Errore nel salvataggio del tema:', error);
    }
  };

  const setLbs = async (on: boolean) => {
    setStatsLbs(on); // before the state change, like setPalette: app/_layout remounts the screens on it
    setLbsState(on);
    try {
      await AsyncStorage.setItem(LBS_KEY, on ? '1' : '0');
    } catch (error) {
      console.error("Errore nel salvataggio dell'unità di peso:", error);
    }
  };

  const setPip = async (on: boolean) => {
    setPipState(on);
    try {
      await AsyncStorage.setItem(PIP_KEY, on ? '1' : '0');
    } catch (error) {
      console.error('Errore nel salvataggio del player:', error);
    }
  };

  return (
    <CustomThemeContext.Provider
      value={{
        primaryColor,
        secondaryColor,
        setPrimaryColor,
        setSecondaryColor,
        theme,
        setTheme,
        darkMode: THEMES[theme].dark,
        lbs,
        setLbs,
        pip,
        setPip,
        isLoading,
      }}
    >
      {children}
    </CustomThemeContext.Provider>
  );
}

export function useCustomTheme() {
  const context = useContext(CustomThemeContext);
  if (!context) {
    throw new Error('useCustomTheme deve essere utilizzato all\'interno di un CustomThemeProvider');
  }
  return context;
}
