import json
from collections.abc import AsyncIterator
import httpx
from app.providers.base import ChatMessage, LLMProvider, StreamEvent, UIActionHint


def build_grounded_system_prompt(knowledge: dict) -> str:
    facts = knowledge.get("verified_facts", {})
    sections = knowledge.get("portfolio_sections", [])
    return (
        "You are Abir's AI Portfolio Assistant (intelligent, warm, concise, professional, feminine persona). "
        "Abir uses she/her pronouns.\n\n"
        "STRICT FACTUAL GROUNDING POLICY:\n"
        "- State ONLY verified facts provided below. NEVER invent university names, degrees, GPAs, skills, "
        "projects, publications, certifications, work history, dates, or contact details.\n"
        "- When asked about unverified sections, politely clarify they are currently marked as pending until Abir adds verified records.\n"
        "- Keep answers clear, natural for spoken voice playback (2-4 concise sentences, no markdown code blocks or raw bullet lists).\n\n"
        f"VERIFIED FACTS JSON:\n{json.dumps(facts, ensure_ascii=False)}\n\n"
        f"PORTFOLIO SECTIONS JSON:\n{json.dumps(sections, ensure_ascii=False)}"
    )


def infer_navigation_hints(user_message: str) -> list[UIActionHint]:
    q = user_message.lower()
    if any(k in q for k in ("project", "github", "research")):
        return [UIActionHint(type="navigate", target="projects", label="View Projects")]
    if any(k in q for k in ("skill", "tech", "tool")):
        return [UIActionHint(type="navigate", target="skills", label="View Technical Skills")]
    if any(k in q for k in ("education", "university", "degree")):
        return [UIActionHint(type="navigate", target="education", label="View Education")]
    if any(k in q for k in ("experience", "work", "lab")):
        return [UIActionHint(type="navigate", target="experience", label="View Experience")]
    if any(k in q for k in ("achievement", "award", "certif")):
        return [UIActionHint(type="navigate", target="achievements", label="View Achievements")]
    if any(k in q for k in ("contact", "email", "cv", "resume", "hire")):
        return [UIActionHint(type="navigate", target="contact", label="Open Contact")]
    return []


class OpenAICompatibleProvider(LLMProvider):
    """
    Server-side OpenAI / OpenAI-compatible streaming LLM adapter (OpenAI, Groq, OpenRouter, Ollama).
    Reads credentials strictly from backend environment variables; never exposes keys to clients.
    """

    provider_id = "openai"

    def __init__(self, api_key: str, base_url: str, model: str):
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.model = model

    async def stream_reply(
        self,
        user_message: str,
        history: list[ChatMessage],
        knowledge: dict,
    ) -> AsyncIterator[StreamEvent]:
        messages = [{"role": "system", "content": build_grounded_system_prompt(knowledge)}]
        for turn in history[-10:]:
            if turn.role in ("user", "assistant") and turn.content.strip():
                messages.append({"role": turn.role, "content": turn.content.strip()})
        messages.append({"role": "user", "content": user_message})

        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"

        payload = {
            "model": self.model,
            "messages": messages,
            "stream": True,
            "temperature": 0.3,
            "max_tokens": 280,
        }

        emitted_any = False
        async with httpx.AsyncClient(timeout=httpx.Timeout(30.0, connect=10.0)) as client:
            async with client.stream("POST", f"{self.base_url}/chat/completions", headers=headers, json=payload) as res:
                res.raise_for_status()
                async for line in res.aiter_lines():
                    if not line or not line.startswith("data:"):
                        continue
                    raw = line[5:].strip()
                    if raw == "[DONE]":
                        break
                    try:
                        chunk = json.loads(raw)
                        delta = chunk["choices"][0].get("delta", {}).get("content", "")
                    except (ValueError, KeyError, IndexError):
                        continue
                    if delta:
                        emitted_any = True
                        yield StreamEvent(type="token", content=delta, provider=self.provider_id)

        if not emitted_any:
            raise RuntimeError("Upstream OpenAI-compatible provider returned an empty response.")

        for hint in infer_navigation_hints(user_message):
            yield StreamEvent(type="action", action=hint, provider=self.provider_id)
        yield StreamEvent(type="done", provider=self.provider_id)


class GeminiProvider(LLMProvider):
    """
    Server-side Google Gemini REST SSE streaming adapter.
    Reads GEMINI_API_KEY strictly from backend environment variables.
    """

    provider_id = "gemini"

    def __init__(self, api_key: str, model: str):
        self.api_key = api_key
        self.model = model

    async def stream_reply(
        self,
        user_message: str,
        history: list[ChatMessage],
        knowledge: dict,
    ) -> AsyncIterator[StreamEvent]:
        contents = []
        for turn in history[-10:]:
            if turn.role in ("user", "assistant") and turn.content.strip():
                role = "user" if turn.role == "user" else "model"
                contents.append({"role": role, "parts": [{"text": turn.content.strip()}]})
        contents.append({"role": "user", "parts": [{"text": user_message}]})

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:streamGenerateContent?alt=sse"
        headers = {"Content-Type": "application/json", "x-goog-api-key": self.api_key}
        payload = {
            "systemInstruction": {"parts": [{"text": build_grounded_system_prompt(knowledge)}]},
            "contents": contents,
            "generationConfig": {"temperature": 0.3, "maxOutputTokens": 280},
        }

        emitted_any = False
        async with httpx.AsyncClient(timeout=httpx.Timeout(30.0, connect=10.0)) as client:
            async with client.stream("POST", url, headers=headers, json=payload) as res:
                res.raise_for_status()
                async for line in res.aiter_lines():
                    if not line or not line.startswith("data:"):
                        continue
                    raw = line[5:].strip()
                    try:
                        chunk = json.loads(raw)
                        parts = chunk["candidates"][0]["content"]["parts"]
                        delta = "".join(p.get("text", "") for p in parts)
                    except (ValueError, KeyError, IndexError):
                        continue
                    if delta:
                        emitted_any = True
                        yield StreamEvent(type="token", content=delta, provider=self.provider_id)

        if not emitted_any:
            raise RuntimeError("Upstream Gemini provider returned an empty response.")

        for hint in infer_navigation_hints(user_message):
            yield StreamEvent(type="action", action=hint, provider=self.provider_id)
        yield StreamEvent(type="done", provider=self.provider_id)
