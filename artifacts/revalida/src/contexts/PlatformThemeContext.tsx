import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  applyConfigToRoot,
  fetchPlatformConfig,
  PlatformConfig,
  PLATFORM_CONFIG_DEFAULTS,
} from "@/lib/platformConfigService";

type PlatformThemeState = {
  config: PlatformConfig;
  isLoaded: boolean;
  setConfig: (cfg: PlatformConfig) => void;
  refresh: () => Promise<void>;
};

const PlatformThemeContext = createContext<PlatformThemeState>({
  config: PLATFORM_CONFIG_DEFAULTS,
  isLoaded: false,
  setConfig: () => {},
  refresh: async () => {},
});

export function PlatformThemeProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfigState] = useState<PlatformConfig>(PLATFORM_CONFIG_DEFAULTS);
  const [isLoaded, setIsLoaded] = useState(false);

  const load = useCallback(async () => {
    const cfg = await fetchPlatformConfig();
    setConfigState(cfg);
    applyConfigToRoot(cfg);
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const setConfig = useCallback((cfg: PlatformConfig) => {
    setConfigState(cfg);
    applyConfigToRoot(cfg);
  }, []);

  return (
    <PlatformThemeContext.Provider value={{ config, isLoaded, setConfig, refresh: load }}>
      {children}
    </PlatformThemeContext.Provider>
  );
}

export function usePlatformTheme() {
  return useContext(PlatformThemeContext);
}
