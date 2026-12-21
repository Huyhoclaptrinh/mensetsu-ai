import { useState } from 'react';
import {
  Briefcase,
  Code2,
  Coffee,
  Globe,
  Link2,
  Loader2,
  MessageSquare,
  Play,
  AlertCircle,
  CheckCircle2,
  Sliders,
} from 'lucide-react';
import type { ApiSettings, InterviewConfig, InterviewType } from '../types';
import { SAMPLE_JDS, type TranslationStrings } from '../i18n/translations';
import { fetchJobDescription } from '../lib/jina';

interface SetupScreenProps {
  config: InterviewConfig;
  onChangeConfig: (next: InterviewConfig) => void;
  settings: ApiSettings;
  onOpenSettings: () => void;
  onStart: () => void;
  t: TranslationStrings;
  errorMsg?: string | null;
}

export function SetupScreen({
  config,
  onChangeConfig,
  settings,
  onOpenSettings,
  onStart,
  t,
  errorMsg,
}: SetupScreenProps) {
  const [fetchingJd, setFetchingJd] = useState(false);
  const [jdStatus, setJdStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const interviewTypes: {
    id: InterviewType;
    title: string;
    desc: string;
    icon: typeof Coffee;
  }[] = [
    { id: 'baito', title: t.typeBaito, desc: t.typeBaitoDesc, icon: Coffee },
    { id: 'shukatsu', title: t.typeShukatsu, desc: t.typeShukatsuDesc, icon: Briefcase },
    { id: 'tech', title: t.typeTech, desc: t.typeTechDesc, icon: Code2 },
    { id: 'free', title: t.typeFree, desc: t.typeFreeDesc, icon: MessageSquare },
  ];

  const handleFetchJd = async () => {
    if (!config.jdUrl.trim()) return;
    setFetchingJd(true);
    setJdStatus(null);
    try {
      const extracted = await fetchJobDescription(config.jdUrl, settings.backendUrl);
      onChangeConfig({ ...config, jdText: extracted });
      setJdStatus({ type: 'success', msg: t.jdFetchedSuccess });
    } catch {
      setJdStatus({ type: 'error', msg: t.jdFetchFallbackError });
    } finally {
      setFetchingJd(false);
    }
  };

  const hasKey = Boolean(settings.geminiApiKey.trim());

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header text */}
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">{t.setupTitle}</h2>
        <p className="text-sm text-slate-600">{t.setupSubtitle}</p>
      </div>

      {/* Missing API Key Banner */}
      {!hasKey && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-sm text-amber-900">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
            <span>{t.missingApiKeyBanner}</span>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
          >
            {t.openSettings}
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 1. Interview Type */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h3 className="mb-4 text-sm font-semibold text-slate-900">{t.interviewTypeLabel}</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {interviewTypes.map((item) => {
            const Icon = item.icon;
            const active = config.interviewType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeConfig({ ...config, interviewType: item.id })}
                className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-600/15'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">{item.title}</div>
                  <div className="mt-0.5 text-xs text-slate-500">{item.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Job Description (Jina Reader + Manual Fallback) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Link2 className="h-4 w-4 text-indigo-600" />
            {t.jdSectionTitle}
          </h3>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">{t.loadSampleJd}</span>
            <button
              type="button"
              onClick={() =>
                onChangeConfig({
                  ...config,
                  interviewType: 'baito',
                  jdText: SAMPLE_JDS.baito,
                })
              }
              className="rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
            >
              {t.sampleBaito}
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeConfig({
                  ...config,
                  interviewType: 'tech',
                  jdText: SAMPLE_JDS.tech,
                })
              }
              className="rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
            >
              {t.sampleTech}
            </button>
          </div>
        </div>

        <div className="flex gap-2">
          <input
            type="url"
            value={config.jdUrl}
            onChange={(e) => onChangeConfig({ ...config, jdUrl: e.target.value })}
            placeholder={t.jdUrlPlaceholder}
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <button
            type="button"
            onClick={handleFetchJd}
            disabled={fetchingJd || !config.jdUrl.trim()}
            className="flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {fetchingJd ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {t.fetchingJd}
              </>
            ) : (
              t.fetchJd
            )}
          </button>
        </div>

        {jdStatus && (
          <div
            className={`mt-2.5 flex items-center gap-1.5 text-xs ${
              jdStatus.type === 'success' ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {jdStatus.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{jdStatus.msg}</span>
          </div>
        )}

        <textarea
          rows={5}
          value={config.jdText}
          onChange={(e) => onChangeConfig({ ...config, jdText: e.target.value })}
          placeholder={t.jdTextPlaceholder}
          className="mt-3 w-full rounded-xl border border-slate-300 p-3.5 text-sm leading-relaxed focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </section>

      {/* 3. Interviewer Configuration */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Sliders className="h-4 w-4 text-indigo-600" />
          {t.interviewerConfigTitle}
        </h3>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* Interview Language */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <Globe className="h-3.5 w-3.5" />
              {t.interviewLangLabel}
            </label>
            <select
              value={config.interviewLang}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  interviewLang: e.target.value as InterviewConfig['interviewLang'],
                })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="ja-JP">{t.langJa}</option>
              <option value="en-US">{t.langEn}</option>
            </select>
          </div>

          {/* Language Level */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              {t.levelLabel}
            </label>
            <select
              value={config.level}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  level: e.target.value as InterviewConfig['level'],
                })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="N5">N5 (Beginner — Very simple & slow)</option>
              <option value="N4-N3">{t.levelN4N3}</option>
              <option value="N2-N1">{t.levelN2N1}</option>
              <option value="keigo">{t.levelKeigo}</option>
            </select>
          </div>

          {/* Persona */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              {t.personaLabel}
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'friendly', label: t.personaFriendly },
                  { id: 'strict', label: t.personaStrict },
                  { id: 'probing', label: t.personaProbing },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onChangeConfig({ ...config, persona: p.id })}
                  className={`rounded-xl border px-2 py-2 text-xs font-medium transition-colors ${
                    config.persona === p.id
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Voice Gender & Speed */}
          <div className="space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                {t.voiceLabel}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeConfig({ ...config, voiceGender: 'female' })}
                  className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                    config.voiceGender === 'female'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {t.voiceFemale}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeConfig({ ...config, voiceGender: 'male' })}
                  className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                    config.voiceGender === 'male'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {t.voiceMale}
                </button>
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600">
                <span>{t.speedLabel}</span>
                <span className="font-semibold text-indigo-600">
                  {config.speechRate.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min="0.85"
                max="1.15"
                step="0.05"
                value={config.speechRate}
                onChange={(e) =>
                  onChangeConfig({ ...config, speechRate: parseFloat(e.target.value) })
                }
                className="w-full accent-indigo-600"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Start Button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={hasKey ? onStart : onOpenSettings}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-8 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition-all hover:bg-indigo-700 active:scale-[0.99] sm:w-auto"
        >
          <Play className="h-4 w-4 fill-current" />
          {t.startInterview}
        </button>
      </div>
    </div>
  );
}
