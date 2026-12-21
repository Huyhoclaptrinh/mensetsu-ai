import type { ApiSettings, AppLang } from '../types';

const SETTINGS_KEY = 'mensetsu_ai_settings_v1';
const APP_LANG_KEY = 'mensetsu_ai_app_lang_v1';

export const DEFAULT_SETTINGS: ApiSettings = {
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  groqApiKey: '',
  backendUrl: '',
  ttsEngine: 'web-speech',
  sttEngine: 'web-speech',
};

export function loadSettings(): ApiSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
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
