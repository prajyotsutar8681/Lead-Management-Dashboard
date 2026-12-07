import { createContext, useCallback, useContext, useState } from 'react';
import { COLOR_TEMPLATES, DEFAULT_THEME_ID } from '../constants/themes';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [themeId, setThemeId] = useState(DEFAULT_THEME_ID);

  const setTheme = useCallback(() => {
    setThemeId(DEFAULT_THEME_ID);
  }, []);

  const theme = COLOR_TEMPLATES[DEFAULT_THEME_ID];

  return (
    <ThemeContext.Provider value={{ theme, themeId, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
