/**
 * Real-Time Web Audio API Amplitude & 3-Band Spectral FFT Playback Engine.
 *
 * Strictly separates:
 * - REAL Web Audio API `AnalyserNode` (time-domain RMS + 3 real frequency bands:
 *   low 85–420 Hz, mid 420–2200 Hz, high 2200–7500 Hz + exact hardware playback clock)
 * - Browser `speechSynthesis` fallback (when backend TTS is unavailable) — NEVER claims
 *   live FFT or phoneme sync.
 */

type AudioContextCtor = typeof AudioContext;

function getAudioContextClass(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

export interface AudioSpectralSample {
  elapsedMs: number;
  rms: number;
  lowBand: number;
  midBand: number;
  highBand: number;
}

function computeNormalizedRms(analyser: AnalyserNode, timeBuf: Uint8Array<ArrayBuffer>): number {
  analyser.getByteTimeDomainData(timeBuf);
  let sumSq = 0;
  for (let i = 0; i < timeBuf.length; i++) {
    const centered = (timeBuf[i] - 128) / 128;
    sumSq += centered * centered;
  }
  const rms = Math.sqrt(sumSq / timeBuf.length);
  return Math.min(1, Math.max(0, (rms - 0.007) * 4.3));
}

function computeSpectralBands(
  analyser: AnalyserNode,
  freqBuf: Uint8Array<ArrayBuffer>,
  sampleRate: number,
): { lowBand: number; midBand: number; highBand: number } {
  analyser.getByteFrequencyData(freqBuf);
  const binHz = sampleRate / analyser.fftSize;

  const avgRange = (hzStart: number, hzEnd: number): number => {
    const b0 = Math.max(1, Math.floor(hzStart / binHz));
    const b1 = Math.min(freqBuf.length - 1, Math.ceil(hzEnd / binHz));
    if (b1 <= b0) return 0;
    let total = 0;
    for (let i = b0; i <= b1; i++) total += freqBuf[i];
    return Math.min(1, total / ((b1 - b0 + 1) * 195));
  };

  return {
    lowBand: avgRange(85, 420),
    midBand: avgRange(420, 2200),
    highBand: avgRange(2200, 7500),
  };
}

export interface SpeechPlaybackCallbacks {
  onStart: () => void;
  onSample: (sample: AudioSpectralSample) => void;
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
  private smoothRms = 0;
  private smoothLow = 0;
  private smoothMid = 0;
  private smoothHigh = 0;
  private smoothMicRms = 0;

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
   * Decodes real MP3/WAV audio from `/api/tts/rich` (or `/api/tts`) and streams live RMS +
   * 3-band spectral FFT energy synchronized to the hardware `AudioContext` clock.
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
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.68;

      const gain = ctx.createGain();
      gain.gain.value = 1.0;

      source.connect(analyser);
      analyser.connect(gain);
      gain.connect(ctx.destination);

      this.activeSource = source;
      const timeBuf = new Uint8Array(new ArrayBuffer(analyser.fftSize));
      const freqBuf = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      const startCtxTime = ctx.currentTime;

      const tick = () => {
        if (!this.activeSource) return;
        const elapsedMs = Math.max(0, (ctx.currentTime - startCtxTime) * 1000);
        const rms = computeNormalizedRms(analyser, timeBuf);
        const bands = computeSpectralBands(analyser, freqBuf, ctx.sampleRate);

        this.smoothRms = this.smoothRms * 0.48 + rms * 0.52;
        this.smoothLow = this.smoothLow * 0.50 + bands.lowBand * 0.50;
        this.smoothMid = this.smoothMid * 0.50 + bands.midBand * 0.50;
        this.smoothHigh = this.smoothHigh * 0.44 + bands.highBand * 0.56;

        cb.onSample({
          elapsedMs,
          rms: this.smoothRms,
          lowBand: this.smoothLow,
          midBand: this.smoothMid,
          highBand: this.smoothHigh,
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
        cb.onSample({ elapsedMs: 0, rms: 0, lowBand: 0, midBand: 0, highBand: 0 });
        cb.onEnd();
      };

      cb.onStart();
      source.start(startCtxTime);
      this.speechRafId = requestAnimationFrame(tick);
    } catch (err) {
      this.stopSpeech();
      cb.onError(err instanceof Error ? err : new Error('Failed to play synthesized audio.'));
    }
  }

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
    this.smoothMicRms = 0;
  }

  public async startMicMonitor(onSample: (sample: AudioSpectralSample) => void): Promise<MicMonitorHandle> {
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
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.68;
    source.connect(analyser);

    this.micStream = stream;
    this.micSourceNode = source;
    const timeBuf = new Uint8Array(new ArrayBuffer(analyser.fftSize));
    const freqBuf = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    const startTime = ctx.currentTime;

    const tick = () => {
      if (!this.micStream) return;
      const rms = computeNormalizedRms(analyser, timeBuf);
      const bands = computeSpectralBands(analyser, freqBuf, ctx.sampleRate);
      this.smoothMicRms = this.smoothMicRms * 0.5 + rms * 0.5;
      onSample({
        elapsedMs: (ctx.currentTime - startTime) * 1000,
        rms: this.smoothMicRms,
        lowBand: bands.lowBand,
        midBand: bands.midBand,
        highBand: bands.highBand,
      });
      this.micRafId = requestAnimationFrame(tick);
    };
    this.micRafId = requestAnimationFrame(tick);

    return {
      stop: () => {
        this.stopMicMonitor();
        onSample({ elapsedMs: 0, rms: 0, lowBand: 0, midBand: 0, highBand: 0 });
      },
    };
  }
}

export const audioSyncEngine = new AudioSyncEngine();
