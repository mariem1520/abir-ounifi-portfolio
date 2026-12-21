import type { AssistantActionHint, BackendHealthInfo } from '../store/useExperienceStore';
import type { VisemeKeyframe } from '../scene/avatar/neural-aura/speechArticulation';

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
  timingSource: 'edge_word_boundary' | 'audio_fft_only';
  visemes: VisemeKeyframe[];
}

/**
 * Checks FastAPI `/api/health` (proxied cleanly by Vite in dev) without exposing any secrets.
 */
export async function fetchAssistantHealth(): Promise<BackendHealthInfo> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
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
  }
}

/**
 * Streams a real multi-turn grounded response from FastAPI `POST /api/chat` over SSE.
 * Handles chunk boundary splits, AbortError interruption, empty response detection, and backend errors.
 */
export async function streamAssistantChat({
  message,
  history,
  signal,
  onMeta,
  onToken,
  onAction,
}: StreamChatParams): Promise<{ fullText: string; provider: string; fallback: boolean }> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, history }),
    signal,
  });

  if (!res.ok) {
    let detail = `Assistant API returned HTTP ${res.status}.`;
    try {
      const errJson = (await res.json()) as { detail?: string };
      if (errJson.detail) detail = errJson.detail;
    } catch {
      // Keep default status error
    }
    throw new Error(detail);
  }

  if (!res.body) {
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

function decodeBase64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = window.atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(new ArrayBuffer(len));
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Fetches real synthesized female voice audio + word-boundary derived viseme timeline
 * from FastAPI `POST /api/tts/rich`, falling back transparently to raw `POST /api/tts`.
 */
export async function synthesizeFemaleVoice(
  text: string,
  signal?: AbortSignal,
): Promise<SynthesizedSpeechPayload> {
  // Primary path: rich TTS returning audio + honest timing_source + WordBoundary visemes
  try {
    const richRes = await fetch('/api/tts/rich', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal,
    });
    if (richRes.ok) {
      const json = (await richRes.json()) as {
        audio_base64: string;
        media_type?: string;
        provider?: string;
        voice?: string;
        timing_source?: string;
        visemes?: VisemeKeyframe[];
      };
      const audioBuffer = decodeBase64ToArrayBuffer(json.audio_base64);
      if (audioBuffer.byteLength >= 256) {
        return {
          audioBuffer,
          provider: json.provider ?? 'edge_tts',
          voice: json.voice ?? 'Female Neural',
          contentType: json.media_type ?? 'audio/mpeg',
          timingSource:
            json.timing_source === 'edge_word_boundary' && Array.isArray(json.visemes) && json.visemes.length > 0
              ? 'edge_word_boundary'
              : 'audio_fft_only',
          visemes: Array.isArray(json.visemes) ? json.visemes : [],
        };
      }
    }
  } catch (err) {
    if (signal?.aborted) throw err;
    // Fall through cleanly to raw `/api/tts`
  }

  const res = await fetch('/api/tts', {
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
    timingSource: 'audio_fft_only',
    visemes: [],
  };
}
