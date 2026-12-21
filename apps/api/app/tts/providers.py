import asyncio
import os
import re
import subprocess
import sys
import tempfile
import edge_tts
import httpx
from app.providers.base import TTSProvider, TTSResult
from app.tts.viseme_mapper import WordTiming, build_viseme_timeline


def sanitize_for_speech(text: str) -> str:
    """Strips markdown / bracket artifacts so spoken female delivery sounds natural and clean."""
    cleaned = re.sub(r"\[PLACEHOLDER[^\]]*\]", "pending details", text, flags=re.IGNORECASE)
    cleaned = re.sub(r"\[PENDING[^\]]*\]", "pending", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"[*_`#<>]", "", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned[:900]


class EdgeNeuralTTSProvider(TTSProvider):
    """
    Natural neural female voice TTS via `edge-tts` (default: `en-US-AriaNeural`).
    Requires zero paid API keys and returns real `audio/mpeg` bytes for browser Web Audio FFT analysis.
    """

    provider_id = "edge_tts"

    def __init__(self, default_voice: str = "en-US-AriaNeural"):
        self.default_voice = default_voice

    async def synthesize(self, text: str, voice: str | None = None) -> TTSResult:
        spoken = sanitize_for_speech(text)
        if not spoken:
            raise ValueError("Empty text cannot be synthesized.")
        chosen_voice = (voice or self.default_voice).strip() or "en-US-AriaNeural"
        comm = edge_tts.Communicate(spoken, chosen_voice, rate="+2%", boundary="WordBoundary")
        chunks: list[bytes] = []
        word_timings: list[WordTiming] = []
        async for chunk in comm.stream():
            ctype = chunk.get("type")
            if ctype == "audio" and chunk.get("data"):
                chunks.append(chunk["data"])
            elif ctype == "WordBoundary":
                # edge-tts emits 100-nanosecond ticks -> divide by 10,000 for milliseconds
                offset_ms = float(chunk.get("offset", 0)) / 10000.0
                dur_ms = float(chunk.get("duration", 0)) / 10000.0
                word_txt = str(chunk.get("text", "")).strip()
                if word_txt:
                    word_timings.append(WordTiming(start_ms=offset_ms, duration_ms=dur_ms, text=word_txt))
        audio_bytes = b"".join(chunks)
        if len(audio_bytes) < 256:
            raise RuntimeError("Edge neural TTS returned insufficient audio data.")
        visemes = build_viseme_timeline(word_timings)
        return TTSResult(
            audio_bytes=audio_bytes,
            media_type="audio/mpeg",
            provider_id=self.provider_id,
            voice_name=chosen_voice,
            timing_source="edge_word_boundary" if visemes else "audio_fft_only",
            visemes=visemes,
        )


class WindowsSapiTTSProvider(TTSProvider):
    """
    100% offline local Windows female voice WAV fallback via built-in System.Speech.Synthesis
    (`Microsoft Zira Desktop` or first available installed female voice).
    Returns real `audio/wav` bytes so Web Audio API FFT synchronization still works even offline.
    """

    provider_id = "windows_sapi"

    async def synthesize(self, text: str, voice: str | None = None) -> TTSResult:
        if sys.platform != "win32":
            raise RuntimeError("Windows SAPI TTS is only available on Windows hosts.")
        spoken = sanitize_for_speech(text)
        if not spoken:
            raise ValueError("Empty text cannot be synthesized.")

        def _render_wav() -> tuple[bytes, str]:
            fd, wav_path = tempfile.mkstemp(suffix=".wav")
            os.close(fd)
            try:
                ps_script = (
                    "Add-Type -AssemblyName System.Speech; "
                    "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer; "
                    "$v = $s.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Gender -eq 'Female' } | Select-Object -First 1; "
                    "if ($v) { $s.SelectVoice($v.VoiceInfo.Name); $vname = $v.VoiceInfo.Name } else { $vname = 'Default' }; "
                    "$s.Rate = 0; "
                    "$s.SetOutputToWaveFile($env:ABIR_TTS_OUT); "
                    "$s.Speak($env:ABIR_TTS_TEXT); "
                    "$s.Dispose(); "
                    "Write-Output $vname"
                )
                env = os.environ.copy()
                env["ABIR_TTS_OUT"] = wav_path
                env["ABIR_TTS_TEXT"] = spoken
                proc = subprocess.run(
                    ["powershell", "-NoProfile", "-Command", ps_script],
                    capture_output=True,
                    text=True,
                    env=env,
                    timeout=20,
                    check=True,
                )
                voice_used = (proc.stdout or "Windows Female").strip().splitlines()[-1] if proc.stdout.strip() else "Windows Female"
                with open(wav_path, "rb") as f:
                    data = f.read()
                return data, voice_used
            finally:
                if os.path.exists(wav_path):
                    os.remove(wav_path)

        data, voice_used = await asyncio.to_thread(_render_wav)
        if len(data) < 512:
            raise RuntimeError("Windows SAPI TTS produced empty WAV data.")
        return TTSResult(
            audio_bytes=data,
            media_type="audio/wav",
            provider_id=self.provider_id,
            voice_name=voice_used,
        )


class OpenAITTSProvider(TTSProvider):
    """
    Optional commercial server-side female neural TTS adapter using OpenAI Audio Speech API.
    Reads OPENAI_API_KEY strictly from backend environment variables.
    """

    provider_id = "openai_tts"

    def __init__(self, api_key: str, base_url: str, model: str = "tts-1", default_voice: str = "nova"):
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.model = model
        self.default_voice = default_voice

    async def synthesize(self, text: str, voice: str | None = None) -> TTSResult:
        spoken = sanitize_for_speech(text)
        if not spoken:
            raise ValueError("Empty text cannot be synthesized.")
        chosen_voice = (voice or self.default_voice).strip() or "nova"
        async with httpx.AsyncClient(timeout=25.0) as client:
            res = await client.post(
                f"{self.base_url}/audio/speech",
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": self.model,
                    "voice": chosen_voice,
                    "input": spoken,
                    "response_format": "mp3",
                },
            )
            res.raise_for_status()
            return TTSResult(
                audio_bytes=res.content,
                media_type="audio/mpeg",
                provider_id=self.provider_id,
                voice_name=chosen_voice,
            )


class DisabledTTSProvider(TTSProvider):
    provider_id = "none"

    async def synthesize(self, text: str, voice: str | None = None) -> TTSResult:
        _ = (text, voice)
        raise RuntimeError("Backend TTS is disabled via TTS_PROVIDER=none.")
