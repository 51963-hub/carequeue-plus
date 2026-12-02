import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AI_STATUS, loadAiConfig, saveAiConfig, testConnection } from '../services/localAiConnector';
import LocalAiSettingsModal from '../components/LocalAiSettingsModal';

const AiContext = createContext(null);

export function AiProvider({ children }) {
  const [config, setConfig] = useState(loadAiConfig);
  const [status, setStatus] = useState(() => (config.mode === 'demo' ? config.demoStatus : AI_STATUS.LOADING));
  const [models, setModels] = useState([]);
  const [open, setOpen] = useState(false);
  const checked = useRef(false);

  const refresh = useCallback(async (cfg) => {
    if (cfg.mode === 'demo') {
      setStatus(cfg.demoStatus);
      return;
    }
    setStatus(AI_STATUS.LOADING);
    const res = await testConnection(cfg);
    setStatus(res.status);
    setModels(res.models);
  }, []);

  // On load, verify a saved real connection once so the navbar badge is truthful.
  useEffect(() => {
    if (checked.current) return;
    checked.current = true;
    if (config.mode !== 'demo') refresh(config);
  }, [config, refresh]);

  const saveConfig = useCallback(
    (next, knownStatus) => {
      saveAiConfig(next);
      const { apiKey, ...rest } = next;
      setConfig({ ...rest, apiKey });
      if (knownStatus) setStatus(knownStatus);
      else refresh(next);
    },
    [refresh],
  );

  const value = useMemo(
    () => ({
      config,
      status,
      models,
      isRealOnline: status === AI_STATUS.ONLINE && config.mode !== 'demo',
      openSettings: () => setOpen(true),
      closeSettings: () => setOpen(false),
      saveConfig,
      refresh: () => refresh(config),
    }),
    [config, status, models, saveConfig, refresh],
  );

  return (
    <AiContext.Provider value={value}>
      {children}
      <LocalAiSettingsModal open={open} onClose={() => setOpen(false)} />
    </AiContext.Provider>
  );
}

export const useAi = () => useContext(AiContext);
