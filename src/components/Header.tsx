import { Settings, Sparkles } from 'lucide-react';
import type { AppLang } from '../types';
import type { TranslationStrings } from '../i18n/translations';

interface HeaderProps {
  appLang: AppLang;
  onChangeAppLang: (lang: AppLang) => void;
  hasApiKey: boolean;
  onOpenSettings: () => void;
  t: TranslationStrings;
  onGoHome?: () => void;
}

const LANG_OPTIONS: { code: AppLang; label: string }[] = [
  { code: 'vi', label: 'VI' },
  { code: 'en', label: 'EN' },
  { code: 'ja', label: '日本語' },
];

export function Header({
  appLang,
  onChangeAppLang,
  hasApiKey,
  onOpenSettings,
  t,
  onGoHome,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-80"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900">{t.appName}</h1>
            <p className="hidden text-xs text-slate-500 sm:block">{t.appSubtitle}</p>
          </div>
        </button>

        <div className="flex items-center gap-2.5">
          {/* Lightweight instant i18n switcher */}
          <div className="flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5">
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onChangeAppLang(opt.code)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                  appLang === opt.code
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="relative flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
          >
            <Settings className="h-4 w-4 text-slate-500" />
            <span className="hidden sm:inline">{t.settings}</span>
            <span
              className={`h-2 w-2 rounded-full ${hasApiKey ? 'bg-emerald-500' : 'bg-amber-500'}`}
              title={hasApiKey ? 'API Key configured' : 'API Key missing'}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
