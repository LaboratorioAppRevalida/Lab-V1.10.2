import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  applyConfigToRoot,
  fetchPlatformConfig,
  PlatformConfig,
  PLATFORM_CONFIG_DEFAULTS,
} from "@/lib/platformConfigService";
import { supabase } from "@/lib/supabase";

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

  // Initial fetch on mount
  useEffect(() => {
    void load();
  }, [load]);

  // Re-fetch whenever auth state changes so Login ↔ App transitions always
  // show the correct config without requiring a manual page reload.
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        void load();
      }
    });
    return () => subscription.unsubscribe();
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
