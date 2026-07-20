import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const SettingsContext = createContext(null);

const SETTINGS_KEY = "sh_settings";

const defaultSettings = {
  theme: "daylight",
  defaultInterviewMode: "chat",
  personalApiKey: "",
};

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(defaultSettings);

  useEffect(() => {
    const storedSettings = localStorage.getItem(SETTINGS_KEY);

    if (!storedSettings) {
      return;
    }

    try {
      setSettings({
        ...defaultSettings,
        ...JSON.parse(storedSettings),
      });
    } catch (_error) {
      setSettings(defaultSettings);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    document.documentElement.dataset.theme = settings.theme;
  }, [settings]);

  const updateSettings = useCallback((updates) => {
    setSettings((previous) => ({
      ...previous,
      ...updates,
    }));
  }, []);

  const value = useMemo(
    () => ({
      settings,
      updateSettings,
    }),
    [settings, updateSettings],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const context = useContext(SettingsContext);

  if (!context) {
    throw new Error("useSettings must be used within SettingsProvider.");
  }

  return context;
}
