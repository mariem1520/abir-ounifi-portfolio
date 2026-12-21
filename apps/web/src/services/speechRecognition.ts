interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export interface RecognitionSession {
  stop: () => void;
  abort: () => void;
}

export interface RecognitionCallbacks {
  onInterim: (transcript: string) => void;
  onFinal: (transcript: string) => void;
  onError: (code: string, message: string) => void;
  onEnd: () => void;
}

/**
 * Starts a single browser SpeechRecognition utterance session with live interim transcripts
 * and clean permission/error diagnostics.
 */
export function startSpeechRecognition(cb: RecognitionCallbacks): RecognitionSession | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) return null;

  const rec = new Ctor();
  rec.continuous = false;
  rec.interimResults = true;
  rec.lang = 'en-US';

  let finalizedText = '';
  let finished = false;

  rec.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const text = result[0]?.transcript ?? '';
      if (result.isFinal) {
        finalizedText += text;
      } else {
        interim += text;
      }
    }
    const combined = `${finalizedText}${interim}`.trim();
    if (combined) {
      cb.onInterim(combined);
    }
  };

  rec.onerror = (event) => {
    const code = event.error || 'unknown';
    if (code === 'aborted') {
      return;
    }
    const friendlyMap: Record<string, string> = {
      'not-allowed': 'Microphone permission was denied. You can continue chatting by text or allow microphone access in your browser.',
      'service-not-allowed': 'Speech recognition permission is blocked by this browser. Text chat remains fully available.',
      'no-speech': 'No speech was detected. Try speaking closer to your microphone or type your question below.',
      'audio-capture': 'No working microphone device was detected. Please check your audio input or use text chat.',
      network: 'Browser speech recognition service could not be reached. Text chat remains fully available.',
    };
    cb.onError(code, friendlyMap[code] ?? `Speech recognition error (${code}). You can continue by text.`);
  };

  rec.onend = () => {
    if (finished) return;
    finished = true;
    const trimmed = finalizedText.trim();
    if (trimmed) {
      cb.onFinal(trimmed);
    }
    cb.onEnd();
  };

  rec.start();

  return {
    stop: () => {
      try {
        rec.stop();
      } catch {
        // Ignore stop when already ended
      }
    },
    abort: () => {
      finished = true;
      try {
        rec.abort();
      } catch {
        // Ignore abort failure
      }
    },
  };
}
