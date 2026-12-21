import type { ApiSettings, AppLang } from '../types';

const SETTINGS_KEY = 'mensetsu_ai_settings_v1';
const APP_LANG_KEY = 'mensetsu_ai_app_lang_v1';

export const DEFAULT_SETTINGS: ApiSettings = {
  geminiApiKey: '',
  geminiModel: 'gemini-3.5-flash-lite',
  groqApiKey: '',
  backendUrl: '',
  ttsEngine: 'web-speech',
  sttEngine: 'web-speech',
};

const DEPRECATED_MODELS = new Set([
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
]);

export function loadSettings(): ApiSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } as ApiSettings;
    if (DEPRECATED_MODELS.has(parsed.geminiModel)) {
      parsed.geminiModel = DEFAULT_SETTINGS.geminiModel;
    }
    return parsed;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: ApiSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadAppLang(): AppLang {
  const saved = localStorage.getItem(APP_LANG_KEY);
  if (saved === 'vi' || saved === 'en' || saved === 'ja') return saved;
  return 'vi';
}

export function saveAppLang(lang: AppLang): void {
  localStorage.setItem(APP_LANG_KEY, lang);
}
