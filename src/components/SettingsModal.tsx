import { useState } from 'react';
import { X, Key, Server, Volume2, Mic } from 'lucide-react';
import type { ApiSettings } from '../types';
import type { TranslationStrings } from '../i18n/translations';

interface SettingsModalProps {
  settings: ApiSettings;
  onSave: (next: ApiSettings) => void;
  onClose: () => void;
  t: TranslationStrings;
}

const PRESET_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
];

export function SettingsModal({ settings, onSave, onClose, t }: SettingsModalProps) {
  const [draft, setDraft] = useState<ApiSettings>({ ...settings });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">{t.settingsTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[75vh] space-y-5 overflow-y-auto px-6 py-5">
          {/* Gemini API Key */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
              <Key className="h-4 w-4 text-indigo-600" />
              {t.geminiKeyLabel}
            </label>
            <input
              type="password"
              value={draft.geminiApiKey}
              onChange={(e) => setDraft({ ...draft, geminiApiKey: e.target.value })}
              placeholder="AIzaSy..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <p className="mt-1 text-xs text-slate-500">{t.geminiKeyHint}</p>
          </div>

          {/* Gemini Model */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              {t.geminiModelLabel}
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {PRESET_MODELS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDraft({ ...draft, geminiModel: m })}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    draft.geminiModel === m
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={draft.geminiModel}
              onChange={(e) => setDraft({ ...draft, geminiModel: e.target.value })}
              placeholder="gemini-3.5-flash-lite"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <hr className="border-slate-100" />

          {/* TTS & STT Engine Selection */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                <Volume2 className="h-4 w-4 text-indigo-600" />
                {t.ttsEngineLabel}
              </label>
              <select
                value={draft.ttsEngine}
                onChange={(e) =>
                  setDraft({ ...draft, ttsEngine: e.target.value as ApiSettings['ttsEngine'] })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="web-speech">Web Speech API (0đ, Browser)</option>
                <option value="edge-tts">Edge TTS (Neural, Backend)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                <Mic className="h-4 w-4 text-indigo-600" />
                {t.sttEngineLabel}
              </label>
              <select
                value={draft.sttEngine}
                onChange={(e) =>
                  setDraft({ ...draft, sttEngine: e.target.value as ApiSettings['sttEngine'] })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="web-speech">Web Speech API (Realtime)</option>
                <option value="gemini-audio">Gemini Audio (Chống nhảy tiếng Việt)</option>
                <option value="groq-whisper">Groq Whisper (whisper-large-v3)</option>
              </select>
            </div>
          </div>

          {/* Phase 2 Optional Backend URL */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
              <Server className="h-4 w-4 text-slate-500" />
              {t.backendUrlLabel}
            </label>
            <input
              type="url"
              value={draft.backendUrl}
              onChange={(e) => setDraft({ ...draft, backendUrl: e.target.value })}
              placeholder="http://localhost:8000"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <p className="mt-1 text-xs text-slate-500">{t.backendUrlHint}</p>
          </div>

          {/* Optional Groq API Key */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              {t.groqKeyLabel}
            </label>
            <input
              type="password"
              value={draft.groqApiKey}
              onChange={(e) => setDraft({ ...draft, groqApiKey: e.target.value })}
              placeholder="gsk_..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <p className="mt-1 text-xs text-slate-500">{t.groqKeyHint}</p>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              {t.close}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              {t.saveSettings}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
