import type { ApiSettings, InterviewLang, VoiceGender } from '../types';

/**
 * Edge TTS Voice IDs (Phase 2 backend)
 */
export function getEdgeTtsVoice(lang: InterviewLang, gender: VoiceGender): string {
  if (lang === 'ja-JP') {
    return gender === 'male' ? 'ja-JP-KeitaNeural' : 'ja-JP-NanamiNeural';
  }
  return gender === 'male' ? 'en-US-AndrewNeural' : 'en-US-AvaNeural';
}

let activeAudio: HTMLAudioElement | null = null;

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
}

/**
 * Speak text using either Phase 2 Edge TTS (via FastAPI backend) or Phase 1 Web Speech API.
 */
export async function speakText(params: {
  text: string;
  lang: InterviewLang;
  gender: VoiceGender;
  rate: number;
  settings: ApiSettings;
  onStart?: () => void;
  onEnd?: () => void;
}): Promise<void> {
  const { text, lang, gender, rate, settings, onStart, onEnd } = params;
  stopSpeaking();

  // Phase 2: Edge TTS via FastAPI backend
  if (settings.ttsEngine === 'edge-tts' && settings.backendUrl.trim()) {
    try {
      const base = settings.backendUrl.trim().replace(/\/+$/, '');
      const voice = getEdgeTtsVoice(lang, gender);
      const ratePct = Math.round((rate - 1) * 100);
      const rateStr = `${ratePct >= 0 ? '+' : ''}${ratePct}%`;

      const res = await fetch(`${base}/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice, rate: rateStr }),
      });

      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        activeAudio = audio;
        return new Promise((resolve) => {
          audio.onplay = () => onStart?.();
          audio.onended = () => {
            URL.revokeObjectURL(url);
            activeAudio = null;
            onEnd?.();
            resolve();
          };
          audio.onerror = () => {
            URL.revokeObjectURL(url);
            activeAudio = null;
            onEnd?.();
            resolve();
          };
          audio.play().catch(() => {
            URL.revokeObjectURL(url);
            activeAudio = null;
            onEnd?.();
            resolve();
          });
        });
      }
    } catch {
      // Gracefully fall back to Web Speech API
    }
  }

  // Phase 1: Browser Web Speech API
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }

  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = gender === 'male' ? 0.92 : 1.05;

    const voices = window.speechSynthesis.getVoices();
    const langPrefix = lang.split('-')[0].toLowerCase();
    const matchingVoices = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));

    if (matchingVoices.length > 0) {
      const preferredNames =
        lang === 'ja-JP'
          ? gender === 'male'
            ? ['keita', 'otoya', 'ichiro', 'hattori', 'male']
            : ['nanami', 'kyoko', 'haruka', 'sayaka', 'google 日本語', 'female']
          : gender === 'male'
            ? ['andrew', 'alex', 'daniel', 'male']
            : ['ava', 'samantha', 'victoria', 'female'];

      const found = matchingVoices.find((v) =>
        preferredNames.some((name) => v.name.toLowerCase().includes(name))
      );
      utterance.voice = found || matchingVoices[0];
    }

    utterance.onstart = () => onStart?.();
    utterance.onend = () => {
      onEnd?.();
      resolve();
    };
    utterance.onerror = () => {
      onEnd?.();
      resolve();
    };

    window.speechSynthesis.speak(utterance);
  });
}

const VIETNAMESE_DIACRITIC_REGEX =
  /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;

const JAPANESE_CHAR_REGEX = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/g;

export function containsVietnameseDiacritics(text: string): boolean {
  return VIETNAMESE_DIACRITIC_REGEX.test(text);
}

/**
 * Given multiple Web Speech API alternatives for a Japanese interview,
 * prefer the hypothesis with the most Japanese characters and zero Vietnamese diacritics.
 */
export function pickBestTranscriptAlternative(
  alternatives: Array<{ transcript: string }>,
  lang: InterviewLang
): string {
  if (!alternatives.length) return '';
  if (lang !== 'ja-JP' || alternatives.length === 1) {
    return alternatives[0].transcript;
  }

  let best = alternatives[0].transcript;
  let bestScore = -Infinity;

  for (const alt of alternatives) {
    const t = alt.transcript;
    const jpCount = (t.match(JAPANESE_CHAR_REGEX) || []).length;
    const hasVi = containsVietnameseDiacritics(t);
    const score = jpCount * 3 - (hasVi ? 50 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }

  return best;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Failed to encode audio'));
        return;
      }
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read audio blob'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Transcribe candidate audio using Gemini Native Audio (0đ, uses the existing Gemini API key).
 * Prevents browser/OS locale drift (e.g., macOS/Chrome switching from Japanese to Vietnamese).
 */
export async function transcribeWithGeminiAudio(params: {
  audioBlob: Blob;
  lang: InterviewLang;
  settings: ApiSettings;
}): Promise<string> {
  const { audioBlob, lang, settings } = params;
  const apiKey = settings.geminiApiKey.trim();
  if (!apiKey) {
    throw new Error('Gemini API key is required for Gemini Audio STT.');
  }

  const base64Audio = await blobToBase64(audioBlob);
  const mimeType = audioBlob.type ? audioBlob.type.split(';')[0] : 'audio/webm';
  const model = settings.geminiModel.trim() || 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const prompt =
    lang === 'ja-JP'
      ? 'Transcribe the spoken audio strictly in Japanese (日本語). The speaker is practicing a Japanese job interview and may have a non-native (e.g., Vietnamese) accent. NEVER output Vietnamese or translate; transcribe only what the speaker said in Japanese. Return plain text only, with no commentary.'
      : 'Transcribe the spoken audio strictly in English. Return plain text only, with no commentary.';

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType,
                data: base64Audio,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini Audio STT error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  return (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
}

/**
 * Transcribe an audio Blob using Groq Whisper (whisper-large-v3) either via Phase 2 backend or direct Groq API.
 * Uses temperature=0 and a target-language prompt to prevent cross-lingual hallucinations (e.g. ja -> vi).
 */
export async function transcribeWithGroq(params: {
  audioBlob: Blob;
  lang: InterviewLang;
  settings: ApiSettings;
}): Promise<string> {
  const { audioBlob, lang, settings } = params;
  const isoLang = lang.split('-')[0]; // 'ja' or 'en'
  const contextPrompt =
    lang === 'ja-JP'
      ? 'これは日本の採用面接の会話です。日本語のみで正確に文字起こししてください。'
      : 'This is a job interview conversation in English.';

  const formData = new FormData();
  formData.append('file', audioBlob, 'answer.webm');
  formData.append('language', isoLang);
  formData.append('prompt', contextPrompt);

  // Route through backend if configured
  if (settings.backendUrl.trim()) {
    const base = settings.backendUrl.trim().replace(/\/+$/, '');
    const res = await fetch(`${base}/stt`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      throw new Error(`Backend STT failed (${res.status})`);
    }
    const data = (await res.json()) as { text?: string };
    return (data.text || '').trim();
  }

  // Direct Groq API call from browser (Free Tier)
  if (!settings.groqApiKey.trim()) {
    throw new Error('Groq API key is required for Whisper STT.');
  }

  formData.append('model', 'whisper-large-v3');
  formData.append('temperature', '0');
  const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${settings.groqApiKey.trim()}`,
    },
    body: formData,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Groq Whisper error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as { text?: string };
  return (data.text || '').trim();
}

export function isWebSpeechSttSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition
  );
}
