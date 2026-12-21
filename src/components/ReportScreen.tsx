import { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  Lightbulb,
  Loader2,
  MessageSquareQuote,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type {
  CandidateLevel,
  InterviewPlan,
  InterviewReport,
  ReportPreferences,
} from '../types';
import type { TranslationStrings } from '../i18n/translations';

interface ReportScreenProps {
  report: InterviewReport;
  plan: InterviewPlan;
  reportPrefs: ReportPreferences;
  isRegenerating: boolean;
  onRegenerateReport: (nextPrefs: ReportPreferences) => void;
  onNewInterview: () => void;
  t: TranslationStrings;
}

const LEVELS: CandidateLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'];

export function ReportScreen({
  report,
  plan,
  reportPrefs,
  isRegenerating,
  onRegenerateReport,
  onNewInterview,
  t,
}: ReportScreenProps) {
  const [draftLevel, setDraftLevel] = useState<CandidateLevel>(reportPrefs.candidateLevel);
  const [draftGoal, setDraftGoal] = useState(reportPrefs.customGoal);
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
          `- **${t.colUserSaid}:** ${c.user_said}\n  - **${t.colBetterVersion}:** ${c.better_version}\n  - **${t.colExplanation}:** ${c.explanation}`
      ),
      '',
      `## ${t.culturalTipsTitle}`,
      ...report.cultural_tips.map((tip) => `- ${tip}`),
      '',
      `## ${t.sampleAnswersTitle}`,
      ...report.sample_answers.map(
        (sa) =>
          `### ${sa.question}\n> ${sa.model_answer}\n\n${sa.why_it_works}\n`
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

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">{t.reportTitle}</h2>
          <p className="text-sm text-slate-500">{plan.role_summary}</p>
        </div>
        <div className="flex gap-2">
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
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-indigo-950">
          <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
          <span>Customize Feedback for Your Level (e.g. N5 Beginner)</span>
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

      {/* 2. Language & Keigo Corrections Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
          <Sparkles className="h-5 w-5 text-indigo-600" />
          {t.correctionsTitle}
        </h3>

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
                {report.corrections.map((c, idx) => (
                  <tr key={idx} className="align-top">
                    <td className="py-3 pr-4 text-rose-700 line-through decoration-rose-300">
                      {c.user_said}
                    </td>
                    <td className="py-3 pr-4 font-medium text-emerald-700">
                      {c.better_version}
                    </td>
                    <td className="py-3 text-slate-600">{c.explanation}</td>
                  </tr>
                ))}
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

      {/* 4. Model Sample Answers */}
      {report.sample_answers.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
            <MessageSquareQuote className="h-5 w-5 text-indigo-600" />
            {t.sampleAnswersTitle}
          </h3>
          <div className="space-y-4">
            {report.sample_answers.map((sa, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 p-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Q{idx + 1}: {sa.question}
                </div>
                <blockquote className="mt-2 border-l-4 border-indigo-500 bg-indigo-50/50 py-2.5 pl-3.5 pr-3 text-sm font-medium text-slate-900">
                  {sa.model_answer}
                </blockquote>
                <p className="mt-2 text-xs text-slate-600">{sa.why_it_works}</p>
              </div>
            ))}
          </div>
        </section>
      )}
      {/* 5. Recommended Level-Appropriate Phrases (Cheat Sheet) */}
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
                <div className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600">
                  {item.situation}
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
    </div>
  );
}
