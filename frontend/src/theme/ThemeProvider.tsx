import React, { createContext, useContext, useMemo } from 'react';

// Типы для темы
export type Theme = {
  fontSize: string; // например, '16px' или '1rem'
  textColor: string; // например, '#222222'
  fontFamily?: string;
};

const defaultTheme: Theme = {
  fontSize: '18px',
  textColor: '#222222',
  fontFamily: 'Inter, Arial, sans-serif',
};

const ThemeContext = createContext<Theme>(defaultTheme);

export const ThemeProvider = ({ children, value }: { children: React.ReactNode; value?: Partial<Theme> }) => {
  const theme = useMemo(() => ({ ...defaultTheme, ...value }), [value]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);
