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
  message?: string;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  lang: string;
  onstart: (() => void) | null;
  onaudiostart: (() => void) | null;
  onspeechstart: (() => void) | null;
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
  onStart?: () => void;
  onAudioStart?: () => void;
  onSpeechStart?: () => void;
  onInterim: (transcript: string) => void;
  onFinal: (transcript: string) => void;
  onError: (code: string, message: string) => void;
  onEnd: () => void;
}

const FRIENDLY_ERROR_MAP: Record<string, string> = {
  'not-allowed':
    'Microphone permission was denied in Chrome. Click the tune/lock icon left of the address bar, allow Microphone, and tap the mic again—or continue by text.',
  'service-not-allowed':
    'Speech recognition service is blocked by browser settings or policy. Text conversation remains fully available.',
  'no-speech':
    'No speech was detected. Tap the microphone and speak clearly, or type your question below.',
  'audio-capture':
    'Chrome could not capture audio from your microphone. Check your default microphone in Windows/Chrome settings or type your question below.',
  network:
    'Chrome’s speech recognition service could not be reached (offline or blocked network). Text conversation remains fully available.',
  'language-not-supported':
    'The selected recognition language is not supported by this browser. Text conversation remains fully available.',
};

/**
 * Starts a Chrome-safe browser SpeechRecognition session with explicit `onStart` / `onAudioStart`
 * confirmation (so the UI never falsely displays "listening" before capture is live), safe
 * synchronous startup error handling, and clean stop/abort semantics.
 */
export function startSpeechRecognition(cb: RecognitionCallbacks): RecognitionSession | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) return null;

  const rec = new Ctor();
  rec.continuous = false;
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  rec.lang = 'en-US';

  let finalizedText = '';
  let latestInterimText = '';
  let closed = false;
  let hadError = false;
  let manualStopRequested = false;

  rec.onstart = () => {
    if (closed) return;
    cb.onStart?.();
  };

  rec.onaudiostart = () => {
    if (closed) return;
    cb.onAudioStart?.();
  };

  rec.onspeechstart = () => {
    if (closed) return;
    cb.onSpeechStart?.();
  };

  rec.onresult = (event) => {
    if (closed) return;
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
    latestInterimText = interim;
    const combined = `${finalizedText}${interim}`.trim();
    if (combined) {
      cb.onInterim(combined);
    }
  };

  rec.onerror = (event) => {
    if (closed) return;
    const code = event.error || 'unknown';
    if (code === 'aborted') {
      return;
    }
    hadError = true;
    closed = true;
    cb.onError(
      code,
      FRIENDLY_ERROR_MAP[code] ??
        `Speech recognition encountered an error (${code}). Text conversation remains fully available.`,
    );
  };

  rec.onend = () => {
    if (closed || hadError) return;
    closed = true;
    // Prefer finalized text; if user tapped Stop mid-utterance, preserve any buffered interim words
    const best = (finalizedText.trim() || (manualStopRequested ? latestInterimText.trim() : '')).trim();
    if (best) {
      cb.onFinal(best);
    }
    cb.onEnd();
  };

  try {
    rec.start();
  } catch (err) {
    closed = true;
    hadError = true;
    const errName = err instanceof Error ? err.name : 'StartError';
    const code =
      errName === 'NotAllowedError' || errName === 'SecurityError'
        ? 'not-allowed'
        : errName === 'InvalidStateError'
          ? 'invalid-state'
          : 'start-failed';
    cb.onError(
      code,
      FRIENDLY_ERROR_MAP[code] ??
        'Could not start browser speech recognition. Please tap the mic again or type your question below.',
    );
    return null;
  }

  return {
    stop: () => {
      manualStopRequested = true;
      try {
        rec.stop();
      } catch {
        // Ignore stop when already ended
      }
    },
    abort: () => {
      closed = true;
      try {
        rec.abort();
      } catch {
        // Ignore abort failure
      }
    },
  };
}
