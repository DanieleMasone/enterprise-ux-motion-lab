import { useEffect, useState } from "react";
import { getStoredTheme, persistTheme, type ThemeMode } from "./app-state";

export const themeOptions: { label: string; value: ThemeMode }[] = [
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" }
];

export function useThemePreference() {
  const [theme, setTheme] = useState(getStoredTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    persistTheme(theme);
  }, [theme]);

  return [theme, setTheme] as const;
}
