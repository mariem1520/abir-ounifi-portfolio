/**
 * Real-Time Web Audio API Amplitude & Female Voice Playback Engine.
 *
 * Strictly separates:
 * - REAL audio analysis via Web Audio API `AnalyserNode` (live RMS amplitude from decoded
 *   `/api/tts` speech audio OR live microphone `MediaStream`) -> reports `live-audio`.
 * - Browser `speechSynthesis` fallback (when backend TTS is unavailable) -> NEVER claims
 *   live FFT sync; reports `browser-fallback`.
 */

type AudioContextCtor = typeof AudioContext;

function getAudioContextClass(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function computeNormalizedRms(analyser: AnalyserNode, samples: Uint8Array<ArrayBuffer>): number {
  analyser.getByteTimeDomainData(samples);
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    const centered = (samples[i] - 128) / 128;
    sumSq += centered * centered;
  }
  const rms = Math.sqrt(sumSq / samples.length);
  // Scale typical speech/mic RMS (~0.02..0.28) cleanly into responsive 0..1 visual energy
  return Math.min(1, Math.max(0, (rms - 0.008) * 4.2));
}

export interface SpeechPlaybackCallbacks {
  onStart: () => void;
  onEnergy: (rms: number) => void;
  onEnd: () => void;
  onError: (err: Error) => void;
}

export interface MicMonitorHandle {
  stop: () => void;
}

class AudioSyncEngine {
  private ctx: AudioContext | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private speechRafId: number | null = null;
  private micRafId: number | null = null;
  private micStream: MediaStream | null = null;
  private micSourceNode: MediaStreamAudioSourceNode | null = null;
  private smoothedSpeechEnergy = 0;
  private smoothedMicEnergy = 0;

  /** Must be called inside a user interaction (click/submit/mic) to unlock Web Audio cleanly. */
  public async ensureContext(): Promise<AudioContext> {
    const Ctor = getAudioContextClass();
    if (!Ctor) throw new Error('Web Audio API is not supported in this browser.');
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    return this.ctx;
  }

  /** Stops any active Web Audio TTS playback or browser SpeechSynthesis cleanly. */
  public stopSpeech(): void {
    if (this.speechRafId !== null) {
      cancelAnimationFrame(this.speechRafId);
      this.speechRafId = null;
    }
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // Ignore already stopped source
      }
      this.activeSource = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel failure
      }
    }
    this.smoothedSpeechEnergy = 0;
  }

  /**
   * Decodes real MP3/WAV audio from `/api/tts` and plays it through Web Audio `AnalyserNode`,
   * emitting true real-time RMS energy (`0..1`) every animation frame.
   */
  public async playAudioBufferWithFFT(
    rawBuffer: ArrayBuffer,
    cb: SpeechPlaybackCallbacks,
  ): Promise<void> {
    this.stopSpeech();
    try {
      const ctx = await this.ensureContext();
      const decoded = await ctx.decodeAudioData(rawBuffer.slice(0));

      const source = ctx.createBufferSource();
      source.buffer = decoded;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.72;

      const gain = ctx.createGain();
      gain.gain.value = 1.0;

      source.connect(analyser);
      analyser.connect(gain);
      gain.connect(ctx.destination);

      this.activeSource = source;
      const sampleBuf = new Uint8Array(new ArrayBuffer(analyser.fftSize));

      const tick = () => {
        if (!this.activeSource) return;
        const rawRms = computeNormalizedRms(analyser, sampleBuf);
        this.smoothedSpeechEnergy = this.smoothedSpeechEnergy * 0.55 + rawRms * 0.45;
        cb.onEnergy(this.smoothedSpeechEnergy);
        this.speechRafId = requestAnimationFrame(tick);
      };

      source.onended = () => {
        if (this.activeSource === source) {
          this.activeSource = null;
        }
        if (this.speechRafId !== null) {
          cancelAnimationFrame(this.speechRafId);
          this.speechRafId = null;
        }
        this.smoothedSpeechEnergy = 0;
        cb.onEnergy(0);
        cb.onEnd();
      };

      cb.onStart();
      source.start(0);
      this.speechRafId = requestAnimationFrame(tick);
    } catch (err) {
      this.stopSpeech();
      cb.onError(err instanceof Error ? err : new Error('Failed to play synthesized audio.'));
    }
  }

  /**
   * Fallback browser SpeechSynthesis (ONLY when backend `/api/tts` is unavailable).
   * Selects the most natural English female voice installed locally.
   */
  public speakWithBrowserFemaleFallback(
    text: string,
    cb: { onStart: (voiceName: string) => void; onEnd: () => void; onError: (msg: string) => void },
  ): boolean {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }
    this.stopSpeech();

    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    const preferredPatterns = [
      /aria/i,
      /jenny/i,
      /sonia/i,
      /zira/i,
      /samantha/i,
      /victoria/i,
      /karen/i,
      /female/i,
      /google us english/i,
      /natural/i,
    ];

    let chosen: SpeechSynthesisVoice | undefined;
    for (const pat of preferredPatterns) {
      chosen = voices.find((v) => v.lang.toLowerCase().startsWith('en') && pat.test(v.name));
      if (chosen) break;
    }
    if (!chosen) {
      chosen = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    }

    const utterance = new SpeechSynthesisUtterance(text);
    if (chosen) utterance.voice = chosen;
    utterance.lang = chosen?.lang || 'en-US';
    utterance.rate = 1.02;
    utterance.pitch = 1.06;

    utterance.onstart = () => cb.onStart(chosen?.name || 'Browser Voice');
    utterance.onend = () => cb.onEnd();
    utterance.onerror = (ev) => {
      if (ev.error === 'interrupted' || ev.error === 'canceled') {
        cb.onEnd();
      } else {
        cb.onError(`Browser speech fallback failed (${ev.error}).`);
      }
    };

    synth.speak(utterance);
    return true;
  }

  /** Stops active microphone stream & releases hardware tracks cleanly. */
  public stopMicMonitor(): void {
    if (this.micRafId !== null) {
      cancelAnimationFrame(this.micRafId);
      this.micRafId = null;
    }
    if (this.micSourceNode) {
      try {
        this.micSourceNode.disconnect();
      } catch {
        // Ignore
      }
      this.micSourceNode = null;
    }
    if (this.micStream) {
      for (const track of this.micStream.getTracks()) {
        track.stop();
      }
      this.micStream = null;
    }
    this.smoothedMicEnergy = 0;
  }

  /**
   * Captures real microphone audio via Web Audio API `AnalyserNode` and streams
   * live RMS amplitude (`0..1`) during LISTENING.
   */
  public async startMicMonitor(onEnergy: (rms: number) => void): Promise<MicMonitorHandle> {
    this.stopMicMonitor();
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      throw Object.assign(new Error('Microphone access is not supported in this browser.'), {
        code: 'unsupported',
      });
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    const ctx = await this.ensureContext();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.68;
    source.connect(analyser);

    this.micStream = stream;
    this.micSourceNode = source;
    const sampleBuf = new Uint8Array(new ArrayBuffer(analyser.fftSize));

    const tick = () => {
      if (!this.micStream) return;
      const rawRms = computeNormalizedRms(analyser, sampleBuf);
      this.smoothedMicEnergy = this.smoothedMicEnergy * 0.5 + rawRms * 0.5;
      onEnergy(this.smoothedMicEnergy);
      this.micRafId = requestAnimationFrame(tick);
    };
    this.micRafId = requestAnimationFrame(tick);

    return {
      stop: () => {
        this.stopMicMonitor();
        onEnergy(0);
      },
    };
  }
}

export const audioSyncEngine = new AudioSyncEngine();
