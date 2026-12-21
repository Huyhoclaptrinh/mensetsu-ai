import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Download,
  Lightbulb,
  Loader2,
  MessageSquareQuote,
  Pencil,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Square,
  TrendingUp,
  Volume2,
  X,
} from 'lucide-react';
import type {
  ApiSettings,
  CandidateLevel,
  InterviewConfig,
  InterviewPlan,
  InterviewReport,
  LanguageCorrection,
  ReportPreferences,
} from '../types';
import type { TranslationStrings } from '../i18n/translations';
import { speakText, stopSpeaking } from '../lib/speech';

interface ReportScreenProps {
  report: InterviewReport;
  plan: InterviewPlan;
  config: InterviewConfig;
  settings: ApiSettings;
  reportPrefs: ReportPreferences;
  isRegenerating: boolean;
  onRegenerateReport: (nextPrefs: ReportPreferences) => void;
  onReevaluateCorrection: (
    index: number,
    original: LanguageCorrection,
    clarification: string
  ) => Promise<void>;
  onNewInterview: () => void;
  t: TranslationStrings;
}

const LEVELS: CandidateLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'];
const PLAYBACK_SPEEDS = [0.75, 0.9, 1.0];

export function ReportScreen({
  report,
  plan,
  config,
  settings,
  reportPrefs,
  isRegenerating,
  onRegenerateReport,
  onReevaluateCorrection,
  onNewInterview,
  t,
}: ReportScreenProps) {
  const [draftLevel, setDraftLevel] = useState<CandidateLevel>(reportPrefs.candidateLevel);
  const [draftGoal, setDraftGoal] = useState(reportPrefs.customGoal);

  // Per-row inline correction state
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [clarificationText, setClarificationText] = useState('');
  const [recheckingIdx, setRecheckingIdx] = useState<number | null>(null);

  // Audio playback state
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState<number>(0.9);
  const [selectedText, setSelectedText] = useState('');

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  // Track highlighted text anywhere in the report so users can speak any partial phrase
  useEffect(() => {
    const handleSelection = () => {
      const sel = window.getSelection()?.toString().trim() || '';
      if (sel.length > 0 && sel.length <= 300) {
        setSelectedText(sel);
      } else {
        setSelectedText('');
      }
    };

    document.addEventListener('mouseup', handleSelection);
    document.addEventListener('keyup', handleSelection);
    return () => {
      document.removeEventListener('mouseup', handleSelection);
      document.removeEventListener('keyup', handleSelection);
    };
  }, []);

  const handleToggleSpeak = useCallback(
    (key: string, text: string) => {
      if (playingKey === key) {
        stopSpeaking();
        setPlayingKey(null);
        return;
      }
      setPlayingKey(key);
      void speakText({
        text,
        lang: config.interviewLang,
        gender: config.voiceGender,
        rate: playbackRate,
        settings,
        onStart: () => setPlayingKey(key),
        onEnd: () => setPlayingKey((curr) => (curr === key ? null : curr)),
      });
    },
    [config.interviewLang, config.voiceGender, playbackRate, playingKey, settings]
  );

  const handleStartEditRow = (idx: number, current: LanguageCorrection) => {
    setEditingIdx(idx);
    setClarificationText(current.user_said);
  };

  const handleSubmitReevaluate = async (idx: number, original: LanguageCorrection) => {
    const cleaned = clarificationText.trim();
    if (!cleaned) return;
    setRecheckingIdx(idx);
    try {
      await onReevaluateCorrection(idx, original, cleaned);
      setEditingIdx(null);
      setClarificationText('');
    } finally {
      setRecheckingIdx(null);
    }
  };

  const scoreColor =
    report.overall_score >= 80
      ? 'text-emerald-600 border-emerald-200 bg-emerald-50'
      : report.overall_score >= 60
        ? 'text-amber-600 border-amber-200 bg-amber-50'
        : 'text-rose-600 border-rose-200 bg-rose-50';

  const handleExportMarkdown = () => {
    const lines = [
      `# ${t.reportTitle} — ${plan.role_summary}`,
      '',
      `- **${t.overallScore}:** ${report.overall_score}/100`,
      `- **${t.passProbability}:** ${report.pass_probability}`,
      '',
      `## ${t.executiveSummary}`,
      report.summary,
      '',
      `## ${t.strengthsTitle}`,
      ...report.strengths.map((s) => `- ${s}`),
      '',
      `## ${t.improvementsTitle}`,
      ...report.improvements.map((s) => `- ${s}`),
      '',
      `## ${t.correctionsTitle}`,
      ...report.corrections.map(
        (c) =>
          `- **${t.colUserSaid}:** ${c.user_said}${c.user_said_reading ? ` (${c.user_said_reading})` : ''}\n  - **${t.colBetterVersion}:** ${c.better_version}${c.better_version_reading ? ` (${c.better_version_reading})` : ''}\n  - **${t.colExplanation}:** ${c.explanation}`
      ),
      '',
      `## ${t.culturalTipsTitle}`,
      ...report.cultural_tips.map((tip) => `- ${tip}`),
      '',
      `## ${t.sampleAnswersTitle}`,
      ...report.sample_answers.map(
        (sa) =>
          `### ${sa.question}${sa.question_reading ? `\n*${sa.question_reading}*` : ''}\n> ${sa.model_answer}${sa.model_answer_reading ? `\n> *${sa.model_answer_reading}*` : ''}\n\n${sa.why_it_works}\n`
      ),
      '',
      `## Interview-Ready Phrases (JLPT ${reportPrefs.candidateLevel})`,
      ...(report.recommended_phrases || []).map(
        (p) =>
          `- **${p.situation}:** ${p.phrase}\n  - Reading: ${p.reading}\n  - Tip: ${p.usage_tip}`
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mensetsu-report-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const SpeakButton = ({ id, text, label }: { id: string; text: string; label?: string }) => {
    const active = playingKey === id;
    return (
      <button
        type="button"
        onClick={() => handleToggleSpeak(id, text)}
        title={active ? 'Stop audio' : 'Listen pronunciation'}
        className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
          active
            ? 'border-rose-300 bg-rose-50 text-rose-700'
            : 'border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100'
        }`}
      >
        {active ? <Square className="h-3 w-3 fill-current" /> : <Volume2 className="h-3.5 w-3.5" />}
        {label && <span>{active ? 'Stop' : label}</span>}
      </button>
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 pb-20 sm:px-6">
      {/* Header & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">{t.reportTitle}</h2>
          <p className="text-sm text-slate-500">{plan.role_summary}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Audio Speed Selector for practice */}
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1 text-xs">
            <Volume2 className="h-3.5 w-3.5 text-indigo-600" />
            {PLAYBACK_SPEEDS.map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setPlaybackRate(spd)}
                className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                  playbackRate === spd
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportMarkdown}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            {t.exportMarkdown}
          </button>
          <button
            type="button"
            onClick={onNewInterview}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <RotateCcw className="h-4 w-4" />
            {t.newInterview}
          </button>
        </div>
      </div>

      {/* Customize & Regenerate Report Panel */}
      <section className="rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-indigo-950">
            <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
            <span>Customize Feedback for Your Level (e.g. N5 Beginner)</span>
          </div>
          <span className="text-[11px] text-indigo-700/80">
            Tip: Highlight any Japanese word/phrase below to hear it spoken out loud!
          </span>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex shrink-0 items-center gap-1 rounded-xl border border-indigo-200 bg-white p-1">
            {LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDraftLevel(lvl)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  draftLevel === lvl
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={draftGoal}
            onChange={(e) => setDraftGoal(e.target.value)}
            placeholder="e.g. My level is only N5, show simple sentences & furigana for this baito interview..."
            className="flex-1 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />

          <button
            type="button"
            disabled={isRegenerating}
            onClick={() =>
              onRegenerateReport({
                candidateLevel: draftLevel,
                customGoal: draftGoal,
              })
            }
            className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
          >
            {isRegenerating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            <span>{isRegenerating ? 'Updating...' : 'Update Report'}</span>
          </button>
        </div>
      </section>

      {/* 1. Overall Score & Summary */}
      <section className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:grid-cols-3">
        <div className="flex flex-col items-center justify-center rounded-2xl border p-5 text-center sm:col-span-1">
          <div
            className={`flex h-24 w-24 items-center justify-center rounded-full border-4 text-3xl font-bold ${scoreColor}`}
          >
            {report.overall_score}
          </div>
          <div className="mt-3 text-xs font-medium uppercase tracking-wider text-slate-400">
            {t.overallScore}
          </div>
          <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Award className="h-3.5 w-3.5" />
            {report.pass_probability}
          </div>
        </div>

        <div className="flex flex-col justify-center space-y-3 sm:col-span-2">
          <h3 className="text-sm font-semibold text-slate-900">{t.executiveSummary}</h3>
          <p className="text-sm leading-relaxed text-slate-700">{report.summary}</p>

          <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
            <div className="rounded-xl bg-emerald-50/70 p-3.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                {t.strengthsTitle}
              </div>
              <ul className="space-y-1 text-xs text-emerald-900">
                {report.strengths.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-amber-50/70 p-3.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                <TrendingUp className="h-4 w-4" />
                {t.improvementsTitle}
              </div>
              <ul className="space-y-1 text-xs text-amber-900">
                {report.improvements.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Language & Keigo Corrections Table (with inline misheard fix + readings + audio) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Sparkles className="h-5 w-5 text-indigo-600" />
            {t.correctionsTitle}
          </h3>
          <span className="text-xs text-slate-400">
            Misheard by mic? Click Edit on any row to re-check just that line.
          </span>
        </div>

        {report.corrections.length === 0 ? (
          <p className="text-sm text-slate-500">{t.noCorrections}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <th className="py-2.5 pr-4">{t.colUserSaid}</th>
                  <th className="py-2.5 pr-4">{t.colBetterVersion}</th>
                  <th className="py-2.5">{t.colExplanation}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.corrections.map((c, idx) => {
                  const isEditing = editingIdx === idx;
                  const isRechecking = recheckingIdx === idx;
                  return (
                    <tr key={idx} className="align-top">
                      <td className="py-3.5 pr-4">
                        <div className="text-rose-700 line-through decoration-rose-300">
                          {c.user_said}
                        </div>
                        {c.user_said_reading && (
                          <div className="mt-1 text-[11px] text-slate-500">
                            {c.user_said_reading}
                          </div>
                        )}

                        {!isEditing ? (
                          <button
                            type="button"
                            onClick={() => handleStartEditRow(idx, c)}
                            className="mt-2 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Fix misheard</span>
                          </button>
                        ) : (
                          <div className="mt-2 space-y-1.5 rounded-xl border border-indigo-200 bg-indigo-50/50 p-2.5">
                            <textarea
                              rows={2}
                              value={clarificationText}
                              onChange={(e) => setClarificationText(e.target.value)}
                              placeholder="What you actually said/meant (e.g. chuurinjo = bicycle parking lot)..."
                              className="w-full rounded-lg border border-indigo-200 bg-white p-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                            />
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isRechecking || !clarificationText.trim()}
                                onClick={() => void handleSubmitReevaluate(idx, c)}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                              >
                                {isRechecking ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Check className="h-3 w-3" />
                                )}
                                <span>{isRechecking ? 'Checking...' : 'Re-check'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={isRechecking}
                                onClick={() => setEditingIdx(null)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-50"
                              >
                                <X className="h-3 w-3" />
                                <span>Cancel</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 pr-4">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-medium text-emerald-700">{c.better_version}</span>
                          <SpeakButton id={`corr-${idx}`} text={c.better_version} />
                        </div>
                        {c.better_version_reading && (
                          <div className="mt-1 text-[11px] text-slate-500">
                            {c.better_version_reading}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 text-slate-600">{c.explanation}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 3. Japanese Cultural & Etiquette Tips */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
          <Lightbulb className="h-5 w-5 text-amber-500" />
          {t.culturalTipsTitle}
        </h3>
        <ul className="space-y-2.5 text-sm text-slate-700">
          {report.cultural_tips.map((tip, i) => (
            <li key={i} className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                {i + 1}
              </span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 4. Model Sample Answers (with readings + audio) */}
      {report.sample_answers.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
            <MessageSquareQuote className="h-5 w-5 text-indigo-600" />
            {t.sampleAnswersTitle}
          </h3>
          <div className="space-y-4">
            {report.sample_answers.map((sa, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-700">
                      Q{idx + 1}: {sa.question}
                    </div>
                    {sa.question_reading && (
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {sa.question_reading}
                      </div>
                    )}
                  </div>
                  <SpeakButton id={`sa-q-${idx}`} text={sa.question} />
                </div>

                <blockquote className="mt-2.5 border-l-4 border-indigo-500 bg-indigo-50/50 py-2.5 pl-3.5 pr-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900">{sa.model_answer}</span>
                    <SpeakButton id={`sa-a-${idx}`} text={sa.model_answer} label="Listen" />
                  </div>
                  {sa.model_answer_reading && (
                    <div className="mt-1.5 text-xs text-slate-500">
                      {sa.model_answer_reading}
                    </div>
                  )}
                </blockquote>
                <p className="mt-2 text-xs text-slate-600">{sa.why_it_works}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. Recommended Level-Appropriate Phrases (Cheat Sheet with audio + readings) */}
      {report.recommended_phrases && report.recommended_phrases.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <BookOpen className="h-5 w-5 text-emerald-600" />
              Interview-Ready Phrases (JLPT {reportPrefs.candidateLevel})
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {report.recommended_phrases.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600">
                    {item.situation}
                  </span>
                  <SpeakButton id={`phrase-${idx}`} text={item.phrase} label="Listen" />
                </div>
                <div className="mt-1.5 text-sm font-semibold text-slate-900">
                  {item.phrase}
                </div>
                {item.reading && (
                  <div className="mt-1 text-xs text-slate-500">{item.reading}</div>
                )}
                <p className="mt-2 border-t border-slate-200/70 pt-2 text-xs text-slate-600">
                  {item.usage_tip}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Floating Speak-Selected-Text Pill */}
      {selectedText && (
        <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-2xl border border-indigo-200 bg-white px-3.5 py-2.5 shadow-lg">
          <span className="max-w-[200px] truncate text-xs font-medium text-slate-700">
            “{selectedText}”
          </span>
          <SpeakButton id="selection-speak" text={selectedText} label="Speak part" />
          <button
            type="button"
            onClick={() => {
              setSelectedText('');
              window.getSelection()?.removeAllRanges();
            }}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
