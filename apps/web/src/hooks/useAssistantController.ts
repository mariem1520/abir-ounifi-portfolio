import { useCallback, useEffect, useRef } from 'react';
import {
  fetchAssistantHealth,
  streamAssistantChat,
  synthesizeFemaleVoice,
  type HistoryTurn,
} from '../services/assistantApi';
import { audioSyncEngine, type MicMonitorHandle } from '../services/audioSyncEngine';
import { speechSyncChannel } from '../scene/avatar/neural-aura/speechArticulation';
import {
  isSpeechRecognitionSupported,
  startSpeechRecognition,
  type RecognitionSession,
} from '../services/speechRecognition';
import { useExperienceStore } from '../store/useExperienceStore';

function createMsgId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Central real-event AI Assistant controller connecting:
 * - FastAPI SSE multi-turn `/api/chat`
 * - FastAPI modular female voice `/api/tts` -> Web Audio API `AnalyserNode` (true live FFT sync!)
 * - Browser SpeechRecognition + live Web Audio microphone amplitude monitoring
 * - All 5 P4 visual states (`idle`, `listening`, `thinking`, `speaking`, `error`) driven by genuine events
 */
export function useAssistantController() {
  const chatAbortRef = useRef<AbortController | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const recSessionRef = useRef<RecognitionSession | null>(null);
  const micHandleRef = useRef<MicMonitorHandle | null>(null);
  const listeningActiveRef = useRef(false);
  const speechTriggeredSubmitRef = useRef(false);

  // Check FastAPI health cleanly on mount
  useEffect(() => {
    let active = true;
    fetchAssistantHealth().then((health) => {
      if (active) {
        useExperienceStore.getState().setBackendHealth(health);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const stopListeningInternal = useCallback((abortRecognition = false) => {
    listeningActiveRef.current = false;
    if (recSessionRef.current) {
      if (abortRecognition) recSessionRef.current.abort();
      else recSessionRef.current.stop();
      recSessionRef.current = null;
    }
    if (micHandleRef.current) {
      micHandleRef.current.stop();
      micHandleRef.current = null;
    }
    speechSyncChannel.pushMicRms(0);
    const store = useExperienceStore.getState();
    store.setInterimTranscript('');
    store.setAudioEnergy(0, 'none');
    if (store.micStatus === 'listening' || store.micStatus === 'requesting') {
      store.setMicStatus('idle');
    }
  }, []);

  const stopVoiceOutput = useCallback(() => {
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    audioSyncEngine.stopSpeech();
    speechSyncChannel.reset();
    const store = useExperienceStore.getState();
    store.setSpeakingMessageId(null);
    store.setAudioEnergy(0, 'none');
    store.setTtsSyncMode(store.soundEnabled ? 'idle' : 'muted');
    if (store.assistantState === 'speaking') {
      store.setAssistantState('idle');
    }
  }, []);

  const stopAllActivity = useCallback(() => {
    if (chatAbortRef.current) {
      chatAbortRef.current.abort();
      chatAbortRef.current = null;
    }
    stopListeningInternal(true);
    stopVoiceOutput();
    const store = useExperienceStore.getState();
    store.setIsStreaming(false);
    store.setAssistantState('idle');
  }, [stopListeningInternal, stopVoiceOutput]);

  // Cleanup cleanly on unmount
  useEffect(() => {
    return () => {
      stopAllActivity();
    };
  }, [stopAllActivity]);

  // If user mutes sound mid-speech, stop active audio immediately
  const soundEnabled = useExperienceStore((s) => s.soundEnabled);
  useEffect(() => {
    if (!soundEnabled) {
      stopVoiceOutput();
      useExperienceStore.getState().setTtsSyncMode('muted');
    } else if (useExperienceStore.getState().ttsSyncMode === 'muted') {
      useExperienceStore.getState().setTtsSyncMode('idle');
    }
  }, [soundEnabled, stopVoiceOutput]);

  /**
   * Speaks an assistant message using FastAPI `/api/tts` -> Web Audio API FFT sync,
   * automatically falling back to browser female speechSynthesis if backend TTS is unavailable.
   */
  const speakMessage = useCallback(
    async (messageId: string, text: string) => {
      const store = useExperienceStore.getState();
      if (!store.soundEnabled || !text.trim()) {
        store.setTtsSyncMode(store.soundEnabled ? 'idle' : 'muted');
        store.setAssistantState('idle');
        return;
      }

      stopVoiceOutput();
      const abort = new AbortController();
      ttsAbortRef.current = abort;

      try {
        const ttsPayload = await synthesizeFemaleVoice(text, abort.signal);
        if (abort.signal.aborted) return;

        const hasTimedVisemes =
          ttsPayload.timingMode === 'word-viseme' && ttsPayload.visemes.length > 0;
        const syncMode = hasTimedVisemes ? 'viseme-fft' : 'audio-fft';

        useExperienceStore.getState().updateMessage(messageId, {
          voiceMode: syncMode,
          voiceLabel: ttsPayload.voice,
        });

        let lastUiEnergyPush = 0;

        await audioSyncEngine.playAudioBufferWithFFT(ttsPayload.audioBuffer, {
          onStart: () => {
            speechSyncChannel.startLiveSpeech(ttsPayload.timingMode, ttsPayload.visemes);
            const st = useExperienceStore.getState();
            st.setSpeakingMessageId(messageId);
            st.setTtsSyncMode(syncMode);
            st.setAudioEnergy(0.08, 'live-audio');
            st.setAssistantState('speaking');
          },
          onFrame: (frame) => {
            // Full 60fps zero-re-render path for P4 organic viseme + 3-band spectral shaders
            speechSyncChannel.pushLiveAudioFrame(frame);
            // Throttled (~14Hz) Zustand update for preserved prototypes (P1/P2/P3/A1) & HUD telemetry
            const now = performance.now();
            if (now - lastUiEnergyPush >= 70) {
              lastUiEnergyPush = now;
              useExperienceStore
                .getState()
                .setAudioEnergy(frame.rms, frame.rms > 0.001 ? 'live-audio' : 'none');
            }
          },
          onEnd: () => {
            speechSyncChannel.reset();
            const st = useExperienceStore.getState();
            st.setSpeakingMessageId(null);
            st.setAudioEnergy(0, 'none');
            st.setTtsSyncMode('idle');
            if (st.assistantState === 'speaking') {
              st.setAssistantState('idle');
            }
          },
          onError: () => {
            speechSyncChannel.reset();
            const st = useExperienceStore.getState();
            st.setSpeakingMessageId(null);
            st.setAudioEnergy(0, 'none');
            st.setTtsSyncMode('unavailable');
            st.setAssistantState('idle');
          },
        });
      } catch (err) {
        if (abort.signal.aborted) return;
        // Graceful fallback to browser female speechSynthesis (explicitly tagged non-FFT fallback!)
        const startedFallback = audioSyncEngine.speakWithBrowserFemaleFallback(text, {
          onStart: (voiceName) => {
            speechSyncChannel.startFallbackSpeech();
            const st = useExperienceStore.getState();
            st.updateMessage(messageId, {
              voiceMode: 'browser-fallback',
              voiceLabel: voiceName,
            });
            st.setSpeakingMessageId(messageId);
            st.setTtsSyncMode('browser-fallback');
            // Explicitly do NOT claim live FFT or phoneme sync for browser speechSynthesis
            st.setAudioEnergy(0, 'none');
            st.setAssistantState('speaking');
          },
          onEnd: () => {
            speechSyncChannel.reset();
            const st = useExperienceStore.getState();
            st.setSpeakingMessageId(null);
            st.setAudioEnergy(0, 'none');
            st.setTtsSyncMode('idle');
            if (st.assistantState === 'speaking') {
              st.setAssistantState('idle');
            }
          },
          onError: () => {
            speechSyncChannel.reset();
            const st = useExperienceStore.getState();
            st.setSpeakingMessageId(null);
            st.setTtsSyncMode('unavailable');
            st.setAssistantState('idle');
          },
        });

        if (!startedFallback) {
          const st = useExperienceStore.getState();
          st.updateMessage(messageId, { voiceMode: 'text-only' });
          st.setTtsSyncMode('unavailable');
          st.setAssistantState('idle');
          console.warn('[AssistantTTS] Text-only fallback active:', err);
        }
      }
    },
    [stopVoiceOutput],
  );

  /**
   * Sends a real multi-turn question to FastAPI `POST /api/chat`, streams tokens progressively,
   * preserves conversation context, triggers real female voice playback with FFT sync, and
   * handles errors/interruptions gracefully.
   */
  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed) return;

      // Unlock Web Audio inside user gesture before async fetch
      audioSyncEngine.ensureContext().catch(() => {
        // Handled cleanly during playback if blocked
      });

      // Interrupt any previous stream, speech, or mic session cleanly
      if (chatAbortRef.current) {
        chatAbortRef.current.abort();
        chatAbortRef.current = null;
      }
      stopListeningInternal(true);
      stopVoiceOutput();

      const store = useExperienceStore.getState();
      const historySnapshot: HistoryTurn[] = store.messages
        .filter((m) => !m.error && m.content.trim().length > 0)
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.content }));

      const userMsgId = createMsgId('user');
      const assistantMsgId = createMsgId('asst');

      store.setLastError(null);
      store.setChatOpen(true);
      store.setMobilePanelOpen(true);
      store.addMessage({
        id: userMsgId,
        role: 'user',
        content: trimmed,
        timestamp: Date.now(),
      });
      store.addMessage({
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        streaming: true,
        timestamp: Date.now(),
      });
      store.setIsStreaming(true);
      store.setAssistantState('thinking');

      const abort = new AbortController();
      chatAbortRef.current = abort;

      try {
        const result = await streamAssistantChat({
          message: trimmed,
          history: historySnapshot,
          signal: abort.signal,
          onMeta: (provider, fallback) => {
            useExperienceStore.getState().updateMessage(assistantMsgId, { provider, fallback });
          },
          onToken: (token) => {
            useExperienceStore.getState().appendMessageToken(assistantMsgId, token);
          },
          onAction: (action) => {
            const current = useExperienceStore
              .getState()
              .messages.find((m) => m.id === assistantMsgId);
            const nextActions = [...(current?.actions ?? []), action];
            useExperienceStore.getState().updateMessage(assistantMsgId, { actions: nextActions });
          },
        });

        if (abort.signal.aborted) return;

        useExperienceStore.getState().updateMessage(assistantMsgId, {
          streaming: false,
          provider: result.provider,
          fallback: result.fallback,
          voiceMode: useExperienceStore.getState().soundEnabled ? undefined : 'text-only',
        });
        useExperienceStore.getState().setIsStreaming(false);

        // Refresh online health confirmation
        const currentHealth = useExperienceStore.getState().backendHealth;
        if (!currentHealth?.online) {
          fetchAssistantHealth().then((h) => useExperienceStore.getState().setBackendHealth(h));
        }

        // Speak response with live Web Audio FFT sync if sound is enabled
        if (useExperienceStore.getState().soundEnabled) {
          await speakMessage(assistantMsgId, result.fullText);
        } else {
          useExperienceStore.getState().setTtsSyncMode('muted');
          useExperienceStore.getState().setAssistantState('idle');
        }
      } catch (err) {
        if (abort.signal.aborted) {
          useExperienceStore.getState().updateMessage(assistantMsgId, {
            streaming: false,
            content:
              useExperienceStore.getState().messages.find((m) => m.id === assistantMsgId)?.content ||
              'Conversation interrupted.',
          });
          useExperienceStore.getState().setIsStreaming(false);
          return;
        }

        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'Unable to reach Abir’s AI backend. Please verify the FastAPI service is running and try again.';
        const friendly =
          msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('networkerror')
            ? 'Could not connect to the FastAPI AI backend (port 8000). Verify the backend server is running and click Retry.'
            : msg;

        const st = useExperienceStore.getState();
        st.updateMessage(assistantMsgId, {
          streaming: false,
          error: true,
          content: friendly,
          voiceMode: 'text-only',
        });
        st.setIsStreaming(false);
        st.setLastError(friendly);
        st.setAssistantState('error');
      } finally {
        if (chatAbortRef.current === abort) {
          chatAbortRef.current = null;
        }
      }
    },
    [speakMessage, stopListeningInternal, stopVoiceOutput],
  );

  /**
   * Starts/stops real microphone speech recognition + Web Audio live microphone RMS analysis
   * driving P4's `LISTENING` state in real time, with clear permission & unsupported fallback handling.
   */
  const toggleMicrophone = useCallback(async () => {
    const store = useExperienceStore.getState();

    // If currently listening, stop gracefully so SpeechRecognition finalizes any buffered speech
    if (listeningActiveRef.current || store.micStatus === 'listening') {
      stopListeningInternal(false);
      if (!speechTriggeredSubmitRef.current && useExperienceStore.getState().assistantState === 'listening') {
        useExperienceStore.getState().setAssistantState('idle');
      }
      return;
    }

    // Stop any running chat stream or TTS playback cleanly before listening
    if (chatAbortRef.current) {
      chatAbortRef.current.abort();
      chatAbortRef.current = null;
    }
    stopVoiceOutput();

    if (!isSpeechRecognitionSupported()) {
      const msg =
        'Voice speech recognition is not supported in this browser (try Chrome or Edge). Text conversation remains fully available.';
      store.setMicStatus('unsupported');
      store.setLastError(msg);
      store.setAssistantState('error');
      return;
    }

    store.setLastError(null);
    store.setMicStatus('requesting');
    speechTriggeredSubmitRef.current = false;

    try {
      // Request real microphone access and bind Web Audio API AnalyserNode for live mic amplitude!
      let lastMicUiPush = 0;
      const micHandle = await audioSyncEngine.startMicMonitor((rms) => {
        if (listeningActiveRef.current) {
          speechSyncChannel.pushMicRms(rms);
          const now = performance.now();
          if (now - lastMicUiPush >= 60) {
            lastMicUiPush = now;
            useExperienceStore.getState().setAudioEnergy(rms, rms > 0.001 ? 'live-audio' : 'none');
          }
        }
      });
      micHandleRef.current = micHandle;

      listeningActiveRef.current = true;
      useExperienceStore.getState().setMicStatus('listening');
      useExperienceStore.getState().setAssistantState('listening');
      useExperienceStore.getState().setChatOpen(true);

      const session = startSpeechRecognition({
        onInterim: (transcript) => {
          useExperienceStore.getState().setInterimTranscript(transcript);
        },
        onFinal: (finalTranscript) => {
          speechTriggeredSubmitRef.current = true;
          stopListeningInternal(false);
          void sendMessage(finalTranscript);
        },
        onError: (code, friendlyMessage) => {
          stopListeningInternal(true);
          const st = useExperienceStore.getState();
          if (code === 'not-allowed' || code === 'service-not-allowed') {
            st.setMicStatus('denied');
          } else {
            st.setMicStatus('error');
          }
          st.setLastError(friendlyMessage);
          st.setAssistantState('error');
        },
        onEnd: () => {
          if (listeningActiveRef.current) {
            stopListeningInternal(false);
            if (!speechTriggeredSubmitRef.current && useExperienceStore.getState().assistantState === 'listening') {
              useExperienceStore.getState().setAssistantState('idle');
            }
          }
        },
      });

      if (!session) {
        stopListeningInternal(true);
        useExperienceStore.getState().setMicStatus('unsupported');
        useExperienceStore.getState().setLastError('Speech recognition could not be initialized. Use text input below.');
        useExperienceStore.getState().setAssistantState('error');
        return;
      }

      recSessionRef.current = session;
    } catch (err) {
      stopListeningInternal(true);
      const errName = err instanceof Error ? err.name : '';
      const errCode = (err as { code?: string } | null)?.code ?? '';
      const st = useExperienceStore.getState();

      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        st.setMicStatus('denied');
        st.setLastError(
          'Microphone permission was denied. Enable microphone access in browser settings or continue using text chat.',
        );
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        st.setMicStatus('error');
        st.setLastError('No microphone device was found. You can continue chatting by text.');
      } else if (errCode === 'unsupported') {
        st.setMicStatus('unsupported');
        st.setLastError('Microphone audio capture is unsupported in this browser. Text chat remains fully functional.');
      } else {
        st.setMicStatus('error');
        st.setLastError('Unable to access microphone right now. Text chat remains fully functional.');
      }
      st.setAssistantState('error');
    }
  }, [sendMessage, stopListeningInternal, stopVoiceOutput]);

  return {
    sendMessage,
    speakMessage,
    stopVoiceOutput,
    stopAllActivity,
    toggleMicrophone,
  };
}
