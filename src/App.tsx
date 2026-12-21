import { useCallback, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type {
  ApiSettings,
  AppLang,
  AppScreen,
  CandidateLevel,
  ChatMessage,
  InterviewConfig,
  InterviewPlan,
  InterviewReport,
  LanguageCorrection,
  ReportPreferences,
} from './types';
import { TRANSLATIONS } from './i18n/translations';
import { loadAppLang, loadSettings, saveAppLang, saveSettings } from './lib/storage';
import {
  generateInterviewPlan,
  generateInterviewReport,
  generateNextTurn,
  reevaluateSingleCorrection,
} from './lib/gemini';
import {
  applyStateMachineTransition,
  createInitialInterviewState,
  getTurnConstraints,
  MAX_INTERVIEW_TURNS,
  type InterviewState,
} from './lib/stateMachine';
import { speakText, stopSpeaking } from './lib/speech';
import { Header } from './components/Header';
import { SettingsModal } from './components/SettingsModal';
import { SetupScreen } from './components/SetupScreen';
import { InterviewScreen } from './components/InterviewScreen';
import { ReportScreen } from './components/ReportScreen';

const INITIAL_CONFIG: InterviewConfig = {
  interviewType: 'baito',
  interviewLang: 'ja-JP',
  jdUrl: '',
  jdText: '',
  level: 'N2-N1',
  persona: 'friendly',
  voiceGender: 'female',
  speechRate: 0.95,
};

export function App() {
  const [appLang, setAppLang] = useState<AppLang>(loadAppLang);
  const [settings, setSettings] = useState<ApiSettings>(loadSettings);
  const [showSettings, setShowSettings] = useState(false);

  const [screen, setScreen] = useState<AppScreen>('setup');
  const [config, setConfig] = useState<InterviewConfig>(INITIAL_CONFIG);

  const [plan, setPlan] = useState<InterviewPlan | null>(null);
  const [interviewState, setInterviewState] = useState<InterviewState>(
    createInitialInterviewState
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [report, setReport] = useState<InterviewReport | null>(null);
  const [reportPrefs, setReportPrefs] = useState<ReportPreferences>({
    candidateLevel: 'N3',
    customGoal: '',
  });
  const [isRegeneratingReport, setIsRegeneratingReport] = useState(false);

  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const t = TRANSLATIONS[appLang];

  const handleChangeAppLang = (lang: AppLang) => {
    setAppLang(lang);
    saveAppLang(lang);
  };

  const handleSaveSettings = (next: ApiSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const playInterviewerAudio = useCallback(
    (text: string) => {
      void speakText({
        text,
        lang: config.interviewLang,
        gender: config.voiceGender,
        rate: config.speechRate,
        settings,
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
    },
    [config.interviewLang, config.speechRate, config.voiceGender, settings]
  );

  // Step 2: Pre-Interview Planner -> Start Live Interview
  const handleStartInterview = async () => {
    setErrorMsg(null);
    setScreen('planning');
    stopSpeaking();

    try {
      const generatedPlan = await generateInterviewPlan(settings, config, appLang);
      const initialState = createInitialInterviewState();
      const firstStage = generatedPlan.stages[0];

      const openingMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'interviewer',
        text: generatedPlan.opening_line,
        stageIndex: 0,
        stageTitle: firstStage?.title,
        timestamp: Date.now(),
      };

      setPlan(generatedPlan);
      setInterviewState(initialState);
      setMessages([openingMessage]);
      setReport(null);
      setScreen('interview');
      playInterviewerAudio(generatedPlan.opening_line);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate interview plan');
      setScreen('setup');
    }
  };

  // Step 3: Turn-by-Turn Controller + Hard State Machine
  const handleSendAnswer = useCallback(
    async (candidateText: string) => {
      if (!plan || interviewState.isEnded || isThinking) return;
      setErrorMsg(null);
      stopSpeaking();

      const candidateMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'candidate',
        text: candidateText,
        stageIndex: interviewState.currentStageIndex,
        timestamp: Date.now(),
      };

      const nextHistory = [...messages, candidateMsg];
      setMessages(nextHistory);
      setIsThinking(true);

      try {
        const { nextTurnCount, forceNextStage, forceEnd, inReverseStage } = getTurnConstraints(
          interviewState,
          plan
        );

        const controllerResp = await generateNextTurn({
          settings,
          config,
          appLang,
          plan,
          history: nextHistory,
          currentStageIndex: interviewState.currentStageIndex,
          followUpCount: interviewState.followUpCount,
          turnCount: nextTurnCount,
          maxTurns: MAX_INTERVIEW_TURNS,
          forceNextStage,
          forceEnd,
          inReverseStage,
        });

        const { nextState, effectiveAction } = applyStateMachineTransition(
          interviewState,
          controllerResp,
          plan
        );

        const nextStageObj = plan.stages[nextState.currentStageIndex];

        const interviewerMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: 'interviewer',
          text: controllerResp.reaction_and_question,
          stageIndex: nextState.currentStageIndex,
          stageTitle: nextStageObj?.title,
          action: effectiveAction,
          turnNote: controllerResp.turn_note,
          timestamp: Date.now(),
        };

        setInterviewState(nextState);
        setMessages((prev) => [...prev, interviewerMsg]);
        playInterviewerAudio(controllerResp.reaction_and_question);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to get AI response');
      } finally {
        setIsThinking(false);
      }
    },
    [appLang, config, interviewState, isThinking, messages, plan, playInterviewerAudio, settings]
  );

  // Step 4: Post-Interview Report
  const handleViewReport = async () => {
    if (!plan) return;
    stopSpeaking();
    setErrorMsg(null);
    setScreen('evaluating');

    const defaultLevel: CandidateLevel =
      config.level === 'N5' ? 'N5' : config.level === 'N4-N3' ? 'N4' : 'N2';
    const initialPrefs: ReportPreferences = {
      candidateLevel: reportPrefs.customGoal ? reportPrefs.candidateLevel : defaultLevel,
      customGoal: reportPrefs.customGoal,
    };
    setReportPrefs(initialPrefs);

    try {
      const generatedReport = await generateInterviewReport({
        settings,
        config,
        appLang,
        plan,
        history: messages,
        reportPrefs: initialPrefs,
      });
      setReport(generatedReport);
      setScreen('report');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate evaluation report');
      setScreen('interview');
    }
  };

  const handleRegenerateReport = async (nextPrefs: ReportPreferences) => {
    if (!plan) return;
    setReportPrefs(nextPrefs);
    setIsRegeneratingReport(true);
    setErrorMsg(null);

    try {
      const generatedReport = await generateInterviewReport({
        settings,
        config,
        appLang,
        plan,
        history: messages,
        reportPrefs: nextPrefs,
      });
      setReport(generatedReport);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to regenerate evaluation report');
    } finally {
      setIsRegeneratingReport(false);
    }
  };

  const handleReevaluateCorrection = async (
    index: number,
    original: LanguageCorrection,
    clarification: string
  ) => {
    if (!plan || !report) return;
    setErrorMsg(null);
    try {
      const updated = await reevaluateSingleCorrection({
        settings,
        config,
        appLang,
        plan,
        reportPrefs,
        originalCorrection: original,
        userClarification: clarification,
      });
      setReport((prev) => {
        if (!prev) return prev;
        const nextCorrections = [...prev.corrections];
        nextCorrections[index] = updated;
        return { ...prev, corrections: nextCorrections };
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to re-check correction');
    }
  };

  const handleEndEarly = () => {
    stopSpeaking();
    setInterviewState((prev) => ({ ...prev, isEnded: true }));
  };

  const handleReset = () => {
    stopSpeaking();
    setScreen('setup');
    setErrorMsg(null);
  };

  const handleReplayLast = () => {
    const lastAi = [...messages].reverse().find((m) => m.role === 'interviewer');
    if (lastAi) {
      playInterviewerAudio(lastAi.text);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header
        appLang={appLang}
        onChangeAppLang={handleChangeAppLang}
        hasApiKey={Boolean(settings.geminiApiKey.trim())}
        onOpenSettings={() => setShowSettings(true)}
        t={t}
        onGoHome={handleReset}
      />

      {screen === 'setup' && (
        <SetupScreen
          config={config}
          onChangeConfig={setConfig}
          settings={settings}
          onOpenSettings={() => setShowSettings(true)}
          onStart={() => void handleStartInterview()}
          t={t}
          errorMsg={errorMsg}
        />
      )}

      {(screen === 'planning' || screen === 'evaluating') && (
        <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 shadow-xs">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-slate-900">
            {screen === 'planning' ? t.planningTitle : t.evaluatingTitle}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-500">
            {screen === 'planning' ? t.planningSubtitle : t.evaluatingSubtitle}
          </p>
        </div>
      )}

      {screen === 'interview' && plan && (
        <InterviewScreen
          plan={plan}
          config={config}
          settings={settings}
          state={interviewState}
          messages={messages}
          isThinking={isThinking}
          isSpeaking={isSpeaking}
          errorMsg={errorMsg}
          onReplayLast={handleReplayLast}
          onSendAnswer={(text) => void handleSendAnswer(text)}
          onEndEarly={handleEndEarly}
          onViewReport={() => void handleViewReport()}
          t={t}
        />
      )}

      {screen === 'report' && report && plan && (
        <ReportScreen
          report={report}
          plan={plan}
          config={config}
          settings={settings}
          reportPrefs={reportPrefs}
          isRegenerating={isRegeneratingReport}
          onRegenerateReport={(nextPrefs) => void handleRegenerateReport(nextPrefs)}
          onReevaluateCorrection={handleReevaluateCorrection}
          onNewInterview={handleReset}
          t={t}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onSave={handleSaveSettings}
          onClose={() => setShowSettings(false)}
          t={t}
        />
      )}
    </div>
  );
}

export default App;
