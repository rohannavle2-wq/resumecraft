import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from './api';
import type { TemplateDef } from '@shared/types';

export interface AppConfig {
  appName: string;
  env: string;
  integrations: {
    google: { configured: boolean; hint: string };
    ai: { configured: boolean; provider: 'openai' | 'gemini' | null; hint: string };
    stripe: { configured: boolean; hint: string };
    smtp: { configured: boolean; hint: string };
  };
  social: { x: string; linkedin: string; instagram: string; github: string };
  templates: TemplateDef[];
}

const ConfigContext = createContext<{ config: AppConfig | null; loading: boolean }>({
  config: null,
  loading: true,
});

export function ConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api<AppConfig>('/api/public/config')
      .then((c) => {
        if (!cancelled) setConfig(c);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return <ConfigContext.Provider value={{ config, loading }}>{children}</ConfigContext.Provider>;
}

export function useConfig() {
  return useContext(ConfigContext);
}
