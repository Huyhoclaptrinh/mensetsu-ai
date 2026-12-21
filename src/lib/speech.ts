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

/**
 * Transcribe an audio Blob using Groq Whisper (whisper-large-v3) either via Phase 2 backend or direct Groq API.
 */
export async function transcribeWithGroq(params: {
  audioBlob: Blob;
  lang: InterviewLang;
  settings: ApiSettings;
}): Promise<string> {
  const { audioBlob, lang, settings } = params;
  const isoLang = lang.split('-')[0]; // 'ja' or 'en'

  const formData = new FormData();
  formData.append('file', audioBlob, 'answer.webm');
  formData.append('language', isoLang);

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
