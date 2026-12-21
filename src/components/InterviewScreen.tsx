import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Mic,
  Volume2,
  Eye,
  EyeOff,
  Send,
  Loader2,
  CheckCircle2,
  FileText,
  StopCircle,
  AlertCircle,
} from 'lucide-react';
import type {
  ApiSettings,
  ChatMessage,
  InterviewConfig,
  InterviewPlan,
} from '../types';
import type { TranslationStrings } from '../i18n/translations';
import { MAX_INTERVIEW_TURNS, type InterviewState } from '../lib/stateMachine';
import {
  containsVietnameseDiacritics,
  isWebSpeechSttSupported,
  pickBestTranscriptAlternative,
  stopSpeaking,
  transcribeWithGeminiAudio,
  transcribeWithGroq,
} from '../lib/speech';

interface InterviewScreenProps {
  plan: InterviewPlan;
  config: InterviewConfig;
  settings: ApiSettings;
  state: InterviewState;
  messages: ChatMessage[];
  isThinking: boolean;
  isSpeaking: boolean;
  errorMsg: string | null;
  onReplayLast: () => void;
  onSendAnswer: (text: string) => void;
  onEndEarly: () => void;
  onViewReport: () => void;
  t: TranslationStrings;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      length: number;
      [altIndex: number]: { transcript: string };
    };
  };
}

export function InterviewScreen({
  plan,
  config,
  settings,
  state,
  messages,
  isThinking,
  isSpeaking,
  errorMsg,
  onReplayLast,
  onSendAnswer,
  onEndEarly,
  onViewReport,
  t,
}: InterviewScreenProps) {
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [autoSend, setAutoSend] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [typedAnswer, setTypedAnswer] = useState('');
  const [sttError, setSttError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const accumulatedFinalRef = useRef('');
  const finalTranscriptRef = useRef('');
  const interimTranscriptRef = useRef('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const isRecordingRef = useRef(false);
  const isHoldingRef = useRef(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const speechSupported = isWebSpeechSttSupported();
  const canSpeak = !state.isEnded && !isThinking && !isTranscribing;

  const stopMeterAndTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
    setRecordingSeconds(0);
  }, []);

  const stopSpeechRecognition = useCallback(() => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
  }, []);

  const startLiveSpeechPreview = useCallback(() => {
    const SpeechRecognitionCtor =
      (
        window as unknown as {
          SpeechRecognition?: new () => SpeechRecognitionInstance;
          webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
        }
      ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
        }
      ).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) return false;

    const launchInstance = () => {
      if (!isHoldingRef.current) return;
      try {
        const recognition = new SpeechRecognitionCtor();
        recognition.lang = config.interviewLang;
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 5;

        recognition.onresult = (event) => {
          let finalStr = '';
          let interimStr = '';
          for (let i = 0; i < event.results.length; i++) {
            const result = event.results[i];
            const alternatives: Array<{ transcript: string }> = [];
            const altLen = typeof result.length === 'number' ? result.length : 1;
            for (let j = 0; j < altLen; j++) {
              if (result[j]?.transcript) {
                alternatives.push(result[j]);
              }
            }
            const bestTranscript = pickBestTranscriptAlternative(
              alternatives,
              config.interviewLang
            );
            if (result.isFinal) {
              finalStr += bestTranscript;
            } else {
              interimStr += bestTranscript;
            }
          }
          finalTranscriptRef.current = finalStr;
          interimTranscriptRef.current = interimStr;
          const combined = (
            accumulatedFinalRef.current +
            ' ' +
            finalStr +
            interimStr
          ).trim();
          setLiveTranscript(combined);
        };

        recognition.onerror = (event) => {
          if (event.error !== 'no-speech' && event.error !== 'aborted') {
            // In Gemini/Groq mode, preview errors should not block audio recording
            if (settings.sttEngine === 'web-speech') {
              setSttError(`Speech recognition error: ${event.error}`);
            }
          }
        };

        // Chrome/Safari often end SpeechRecognition on brief pauses even with continuous=true.
        // Preserve accumulated text and auto-restart if the user is still holding the button!
        recognition.onend = () => {
          if (finalTranscriptRef.current) {
            accumulatedFinalRef.current = (
              accumulatedFinalRef.current +
              ' ' +
              finalTranscriptRef.current
            ).trim();
            finalTranscriptRef.current = '';
            interimTranscriptRef.current = '';
          }
          if (isHoldingRef.current) {
            launchInstance();
          }
        };

        recognition.start();
        recognitionRef.current = recognition;
      } catch {
        // ignore restart race
      }
    };

    launchInstance();
    return true;
  }, [config.interviewLang, settings.sttEngine]);

  const deliverTranscript = useCallback(
    (text: string, fromWebSpeech: boolean) => {
      const cleaned = text.trim();
      if (!cleaned) return;

      // Guardrail: if browser Web Speech API drifted into Vietnamese during a Japanese interview,
      // never auto-send — put into draft box with warning.
      if (
        fromWebSpeech &&
        config.interviewLang === 'ja-JP' &&
        containsVietnameseDiacritics(cleaned)
      ) {
        setTypedAnswer((prev) => (prev ? `${prev} ${cleaned}` : cleaned));
        setSttError(
          'Browser Web Speech API drifted into Vietnamese. Edit below before sending, or switch STT Engine to "Gemini Audio" in API Settings.'
        );
        return;
      }

      if (autoSend) {
        onSendAnswer(cleaned);
      } else {
        setTypedAnswer((prev) => (prev ? `${prev} ${cleaned}` : cleaned));
      }
    },
    [autoSend, config.interviewLang, onSendAnswer]
  );

  // Sync <html lang="..."> with interviewLang so macOS/Safari/Chrome Web Speech API
  // does not fall back to the page's default Vietnamese locale (<html lang="vi">).
  useEffect(() => {
    const prevLang = document.documentElement.lang;
    document.documentElement.lang = config.interviewLang;
    return () => {
      document.documentElement.lang = prevLang || 'vi';
    };
  }, [config.interviewLang]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking, liveTranscript]);

  const startRecording = useCallback(async () => {
    if (!canSpeak || isHoldingRef.current || isRecordingRef.current) return;
    isHoldingRef.current = true;
    stopSpeaking();
    setSttError(null);
    setLiveTranscript('');
    accumulatedFinalRef.current = '';
    finalTranscriptRef.current = '';
    interimTranscriptRef.current = '';
    setRecordingSeconds(0);

    timerRef.current = window.setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);

    // Audio-recording STT modes (Gemini Audio or Groq Whisper) via MediaRecorder
    if (settings.sttEngine === 'gemini-audio' || settings.sttEngine === 'groq-whisper') {
      setIsRecording(true);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!isHoldingRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          stopMeterAndTimer();
          setIsRecording(false);
          return;
        }

        // Start live mic volume meter so user sees audio is actively being captured
        try {
          const audioCtx = new AudioContext();
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          audioCtxRef.current = audioCtx;
          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const updateMeter = () => {
            if (!isHoldingRef.current) return;
            analyser.getByteFrequencyData(dataArray);
            const avg =
              dataArray.reduce((sum, v) => sum + v, 0) / Math.max(1, dataArray.length);
            setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)));
            rafRef.current = requestAnimationFrame(updateMeter);
          };
          rafRef.current = requestAnimationFrame(updateMeter);
        } catch {
          // ignore if AudioContext unavailable
        }

        const recorder = new MediaRecorder(stream);
        audioChunksRef.current = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };
        recorder.start(250);
        mediaRecorderRef.current = recorder;
        isRecordingRef.current = true;

        // Also run live browser preview while MediaRecorder captures full audio
        if (speechSupported) {
          startLiveSpeechPreview();
        }
      } catch (err) {
        isHoldingRef.current = false;
        stopMeterAndTimer();
        setIsRecording(false);
        setSttError(err instanceof Error ? err.message : 'Microphone access denied');
      }
      return;
    }

    // Default: Web Speech API realtime STT
    if (!speechSupported) {
      isHoldingRef.current = false;
      stopMeterAndTimer();
      setSttError(t.speechNotSupported);
      return;
    }

    const started = startLiveSpeechPreview();
    if (started) {
      isRecordingRef.current = true;
      setIsRecording(true);
    } else {
      isHoldingRef.current = false;
      stopMeterAndTimer();
      setSttError(t.speechNotSupported);
    }
  }, [
    canSpeak,
    settings.sttEngine,
    speechSupported,
    startLiveSpeechPreview,
    stopMeterAndTimer,
    t.speechNotSupported,
  ]);

  const stopRecordingAndSend = useCallback(async () => {
    isHoldingRef.current = false;
    stopMeterAndTimer();

    if (!isRecordingRef.current) {
      stopSpeechRecognition();
      setIsRecording(false);
      return;
    }
    isRecordingRef.current = false;
    setIsRecording(false);

    // Audio-recording STT modes (Gemini Audio or Groq Whisper)
    if (
      (settings.sttEngine === 'gemini-audio' || settings.sttEngine === 'groq-whisper') &&
      mediaRecorderRef.current
    ) {
      stopSpeechRecognition();
      setLiveTranscript('');

      const recorder = mediaRecorderRef.current;
      mediaRecorderRef.current = null;
      const mimeType = recorder.mimeType || 'audio/webm';

      await new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
        if (recorder.state !== 'inactive') {
          recorder.stop();
        } else {
          resolve();
        }
      });

      recorder.stream.getTracks().forEach((track) => track.stop());
      const blob = new Blob(audioChunksRef.current, { type: mimeType });
      if (blob.size < 200) {
        setSttError('Recording was too short. Hold the button while speaking, then release.');
        return;
      }

      setIsTranscribing(true);
      try {
        const text =
          settings.sttEngine === 'gemini-audio'
            ? await transcribeWithGeminiAudio({
                audioBlob: blob,
                lang: config.interviewLang,
                settings,
              })
            : await transcribeWithGroq({
                audioBlob: blob,
                lang: config.interviewLang,
                settings,
              });
        if (text) {
          deliverTranscript(text, false);
        } else {
          setSttError('No speech detected. Please hold the button and speak clearly.');
        }
      } catch (err) {
        setSttError(err instanceof Error ? err.message : 'Audio transcription failed');
      } finally {
        setIsTranscribing(false);
      }
      return;
    }

    // Web Speech API mode
    stopSpeechRecognition();

    // Brief delay so final onresult flushes
    setTimeout(() => {
      const combined = (
        accumulatedFinalRef.current +
        ' ' +
        finalTranscriptRef.current +
        ' ' +
        interimTranscriptRef.current
      ).trim();
      setLiveTranscript('');
      if (!combined) return;
      deliverTranscript(combined, true);
    }, 320);
  }, [
    config.interviewLang,
    deliverTranscript,
    settings,
    stopMeterAndTimer,
    stopSpeechRecognition,
  ]);

  // Global Push-to-Talk via Spacebar (ignoring inputs/textareas)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable) {
        return;
      }
      e.preventDefault();
      void startRecording();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable) {
        return;
      }
      e.preventDefault();
      void stopRecordingAndSend();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [startRecording, stopRecordingAndSend]);

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = typedAnswer.trim();
    if (!cleaned || !canSpeak) return;
    setTypedAnswer('');
    onSendAnswer(cleaned);
  };

  const currentStage = plan.stages[state.currentStageIndex] || plan.stages[0];

  return (
    <div className="mx-auto flex h-[calc(100vh-65px)] max-w-4xl flex-col px-4 py-4 sm:px-6">
      {/* Top Progress Bar */}
      <div className="mb-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                {t.stageProgress} {state.currentStageIndex + 1}/{plan.stages.length}
              </span>
              <span className="text-sm font-semibold text-slate-900">
                {currentStage?.title}
              </span>
              <span className="hidden text-xs text-slate-500 sm:inline">
                ({currentStage?.title_local})
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">{plan.role_summary}</p>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              {t.turnProgress} {state.turnCount}/{MAX_INTERVIEW_TURNS}
            </span>
            <button
              type="button"
              onClick={() => setShowSubtitles((v) => !v)}
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
              title={showSubtitles ? t.hideSubtitles : t.showSubtitles}
            >
              {showSubtitles ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">
                {showSubtitles ? t.hideSubtitles : t.showSubtitles}
              </span>
            </button>
            {!state.isEnded && (
              <button
                type="button"
                onClick={onEndEarly}
                className="flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
              >
                <StopCircle className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.endEarly}</span>
              </button>
            )}
          </div>
        </div>

        {/* Stage dots */}
        <div className="mt-3 flex gap-1.5">
          {plan.stages.map((st, idx) => (
            <div
              key={st.id}
              title={`${st.title} (${st.title_local})`}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                idx < state.currentStageIndex || state.isEnded
                  ? 'bg-emerald-500'
                  : idx === state.currentStageIndex
                    ? 'bg-indigo-600'
                    : 'bg-slate-200'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Chat Transcript Area */}
      <div className="flex-1 space-y-3.5 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        {messages.map((msg, index) => {
          const isInterviewer = msg.role === 'interviewer';
          const isLastInterviewer =
            isInterviewer && index === messages.length - 1;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isInterviewer ? 'items-start' : 'items-end'}`}
            >
              <div className="mb-1 flex items-center gap-2 text-[11px] font-medium text-slate-400">
                <span>{isInterviewer ? plan.interviewer_name : 'You'}</span>
                {msg.stageTitle && isInterviewer && (
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                    {msg.stageTitle}
                  </span>
                )}
              </div>

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isInterviewer
                    ? 'rounded-tl-sm bg-slate-100 text-slate-900'
                    : 'rounded-tr-sm bg-indigo-600 text-white'
                }`}
              >
                {isInterviewer && !showSubtitles ? (
                  <span className="italic text-slate-400">
                    [Audio only — {t.showSubtitles}]
                  </span>
                ) : (
                  msg.text
                )}
              </div>

              {isLastInterviewer && (
                <button
                  type="button"
                  onClick={onReplayLast}
                  className="mt-1.5 flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  {isSpeaking ? t.aiSpeaking : t.replayAudio}
                </button>
              )}

              {isInterviewer && msg.turnNote && (
                <div className="mt-1 max-w-[85%] text-[11px] text-slate-400">
                  <span className="font-medium">{t.turnNoteLabel}:</span> {msg.turnNote}
                </div>
              )}
            </div>
          );
        })}

        {isThinking && (
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
            <span>{t.aiThinking}</span>
          </div>
        )}

        {liveTranscript && (
          <div className="flex justify-end">
            <div className="max-w-[85%] rounded-2xl rounded-tr-sm border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm text-indigo-900">
              {liveTranscript}
              <span className="ml-1 inline-block h-3 w-1 animate-pulse bg-indigo-500" />
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Errors */}
      {(errorMsg || sttError) && (
        <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg || sttError}</span>
        </div>
      )}

      {/* Bottom Controls: Completed CTA vs Push-to-Talk */}
      <div className="mt-3">
        {state.isEnded ? (
          <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-6 w-6 text-emerald-600" />
              <span className="text-sm font-semibold text-emerald-900">
                {t.interviewCompletedTitle}
              </span>
            </div>
            <button
              type="button"
              onClick={onViewReport}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 sm:w-auto"
            >
              <FileText className="h-4 w-4" />
              {t.viewDetailedReport}
            </button>
          </div>
        ) : (
          <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
            {/* Push-to-Talk Mic Button */}
            <div className="flex flex-col items-center gap-2">
              <div className="relative">
                {isRecording && (
                  <span className="animate-pulse-ring pointer-events-none absolute inset-0 rounded-full bg-rose-400" />
                )}
                <button
                  type="button"
                  disabled={!canSpeak}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    void startRecording();
                  }}
                  onPointerUp={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                    void stopRecordingAndSend();
                  }}
                  onPointerCancel={() => void stopRecordingAndSend()}
                  onContextMenu={(e) => e.preventDefault()}
                  className={`relative flex h-14 w-14 touch-none select-none items-center justify-center rounded-full shadow-md transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
                    isRecording
                      ? 'scale-105 bg-rose-600 text-white'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700'
                  }`}
                >
                  {isTranscribing ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <Mic className="h-6 w-6" />
                  )}
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-slate-500">
                {isRecording ? (
                  <div className="flex items-center gap-2 text-rose-600">
                    <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-rose-600" />
                    <span>
                      {t.listeningNow}{' '}
                      {String(Math.floor(recordingSeconds / 60)).padStart(2, '0')}:
                      {String(recordingSeconds % 60).padStart(2, '0')}
                    </span>
                    {audioLevel > 0 && (
                      <div className="h-2 w-16 overflow-hidden rounded-full bg-rose-100">
                        <div
                          className="h-full bg-rose-500 transition-all duration-75"
                          style={{ width: `${Math.max(10, audioLevel)}%` }}
                        />
                      </div>
                    )}
                  </div>
                ) : isTranscribing ? (
                  <span className="text-indigo-600">Transcribing your speech...</span>
                ) : isThinking ? (
                  <span>{t.aiThinking}</span>
                ) : (
                  <span>{t.holdSpaceToSpeak}</span>
                )}

                <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600">
                  <input
                    type="checkbox"
                    checked={autoSend}
                    onChange={(e) => setAutoSend(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  Auto-send
                </label>
              </div>
            </div>

            {/* Editable Draft / Text Fallback Box */}
            <form onSubmit={handleTextSubmit} className="flex items-end gap-2">
              <textarea
                rows={2}
                value={typedAnswer}
                onChange={(e) => setTypedAnswer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleTextSubmit(e);
                  }
                }}
                disabled={!canSpeak}
                placeholder={t.textFallbackPlaceholder}
                className="flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm leading-relaxed focus:border-indigo-500 focus:bg-white focus:outline-none disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!canSpeak || !typedAnswer.trim()}
                className="flex h-10 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{t.sendAnswer}</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
