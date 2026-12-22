import time
from collections import defaultdict, deque
from fastapi import HTTPException, Request

from app.config import settings

_WINDOW_SECONDS = 60.0
_REQUEST_LOG: dict[str, deque[float]] = defaultdict(deque)


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        first = forwarded.split(",")[0].strip()
        if first:
            return first
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def enforce_rate_limit(request: Request, bucket: str, max_per_minute: int | None = None) -> None:
    """
    Lightweight per-IP sliding-window rate limiter protecting chat and TTS endpoints
    against automated abuse in production while preserving local dev ergonomics.
    """
    limit = max_per_minute if max_per_minute is not None else settings.rate_limit_rpm
    if limit <= 0:
        return

    ip = _client_ip(request)
    if not settings.is_production and ip in ("127.0.0.1", "::1", "localhost"):
        return

    now = time.monotonic()
    key = f"{bucket}:{ip}"
    timestamps = _REQUEST_LOG[key]

    while timestamps and (now - timestamps[0]) > _WINDOW_SECONDS:
        timestamps.popleft()

    if len(timestamps) >= limit:
        retry_after = max(1, int(_WINDOW_SECONDS - (now - timestamps[0])))
        raise HTTPException(
            status_code=429,
            detail="Too many requests. Please wait a moment before trying again.",
            headers={"Retry-After": str(retry_after)},
        )

    timestamps.append(now)

    # Bound dictionary growth cleanly under high unique-IP churn
    if len(_REQUEST_LOG) > 2048:
        stale = [k for k, dq in _REQUEST_LOG.items() if not dq or (now - dq[-1]) > _WINDOW_SECONDS]
        for k in stale:
            _REQUEST_LOG.pop(k, None)
