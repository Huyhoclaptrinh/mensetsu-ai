import type {
  ApiSettings,
  AppLang,
  ChatMessage,
  InterviewConfig,
  InterviewPlan,
  InterviewReport,
  LanguageCorrection,
  ReportPreferences,
  TurnControllerResponse,
} from '../types';

const APP_LANG_NAME: Record<AppLang, string> = {
  vi: 'Vietnamese (Tiếng Việt)',
  en: 'English',
  ja: 'Japanese (日本語)',
};

const INTERVIEW_LANG_NAME: Record<string, string> = {
  'ja-JP': 'Japanese (日本語)',
  'en-US': 'English',
};

const PERSONA_DESC: Record<string, string> = {
  friendly: 'Warm, encouraging, polite, uses gentle aizuchi (相槌) and puts the candidate at ease.',
  strict: 'Formal, concise, expects clear and well-structured answers, notices lack of Keigo or vagueness.',
  probing: 'Curious and analytical, frequently asks "why" and specific situational follow-ups to test depth.',
};

const LEVEL_DESC: Record<string, string> = {
  N5: 'Very simple, beginner-friendly Japanese (JLPT N5 level): short sentences, basic vocabulary, polite Desu/Masu form only.',
  'N4-N3': 'Simple, clear vocabulary and short sentences (JLPT N4–N3 level). Avoid overly complex honorifics.',
  'N2-N1': 'Natural everyday/workplace Japanese (JLPT N2–N1 level) with standard polite form (Desu/Masu).',
  keigo: 'Authentic Japanese business Keigo (尊敬語・謙譲語・丁寧語) as used in real Japanese corporate interviews.',
};

interface GeminiSchema {
  type: string;
  properties?: Record<string, GeminiSchema>;
  items?: GeminiSchema;
  required?: string[];
  enum?: string[];
}

const FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.6-flash',
  'gemini-3.8-flash',
];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Calls Gemini generateContent with automatic retry on transient 503/429 spikes
 * and automatic fallback across Gemini 3 Flash models when one model is overloaded.
 */
export async function fetchGeminiWithFallback(
  apiKey: string,
  primaryModel: string,
  payload: Record<string, unknown>
): Promise<{
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
}> {
  const modelsToTry = Array.from(
    new Set([primaryModel.trim() || 'gemini-3.5-flash-lite', ...FALLBACK_MODELS])
  );

  let lastError = 'Gemini API request failed.';

  for (const model of modelsToTry) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        return (await response.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
      }

      const errText = await response.text().catch(() => '');
      lastError = `Gemini API error (${response.status} on ${model}): ${errText.slice(0, 260)}`;

      // Immediately fail on auth / bad request errors
      if (response.status === 400 || response.status === 401 || response.status === 403) {
        throw new Error(lastError);
      }

      // If model is not found (404), skip directly to next fallback model
      if (response.status === 404) {
        break;
      }

      // Retryable spike (503 UNAVAILABLE, 429 RESOURCE_EXHAUSTED, 500)
      if (attempt === 0 && (response.status === 503 || response.status === 429 || response.status >= 500)) {
        await sleep(1100);
        continue;
      }
      break;
    }
  }

  throw new Error(lastError);
}

async function callGeminiStructured<T>(
  settings: ApiSettings,
  systemInstruction: string,
  userPrompt: string,
  responseSchema: GeminiSchema,
  temperature = 0.6
): Promise<T> {
  const apiKey = settings.geminiApiKey.trim();
  if (!apiKey) {
    throw new Error('Gemini API key is missing.');
  }

  const data = await fetchGeminiWithFallback(
    apiKey,
    settings.geminiModel || 'gemini-3.5-flash-lite',
    {
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature,
        responseMimeType: 'application/json',
        responseSchema,
      },
    }
  );

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Empty response from Gemini API.');
  }

  return JSON.parse(text) as T;
}

/**
 * Step 2: Pre-Interview Planner
 * Called ONCE before the interview starts to build a 5-6 stage InterviewPlan tailored to the JD.
 */
export async function generateInterviewPlan(
  settings: ApiSettings,
  config: InterviewConfig,
  appLang: AppLang
): Promise<InterviewPlan> {
  const interviewLangName = INTERVIEW_LANG_NAME[config.interviewLang] || config.interviewLang;
  const appLangName = APP_LANG_NAME[appLang];

  const systemInstruction = `You are an expert Japanese HR interviewer and interview designer.
Design a realistic, structured 6-stage interview plan tailored to the provided Job Description (JD) and interview type.

LANGUAGE RULES (CRITICAL):
- "interviewer_name", "opening_line", "stages[].title", and "stages[].sample_questions" MUST be written in ${interviewLangName}.
- "role_summary", "stages[].title_local", and "stages[].goal" MUST be written in ${appLangName}.
- Match the language level: ${LEVEL_DESC[config.level]}
- Match the interviewer persona: ${PERSONA_DESC[config.persona]}

STAGE STRUCTURE GUIDELINES:
- Always produce 6 stages in logical order.
- For "baito": greeting (自己紹介), motivation (志望動機), shift_logistics (シフト・通勤・土日祝), experience_scenario (接客・状況質問), reverse_question (逆質問), closing (終了挨拶).
- For "shukatsu": greeting (自己紹介), motivation (志望動機), gakuchika (ガクチカ・強み), role_fit_scenario (業務適性・キャリア), reverse_question (逆質問), closing (終了挨拶).
- For "tech": greeting (自己紹介), technical_background (技術経験・プロジェクト), deep_dive_architecture (設計・課題解決), teamwork_process (チーム開発・進め方), reverse_question (逆質問), closing (終了挨拶).
- For "free": 6 natural conversation/interview stages tailored to the prompt, ending with reverse_question and closing.
- "opening_line" should be the interviewer's natural first spoken greeting + first question for Stage 0 (concise, spoken-style, 2–3 sentences).`;

  const userPrompt = `Interview Type: ${config.interviewType}
Interview Language: ${interviewLangName}
UI/Note Language: ${appLangName}
Target Level: ${config.level}
Interviewer Persona: ${config.persona}

Job Description (JD):
${config.jdText.trim() || '(No JD provided — design a standard realistic interview for this type.)'}`;

  const schema: GeminiSchema = {
    type: 'OBJECT',
    properties: {
      role_summary: { type: 'STRING' },
      interviewer_name: { type: 'STRING' },
      opening_line: { type: 'STRING' },
      stages: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            id: { type: 'STRING' },
            title: { type: 'STRING' },
            title_local: { type: 'STRING' },
            goal: { type: 'STRING' },
            sample_questions: {
              type: 'ARRAY',
              items: { type: 'STRING' },
            },
          },
          required: ['id', 'title', 'title_local', 'goal', 'sample_questions'],
        },
      },
    },
    required: ['role_summary', 'interviewer_name', 'opening_line', 'stages'],
  };

  return callGeminiStructured<InterviewPlan>(settings, systemInstruction, userPrompt, schema, 0.7);
}

/**
 * Step 3: Turn-by-Turn Controller
 * Evaluates the candidate's latest answer and returns structured JSON controlling the interview flow.
 */
export async function generateNextTurn(params: {
  settings: ApiSettings;
  config: InterviewConfig;
  appLang: AppLang;
  plan: InterviewPlan;
  history: ChatMessage[];
  currentStageIndex: number;
  followUpCount: number;
  turnCount: number;
  maxTurns: number;
  forceNextStage: boolean;
  forceEnd: boolean;
  inReverseStage?: boolean;
}): Promise<TurnControllerResponse> {
  const {
    settings,
    config,
    appLang,
    plan,
    history,
    currentStageIndex,
    followUpCount,
    turnCount,
    maxTurns,
    forceNextStage,
    forceEnd,
    inReverseStage,
  } = params;

  const interviewLangName = INTERVIEW_LANG_NAME[config.interviewLang] || config.interviewLang;
  const appLangName = APP_LANG_NAME[appLang];
  const lastStageIdx = plan.stages.length - 1;

  const reverseStageRule = inReverseStage
    ? `\nREVERSE QUESTION (逆質問) STAGE RULE (VERY IMPORTANT):
- We are currently in the candidate's Q&A stage (逆質問).
- Do NOT end the interview after the candidate's first question!
- If the candidate asked a question, answer their question clearly and realistically based on the JD, then ask if they have any other questions (e.g., 「他に何か質問はありますか？」 in Japanese, or "Do you have any other questions?" in English), and set action = "follow_up" with next_stage_index = ${currentStageIndex}.
- ONLY set action = "end_interview" (delivering final closing remarks) when the candidate clearly indicates they have NO MORE questions (e.g., 「以上です」「特にありません」「大丈夫です」「もう質問はありません」「ありません」, or "No more questions" / "That's all").`
    : '';

  const systemInstruction = `You are ${plan.interviewer_name}, conducting a realistic live interview.

LANGUAGE RULES (CRITICAL):
- "reaction_and_question" MUST be written in ${interviewLangName}, spoken naturally (no markdown, no bullet points, no stage labels — pure spoken dialogue, 1 to 3 sentences).
- "turn_note" MUST be a brief 1-sentence internal coaching note written in ${appLangName}.
- Language level: ${LEVEL_DESC[config.level]}
- Persona: ${PERSONA_DESC[config.persona]}

INTERVIEW FLOW & STATE MACHINE RULES:
- React naturally to what the candidate just said using authentic aizuchi (e.g., なるほど、承知しました、素晴らしいですね in Japanese) before asking the next question.
- Choose "action":
  1. "follow_up": Use if the candidate's answer is too short, vague, misses key details, OR if we are in reverse_question and the candidate just asked a question. Keep next_stage_index = ${currentStageIndex}.
  2. "next_stage": Use when the current stage's goal is satisfied. Set next_stage_index = ${Math.min(currentStageIndex + 1, lastStageIdx)} and smoothly transition to that stage's topic.
  3. "end_interview": Use ONLY when the candidate has finished reverse_question by saying they have no more questions left (or we reached the closing stage) and you are delivering the final closing remarks.${reverseStageRule}
${forceNextStage ? `\nHARD CONSTRAINT: follow_up_count has reached the limit for this stage. You MUST NOT use "follow_up". Transition to stage ${Math.min(currentStageIndex + 1, lastStageIdx)} ("next_stage") or "end_interview" if at the final/reverse_question stage.` : ''}
${forceEnd ? `\nHARD CONSTRAINT: The interview has reached the maximum turns (${maxTurns}) or the closing stage. You MUST set action = "end_interview" and deliver a warm, realistic closing statement.` : ''}`;

  const formattedHistory = history
    .map((m) => `${m.role === 'interviewer' ? 'Interviewer' : 'Candidate'}: ${m.text}`)
    .join('\n');

  const userPrompt = `Job Description Summary: ${plan.role_summary}
Full JD:
${config.jdText.trim().slice(0, 2500)}

Interview Plan (Stages):
${JSON.stringify(plan.stages, null, 2)}

Current State:
- current_stage_index: ${currentStageIndex} (${plan.stages[currentStageIndex]?.id || 'unknown'})
- follow_up_count_in_current_stage: ${followUpCount}
- turn_count: ${turnCount} / ${maxTurns}

Conversation History so far:
${formattedHistory}

Generate the next structured JSON response.`;

  const schema: GeminiSchema = {
    type: 'OBJECT',
    properties: {
      reaction_and_question: { type: 'STRING' },
      action: {
        type: 'STRING',
        enum: ['follow_up', 'next_stage', 'end_interview'],
      },
      next_stage_index: { type: 'INTEGER' },
      turn_note: { type: 'STRING' },
    },
    required: ['reaction_and_question', 'action', 'next_stage_index', 'turn_note'],
  };

  return callGeminiStructured<TurnControllerResponse>(
    settings,
    systemInstruction,
    userPrompt,
    schema,
    0.65
  );
}

/**
 * Step 4: Post-Interview Report
 * Evaluates the full transcript against the JD on 4 axes with strict language separation.
 */
export async function generateInterviewReport(params: {
  settings: ApiSettings;
  config: InterviewConfig;
  appLang: AppLang;
  plan: InterviewPlan;
  history: ChatMessage[];
  reportPrefs?: ReportPreferences;
}): Promise<InterviewReport> {
  const { settings, config, appLang, plan, history, reportPrefs } = params;
  const interviewLangName = INTERVIEW_LANG_NAME[config.interviewLang] || config.interviewLang;
  const appLangName = APP_LANG_NAME[appLang];
  const candidateLevel = reportPrefs?.candidateLevel || 'N3';
  const customGoal = reportPrefs?.customGoal?.trim() || '';

  const levelGuidance =
    candidateLevel === 'N5'
      ? 'The candidate is JLPT N5 (beginner). Keep ALL "better_version", "model_answer", and "recommended_phrases" VERY SIMPLE and easy to memorize: use short Desu/Masu sentences, basic N5 words, and add hiragana readings in parentheses for kanji (e.g., 出身(しゅっしん)). Avoid complex Keigo unless it is an essential set phrase like よろしくお願いいたします.'
      : candidateLevel === 'N4'
        ? 'The candidate is JLPT N4. Use clear, polite Desu/Masu Japanese with simple connectors (から、ので、〜たいです) and include furigana for harder kanji. Keep sentences practical and easy to speak.'
        : candidateLevel === 'N3'
          ? 'The candidate is JLPT N3. Use natural polite Japanese (丁寧語) and basic workplace expressions suitable for this interview.'
          : 'The candidate is JLPT N2–N1. Use natural business Japanese and proper Keigo (尊敬語・謙譲語) expected in Japanese interviews.';

  const systemInstruction = `You are a senior Japanese recruitment coach and language tutor evaluating a completed mock interview.

CANDIDATE LEVEL & PERSONALIZATION (STRICTLY FOLLOW):
- Candidate Self-Reported Level: JLPT ${candidateLevel}
- Guidance: ${levelGuidance}
${customGoal ? `- Candidate's Custom Request: "${customGoal}" — Prioritize addressing this request throughout your corrections, sample answers, and recommended phrases!` : ''}

LANGUAGE SEPARATION RULES (STRICTLY ENFORCE):
- "pass_probability", "summary", "strengths", "improvements", "corrections[].explanation", "cultural_tips", "sample_answers[].why_it_works", "recommended_phrases[].situation", and "recommended_phrases[].usage_tip" MUST be written in ${appLangName}.
- "corrections[].user_said", "corrections[].better_version", "sample_answers[].question", "sample_answers[].model_answer", and "recommended_phrases[].phrase" MUST be written in ${interviewLangName}.
- READING / FURIGANA RULE (CRITICAL FOR KANJI LEARNERS):
  For EVERY Japanese field ("user_said_reading", "better_version_reading", "question_reading", "model_answer_reading", and "recommended_phrases[].reading"), ALWAYS provide BOTH full Hiragana AND Romaji in the format: "<hiragana> / <romaji>" (e.g., "ちゅうりんじょうはありますか？ / Chuurinjo wa arimasu ka?"). For English interviews, provide a short pronunciation/stress hint or leave concise.

EVALUATION AXES:
1. Overall Score (0-100) & Pass Probability estimate based on JD match, clarity, and communication.
2. Language Corrections (Level-Appropriate): Pick up to 5 real sentences the candidate actually spoke that can be improved. Adapt "better_version" to JLPT ${candidateLevel} so the candidate can realistically say it! Do NOT invent sentences the candidate didn't say.
3. Content & Japanese Cultural Etiquette: Evaluate relevance to the JD, quality of reverse questions (逆質問), politeness, and Japanese workplace cultural tips.
4. Model Sample Answers: Provide 2 polished, level-appropriate (${candidateLevel}) sample answers in ${interviewLangName} for the questions where the candidate hesitated or gave weak answers.
5. Recommended Interview Phrases (Cheat Sheet): Provide 4–5 practical, ready-to-use sentences tailored specifically to THIS interview type (${config.interviewType}) and JD at JLPT ${candidateLevel} level (e.g., self-intro, motivation, shift/experience, asking a reverse question, closing).`;

  const formattedHistory = history
    .map((m, idx) => `[Turn ${idx + 1}] ${m.role === 'interviewer' ? 'Interviewer' : 'Candidate'}: ${m.text}`)
    .join('\n');

  const userPrompt = `Interview Type: ${config.interviewType}
Candidate Level for Feedback: JLPT ${candidateLevel}
${customGoal ? `Candidate Custom Feedback Request: ${customGoal}\n` : ''}Interviewer Persona: ${config.persona}
Role Summary: ${plan.role_summary}

Job Description (JD):
${config.jdText.trim().slice(0, 3500)}

Full Interview Transcript:
${formattedHistory}

Return the complete evaluation report as structured JSON.`;

  const schema: GeminiSchema = {
    type: 'OBJECT',
    properties: {
      overall_score: { type: 'INTEGER' },
      pass_probability: { type: 'STRING' },
      summary: { type: 'STRING' },
      strengths: { type: 'ARRAY', items: { type: 'STRING' } },
      improvements: { type: 'ARRAY', items: { type: 'STRING' } },
      corrections: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            user_said: { type: 'STRING' },
            user_said_reading: { type: 'STRING' },
            better_version: { type: 'STRING' },
            better_version_reading: { type: 'STRING' },
            explanation: { type: 'STRING' },
          },
          required: [
            'user_said',
            'user_said_reading',
            'better_version',
            'better_version_reading',
            'explanation',
          ],
        },
      },
      cultural_tips: { type: 'ARRAY', items: { type: 'STRING' } },
      sample_answers: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            question: { type: 'STRING' },
            question_reading: { type: 'STRING' },
            model_answer: { type: 'STRING' },
            model_answer_reading: { type: 'STRING' },
            why_it_works: { type: 'STRING' },
          },
          required: [
            'question',
            'question_reading',
            'model_answer',
            'model_answer_reading',
            'why_it_works',
          ],
        },
      },
      recommended_phrases: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            situation: { type: 'STRING' },
            phrase: { type: 'STRING' },
            reading: { type: 'STRING' },
            usage_tip: { type: 'STRING' },
          },
          required: ['situation', 'phrase', 'reading', 'usage_tip'],
        },
      },
    },
    required: [
      'overall_score',
      'pass_probability',
      'summary',
      'strengths',
      'improvements',
      'corrections',
      'cultural_tips',
      'sample_answers',
      'recommended_phrases',
    ],
  };

  return callGeminiStructured<InterviewReport>(settings, systemInstruction, userPrompt, schema, 0.4);
}

/**
 * Re-evaluate a single language correction row when STT misheard the candidate
 * (e.g. candidate actually said 駐輪場 / chuurinjo instead of 通勤所).
 */
export async function reevaluateSingleCorrection(params: {
  settings: ApiSettings;
  config: InterviewConfig;
  appLang: AppLang;
  plan: InterviewPlan;
  reportPrefs: ReportPreferences;
  originalCorrection: LanguageCorrection;
  userClarification: string;
}): Promise<LanguageCorrection> {
  const {
    settings,
    config,
    appLang,
    plan,
    reportPrefs,
    originalCorrection,
    userClarification,
  } = params;

  const interviewLangName = INTERVIEW_LANG_NAME[config.interviewLang] || config.interviewLang;
  const appLangName = APP_LANG_NAME[appLang];
  const candidateLevel = reportPrefs.candidateLevel || 'N3';

  const systemInstruction = `You are a Japanese interview language coach.
The speech-to-text system misheard one of the candidate's sentences during their interview, so the previous correction was based on the wrong words.
Re-evaluate ONLY this single item using the candidate's clarification of what they actually said or meant.

RULES:
- "user_said" and "better_version" MUST be in ${interviewLangName} (adapt "better_version" to JLPT ${candidateLevel} level for this ${config.interviewType} interview).
- "user_said_reading" and "better_version_reading" MUST include BOTH Hiragana and Romaji in format "<hiragana> / <romaji>" (for Japanese).
- "explanation" MUST be in ${appLangName}, acknowledging what they actually meant and explaining the best natural way to say it at JLPT ${candidateLevel}.`;

  const userPrompt = `Role Summary: ${plan.role_summary}
Candidate Level: JLPT ${candidateLevel}
${reportPrefs.customGoal ? `Custom Goal: ${reportPrefs.customGoal}\n` : ''}
Previous (misheard) transcript: ${originalCorrection.user_said}
Previous suggestion: ${originalCorrection.better_version}
Candidate's clarification of what they actually said / meant:
"${userClarification}"

Return the corrected single item as JSON.`;

  const schema: GeminiSchema = {
    type: 'OBJECT',
    properties: {
      user_said: { type: 'STRING' },
      user_said_reading: { type: 'STRING' },
      better_version: { type: 'STRING' },
      better_version_reading: { type: 'STRING' },
      explanation: { type: 'STRING' },
    },
    required: [
      'user_said',
      'user_said_reading',
      'better_version',
      'better_version_reading',
      'explanation',
    ],
  };

  return callGeminiStructured<LanguageCorrection>(settings, systemInstruction, userPrompt, schema, 0.35);
}
