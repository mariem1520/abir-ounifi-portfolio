import { useCallback, useEffect, useRef } from 'react';
import {
  fetchAssistantHealth,
  streamAssistantChat,
  synthesizeFemaleVoice,
  type HistoryTurn,
} from '../services/assistantApi';
import {
  audioSyncEngine,
  queryMicPermissionState,
  type MicMonitorHandle,
} from '../services/audioSyncEngine';
import { speechSyncChannel } from '../scene/avatar/neural-aura/speechArticulation';
import { neuralAuraAnimator } from '../scene/avatar/neural-aura/neuralAuraAnimator';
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
  const micAttemptIdRef = useRef(0);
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
    micAttemptIdRef.current += 1;
    listeningActiveRef.current = false;
    if (recSessionRef.current) {
      const session = recSessionRef.current;
      recSessionRef.current = null;
      if (abortRecognition) session.abort();
      else session.stop();
    }
    if (micHandleRef.current) {
      const handle = micHandleRef.current;
      micHandleRef.current = null;
      handle.stop();
    } else {
      audioSyncEngine.stopMicMonitor();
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
    neuralAuraAnimator.notifySpeechInterrupted();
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
        const isLocalHost =
          typeof window !== 'undefined' &&
          (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
        const friendly =
          msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('networkerror')
            ? isLocalHost
              ? 'Could not connect to the local FastAPI AI backend (port 8000). Verify the backend server is running and click Retry.'
              : 'The AI assistant backend is waking up from sleep or temporarily unreachable. Please wait a few seconds and click Retry.'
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
   * Starts/stops Chrome-compatible SpeechRecognition + non-contending Web Audio live mic RMS.
   *
   * Key Chrome fixes (Milestone C6):
   * - Verifies secure context (HTTPS / localhost) and Chrome permission state cleanly.
   * - Never marks UI as `LISTENING` until `SpeechRecognition` actually emits `onStart` / `onAudioStart`.
   * - Starts `SpeechRecognition` first inside the user gesture to avoid Windows WASAPI exclusive-mode
   *   contention with `getUserMedia()`, then attaches optional live RMS analysis non-blockingly—and
   *   auto-retries standalone SpeechRecognition once if `audio-capture` contention ever occurs.
   * - Handles `no-speech` cleanly without trapping the avatar in red `ERROR`.
   */
  const toggleMicrophone = useCallback(async () => {
    const store = useExperienceStore.getState();

    // If currently requesting or listening, stop cleanly (finalizing buffered speech if active)
    if (
      listeningActiveRef.current ||
      store.micStatus === 'listening' ||
      store.micStatus === 'requesting'
    ) {
      const wasRequesting = store.micStatus === 'requesting';
      stopListeningInternal(wasRequesting);
      if (
        !speechTriggeredSubmitRef.current &&
        useExperienceStore.getState().assistantState === 'listening'
      ) {
        useExperienceStore.getState().setAssistantState('idle');
      }
      return;
    }

    // Unlock Web Audio synchronously inside user gesture before any await
    audioSyncEngine.ensureContext().catch(() => {
      // Handled gracefully if autoplay/audio context is blocked
    });

    // Interrupt any running chat stream or TTS playback cleanly before listening
    if (chatAbortRef.current) {
      chatAbortRef.current.abort();
      chatAbortRef.current = null;
    }
    stopVoiceOutput();

    // 1. Explicit secure-context check (HTTPS or localhost required by Chrome for mic & STT)
    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      const msg =
        'Microphone access requires HTTPS or http://localhost. Text conversation remains fully available below.';
      store.setMicStatus('unsupported');
      store.setLastError(msg);
      return;
    }

    // 2. SpeechRecognition browser capability check (graceful text fallback, no false listening state)
    if (!isSpeechRecognitionSupported()) {
      const msg =
        'Voice speech recognition is not supported in this browser (use Google Chrome or Edge). Text conversation remains fully available below.';
      store.setMicStatus('unsupported');
      store.setLastError(msg);
      return;
    }

    // 3. Fast pre-check of Chrome permission state (without locking hardware)
    const permState = await queryMicPermissionState();
    if (permState === 'denied') {
      store.setMicStatus('denied');
      store.setLastError(
        'Microphone permission is blocked in Chrome. Click the tune/lock icon left of the address bar, allow Microphone, then tap the mic again—or continue by text.',
      );
      return;
    }

    store.setLastError(null);
    store.setInterimTranscript('');
    store.setMicStatus('requesting');
    store.setChatOpen(true);
    store.setMobilePanelOpen(true);
    speechTriggeredSubmitRef.current = false;

    const launchRecognition = (attachMicMonitor: boolean, allowStandaloneRetry: boolean) => {
      const attemptId = ++micAttemptIdRef.current;

      const confirmLiveListening = () => {
        if (micAttemptIdRef.current !== attemptId) return;
        if (!listeningActiveRef.current) {
          listeningActiveRef.current = true;
          const st = useExperienceStore.getState();
          st.setMicStatus('listening');
          st.setAssistantState('listening');
        }
      };

      const startOptionalMicMonitor = () => {
        if (!attachMicMonitor || micHandleRef.current || micAttemptIdRef.current !== attemptId) {
          return;
        }
        let lastMicUiPush = 0;
        void audioSyncEngine
          .startMicMonitor((rms) => {
            if (listeningActiveRef.current && micAttemptIdRef.current === attemptId) {
              speechSyncChannel.pushMicRms(rms);
              const now = performance.now();
              if (now - lastMicUiPush >= 60) {
                lastMicUiPush = now;
                useExperienceStore
                  .getState()
                  .setAudioEnergy(rms, rms > 0.001 ? 'live-audio' : 'none');
              }
            }
          })
          .then((handle) => {
            if (!listeningActiveRef.current || micAttemptIdRef.current !== attemptId) {
              handle.stop();
              return;
            }
            micHandleRef.current = handle;
          })
          .catch(() => {
            // Non-fatal: SpeechRecognition continues uninterrupted even if dual audio stream is busy
          });
      };

      const session = startSpeechRecognition({
        onStart: () => {
          confirmLiveListening();
        },
        onAudioStart: () => {
          confirmLiveListening();
          startOptionalMicMonitor();
        },
        onInterim: (transcript) => {
          if (micAttemptIdRef.current !== attemptId) return;
          confirmLiveListening();
          useExperienceStore.getState().setInterimTranscript(transcript);
        },
        onFinal: (finalTranscript) => {
          if (micAttemptIdRef.current !== attemptId) return;
          speechTriggeredSubmitRef.current = true;
          stopListeningInternal(false);
          void sendMessage(finalTranscript);
        },
        onError: (code, friendlyMessage) => {
          if (micAttemptIdRef.current !== attemptId) return;

          // If Windows WASAPI audio device contention occurred while mic monitor was open,
          // release monitor and perform 1 clean retry of SpeechRecognition standalone.
          if (code === 'audio-capture' && allowStandaloneRetry && micHandleRef.current) {
            stopListeningInternal(true);
            useExperienceStore.getState().setMicStatus('requesting');
            launchRecognition(false, false);
            return;
          }

          stopListeningInternal(true);
          const st = useExperienceStore.getState();

          // `no-speech` is a normal quiet timeout, not a hardware crash: return gracefully to IDLE
          if (code === 'no-speech') {
            st.setMicStatus('idle');
            st.setLastError(friendlyMessage);
            if (st.assistantState === 'listening') {
              st.setAssistantState('idle');
            }
            return;
          }

          if (code === 'not-allowed' || code === 'service-not-allowed') {
            st.setMicStatus('denied');
          } else {
            st.setMicStatus('error');
          }
          st.setLastError(friendlyMessage);
          st.setAssistantState('error');
        },
        onEnd: () => {
          if (micAttemptIdRef.current !== attemptId) return;
          stopListeningInternal(false);
          const st = useExperienceStore.getState();
          if (!speechTriggeredSubmitRef.current && st.assistantState === 'listening') {
            st.setAssistantState('idle');
          }
        },
      });

      if (!session) {
        if (micAttemptIdRef.current === attemptId) {
          const st = useExperienceStore.getState();
          if (st.micStatus === 'requesting') {
            st.setMicStatus('error');
            if (!st.lastError) {
              st.setLastError(
                'Speech recognition could not be initialized. Please use text input below.',
              );
            }
          }
        }
        return;
      }

      recSessionRef.current = session;
    };

    launchRecognition(true, true);
  }, [sendMessage, stopListeningInternal, stopVoiceOutput]);

  return {
    sendMessage,
    speakMessage,
    stopVoiceOutput,
    stopAllActivity,
    toggleMicrophone,
  };
}
