import type { TimedViseme } from '../scene/avatar/neural-aura/speechArticulation';
import type { AssistantActionHint, BackendHealthInfo } from '../store/useExperienceStore';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

export interface HistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface StreamChatParams {
  message: string;
  history: HistoryTurn[];
  signal?: AbortSignal;
  onMeta?: (provider: string, fallback: boolean) => void;
  onToken: (token: string) => void;
  onAction?: (action: AssistantActionHint) => void;
}

export interface SynthesizedSpeechPayload {
  audioBuffer: ArrayBuffer;
  provider: string;
  voice: string;
  contentType: string;
  timingMode: 'word-viseme' | 'none';
  visemes: TimedViseme[];
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = window.atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function delayWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function isTransientWakeupStatus(status: number): boolean {
  return status === 502 || status === 503 || status === 504;
}

/**
 * Checks FastAPI `/api/health` (supporting both local Vite proxy and production `VITE_API_BASE_URL`)
 * without exposing any secrets. Also acts as a gentle cold-start warm-up ping on page mount.
 */
export async function fetchAssistantHealth(): Promise<BackendHealthInfo> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 30_000);
  try {
    const res = await fetch(apiUrl('/api/health'), {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        online: false,
        aiProvider: 'offline',
        aiFallback: false,
        ttsProvider: 'none',
        ttsVoice: '',
        knowledgeLoaded: false,
      };
    }
    const data = (await res.json()) as {
      status?: string;
      ai_provider_active?: string;
      ai_provider_fallback?: boolean;
      tts_provider_active?: string;
      tts_voice?: string;
      knowledge_loaded?: boolean;
    };
    return {
      online: data.status === 'ok',
      aiProvider: data.ai_provider_active ?? 'local_verified',
      aiFallback: Boolean(data.ai_provider_fallback),
      ttsProvider: data.tts_provider_active ?? 'none',
      ttsVoice: data.tts_voice ?? '',
      knowledgeLoaded: Boolean(data.knowledge_loaded),
    };
  } catch {
    return {
      online: false,
      aiProvider: 'offline',
      aiFallback: false,
      ttsProvider: 'none',
      ttsVoice: '',
      knowledgeLoaded: false,
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * Streams a grounded multi-turn response from FastAPI `POST /api/chat` over SSE.
 * Includes automatic single retry for Render free-tier cold-start wake-ups (502/503/504 or transient network drop),
 * clean AbortError interruption, empty response detection, and safe user-facing errors.
 */
export async function streamAssistantChat({
  message,
  history,
  signal,
  onMeta,
  onToken,
  onAction,
}: StreamChatParams): Promise<{ fullText: string; provider: string; fallback: boolean }> {
  let res: Response | null = null;
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      res = await fetch(apiUrl('/api/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({ message, history }),
        signal,
      });

      if (res.ok) break;

      if (attempt < maxAttempts && isTransientWakeupStatus(res.status)) {
        await delayWithAbort(2600, signal);
        continue;
      }

      if (res.status === 429) {
        throw new Error('Too many requests right now. Please wait a few seconds and try again.');
      }

      let detail = `Assistant API returned HTTP ${res.status}.`;
      try {
        const errJson = (await res.json()) as { detail?: string };
        if (errJson.detail) detail = errJson.detail;
      } catch {
        // Keep default sanitized status error
      }
      throw new Error(detail);
    } catch (err) {
      if (signal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
        throw err;
      }
      if (attempt < maxAttempts && err instanceof TypeError) {
        await delayWithAbort(2600, signal);
        continue;
      }
      throw err;
    }
  }

  if (!res || !res.body) {
    throw new Error('Assistant API did not return a readable stream.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let fullText = '';
  let activeProvider = res.headers.get('X-AI-Provider') ?? 'local_verified';
  let usedFallback = false;

  const processEventBlock = (block: string) => {
    const dataLines = block
      .split('\n')
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trim());
    if (dataLines.length === 0) return;

    const raw = dataLines.join('\n');
    let evt: {
      type?: string;
      content?: string;
      provider?: string;
      fallback?: boolean;
      action?: AssistantActionHint | null;
    };
    try {
      evt = JSON.parse(raw);
    } catch {
      return;
    }

    if (evt.provider) activeProvider = evt.provider;
    if (typeof evt.fallback === 'boolean') usedFallback = evt.fallback;

    if (evt.type === 'meta') {
      onMeta?.(activeProvider, usedFallback);
    } else if (evt.type === 'token' && evt.content) {
      fullText += evt.content;
      onToken(evt.content);
    } else if (evt.type === 'action' && evt.action) {
      onAction?.(evt.action);
    } else if (evt.type === 'error') {
      throw new Error(evt.content || 'The AI assistant returned an error.');
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const parts = buffer.split('\n\n');
    buffer = parts.pop() ?? '';
    for (const part of parts) {
      if (part.trim()) processEventBlock(part);
    }
  }

  if (buffer.trim()) {
    processEventBlock(buffer);
  }

  if (!fullText.trim()) {
    throw new Error('Received an empty response from the AI backend.');
  }

  return { fullText: fullText.trim(), provider: activeProvider, fallback: usedFallback };
}

/**
 * Fetches synthesized female voice audio PLUS real millisecond WordBoundary viseme timing
 * from FastAPI `POST /api/tts-timed` (falling back cleanly to `/api/tts` binary audio if needed).
 */
export async function synthesizeFemaleVoice(
  text: string,
  signal?: AbortSignal,
): Promise<SynthesizedSpeechPayload> {
  try {
    const timedRes = await fetch(apiUrl('/api/tts-timed'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal,
    });
    if (timedRes.ok) {
      const json = (await timedRes.json()) as {
        audio_base64: string;
        media_type: string;
        provider: string;
        voice: string;
        timing_mode: string;
        visemes?: TimedViseme[];
      };
      const audioBuffer = base64ToArrayBuffer(json.audio_base64);
      if (audioBuffer.byteLength >= 256) {
        const visemes = Array.isArray(json.visemes) ? json.visemes : [];
        return {
          audioBuffer,
          provider: json.provider || 'edge_tts',
          voice: json.voice || 'Female Neural',
          contentType: json.media_type || 'audio/mpeg',
          timingMode: json.timing_mode === 'word-viseme' && visemes.length > 0 ? 'word-viseme' : 'none',
          visemes,
        };
      }
    }
  } catch (err) {
    if (signal?.aborted) throw err;
    // Fall through cleanly to raw `/api/tts` binary endpoint
  }

  const res = await fetch(apiUrl('/api/tts'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal,
  });

  if (!res.ok) {
    throw new Error(`TTS service unavailable (HTTP ${res.status})`);
  }

  const audioBuffer = await res.arrayBuffer();
  if (audioBuffer.byteLength < 256) {
    throw new Error('TTS returned empty audio payload.');
  }

  return {
    audioBuffer,
    provider: res.headers.get('X-TTS-Provider') ?? 'edge_tts',
    voice: res.headers.get('X-TTS-Voice') ?? 'Female Neural',
    contentType: res.headers.get('Content-Type') ?? 'audio/mpeg',
    timingMode: 'none',
    visemes: [],
  };
}
