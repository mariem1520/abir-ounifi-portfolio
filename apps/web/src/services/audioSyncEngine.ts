import type { LiveAudioFrame } from '../scene/avatar/neural-aura/speechArticulation';

/**
 * Real-Time Web Audio API Amplitude, 3-Band Spectral FFT & Female Voice Playback Engine.
 *
 * Strictly separates:
 * - REAL audio analysis via Web Audio API `AnalyserNode` (`getByteTimeDomainData` RMS +
 *   `getByteFrequencyData` Low 150-850Hz / Mid 850-2500Hz / High 2500-7500Hz + exact
 *   `AudioContext.currentTime` millisecond clock) -> reports `live-audio`.
 * - Browser `speechSynthesis` fallback (when backend TTS is unavailable) -> NEVER claims
 *   live FFT or phoneme sync; reports `browser-fallback`.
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
  return Math.min(1, Math.max(0, (rms - 0.008) * 4.3));
}

function bandAverage(
  freqData: Uint8Array<ArrayBuffer>,
  sampleRate: number,
  fftSize: number,
  minHz: number,
  maxHz: number,
): number {
  const binHz = sampleRate / fftSize;
  const startBin = Math.max(1, Math.floor(minHz / binHz));
  const endBin = Math.min(freqData.length - 1, Math.ceil(maxHz / binHz));
  if (endBin <= startBin) return 0;
  let sum = 0;
  for (let i = startBin; i <= endBin; i++) {
    sum += freqData[i];
  }
  return Math.min(1, sum / ((endBin - startBin + 1) * 190));
}

export interface SpeechPlaybackCallbacks {
  onStart: () => void;
  onFrame: (frame: LiveAudioFrame) => void;
  onEnd: () => void;
  onError: (err: Error) => void;
}

export type MicPermissionState = 'granted' | 'denied' | 'prompt' | 'unknown';

/**
 * Safely queries Chrome/browser microphone permission state without triggering a prompt.
 */
export async function queryMicPermissionState(): Promise<MicPermissionState> {
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
    return 'unknown';
  }
  try {
    const status = await navigator.permissions.query({
      name: 'microphone' as PermissionName,
    });
    if (status.state === 'granted' || status.state === 'denied' || status.state === 'prompt') {
      return status.state;
    }
    return 'unknown';
  } catch {
    return 'unknown';
  }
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
  private micAnalyserNode: AnalyserNode | null = null;
  private smoothRms = 0;
  private smoothLow = 0;
  private smoothMid = 0;
  private smoothHigh = 0;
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
    this.smoothRms = 0;
    this.smoothLow = 0;
    this.smoothMid = 0;
    this.smoothHigh = 0;
  }

  /**
   * Decodes real MP3/WAV audio from `/api/tts-timed` or `/api/tts`, plays it through
   * Web Audio `AnalyserNode`, and streams true RMS + 3-band spectral FFT + exact playback
   * clock (`elapsedMs`) on every animation frame.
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
      analyser.smoothingTimeConstant = 0.66;

      const gain = ctx.createGain();
      gain.gain.value = 1.0;

      source.connect(analyser);
      analyser.connect(gain);
      gain.connect(ctx.destination);

      this.activeSource = source;
      const timeBuf = new Uint8Array(new ArrayBuffer(analyser.fftSize));
      const freqBuf = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      const startedAt = ctx.currentTime;

      const tick = () => {
        if (!this.activeSource) return;
        const rawRms = computeNormalizedRms(analyser, timeBuf);
        analyser.getByteFrequencyData(freqBuf);
        const rawLow = bandAverage(freqBuf, ctx.sampleRate, analyser.fftSize, 150, 850);
        const rawMid = bandAverage(freqBuf, ctx.sampleRate, analyser.fftSize, 850, 2500);
        const rawHigh = bandAverage(freqBuf, ctx.sampleRate, analyser.fftSize, 2500, 7500);

        this.smoothRms = this.smoothRms * 0.52 + rawRms * 0.48;
        this.smoothLow = this.smoothLow * 0.52 + rawLow * 0.48;
        this.smoothMid = this.smoothMid * 0.52 + rawMid * 0.48;
        this.smoothHigh = this.smoothHigh * 0.52 + rawHigh * 0.48;

        cb.onFrame({
          rms: this.smoothRms,
          low: this.smoothLow,
          mid: this.smoothMid,
          high: this.smoothHigh,
          elapsedMs: Math.max(0, (ctx.currentTime - startedAt) * 1000),
        });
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
        this.smoothRms = 0;
        this.smoothLow = 0;
        this.smoothMid = 0;
        this.smoothHigh = 0;
        cb.onFrame({ rms: 0, low: 0, mid: 0, high: 0, elapsedMs: 0 });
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
   * Fallback browser SpeechSynthesis (ONLY when backend TTS is unavailable).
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
    if (this.micAnalyserNode) {
      try {
        this.micAnalyserNode.disconnect();
      } catch {
        // Ignore
      }
      this.micAnalyserNode = null;
    }
    if (this.micStream) {
      for (const track of this.micStream.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore track stop failure
        }
      }
      this.micStream = null;
    }
    this.smoothedMicEnergy = 0;
  }

  /**
   * Captures real microphone audio via Web Audio API `AnalyserNode` and streams
   * live RMS amplitude (`0..1`) during LISTENING, with secure-context checks and
   * progressive constraint fallback for Windows/Bluetooth/USB microphones.
   */
  public async startMicMonitor(onEnergy: (rms: number) => void): Promise<MicMonitorHandle> {
    this.stopMicMonitor();

    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      throw Object.assign(
        new Error('Microphone access requires HTTPS or http://localhost (secure context).'),
        { code: 'insecure-context' },
      );
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      throw Object.assign(new Error('Microphone audio capture is not supported in this browser.'), {
        code: 'unsupported',
      });
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      // Fallback to unconstrained `{ audio: true }` for drivers/headsets that reject audio constraints
      if (name === 'OverconstrainedError' || name === 'TypeError' || name === 'ConstraintNotSatisfiedError') {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } else {
        throw err;
      }
    }

    try {
      const ctx = await this.ensureContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.68;
      source.connect(analyser);

      this.micStream = stream;
      this.micSourceNode = source;
      this.micAnalyserNode = analyser;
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
    } catch (err) {
      // Ensure hardware microphone indicator dot is immediately released on AudioContext failure
      for (const track of stream.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore
        }
      }
      this.stopMicMonitor();
      throw err;
    }
  }
}

export const audioSyncEngine = new AudioSyncEngine();
