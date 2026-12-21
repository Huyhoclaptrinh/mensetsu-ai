export type AppLang = 'vi' | 'en' | 'ja';
export type InterviewLang = 'ja-JP' | 'en-US';

export type InterviewType = 'baito' | 'shukatsu' | 'tech' | 'free';
export type LanguageLevel = 'N5' | 'N4-N3' | 'N2-N1' | 'keigo';
export type CandidateLevel = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

export interface ReportPreferences {
  candidateLevel: CandidateLevel;
  customGoal: string;
}
export type InterviewerPersona = 'friendly' | 'strict' | 'probing';
export type VoiceGender = 'female' | 'male';
export type TtsEngine = 'web-speech' | 'edge-tts';
export type SttEngine = 'web-speech' | 'gemini-audio' | 'groq-whisper';

export interface ApiSettings {
  geminiApiKey: string;
  geminiModel: string;
  groqApiKey: string;
  backendUrl: string;
  ttsEngine: TtsEngine;
  sttEngine: SttEngine;
}

export interface InterviewConfig {
  interviewType: InterviewType;
  interviewLang: InterviewLang;
  jdUrl: string;
  jdText: string;
  level: LanguageLevel;
  persona: InterviewerPersona;
  voiceGender: VoiceGender;
  speechRate: number; // 0.85 to 1.15
}

export interface InterviewStage {
  id: string;
  title: string;
  title_local: string;
  goal: string;
  sample_questions: string[];
}

export interface InterviewPlan {
  role_summary: string;
  interviewer_name: string;
  opening_line: string;
  stages: InterviewStage[];
}

export type TurnAction = 'follow_up' | 'next_stage' | 'end_interview';

export interface TurnControllerResponse {
  reaction_and_question: string;
  action: TurnAction;
  next_stage_index: number;
  turn_note: string;
}

export interface ChatMessage {
  id: string;
  role: 'interviewer' | 'candidate';
  text: string;
  stageIndex: number;
  stageTitle?: string;
  action?: TurnAction;
  turnNote?: string;
  timestamp: number;
}

export interface LanguageCorrection {
  user_said: string;
  user_said_reading?: string;
  better_version: string;
  better_version_reading?: string;
  explanation: string;
}

export interface SampleAnswer {
  question: string;
  question_reading?: string;
  model_answer: string;
  model_answer_reading?: string;
  why_it_works: string;
}

export interface RecommendedPhrase {
  situation: string;
  phrase: string;
  reading: string;
  usage_tip: string;
}

export interface InterviewReport {
  overall_score: number;
  pass_probability: string;
  summary: string;
  strengths: string[];
  improvements: string[];
  corrections: LanguageCorrection[];
  cultural_tips: string[];
  sample_answers: SampleAnswer[];
  recommended_phrases: RecommendedPhrase[];
}

export type AppScreen = 'setup' | 'planning' | 'interview' | 'evaluating' | 'report';
