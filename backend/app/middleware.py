"""Lightweight in-memory rate limiter.

This is a process-local sliding-window limiter — it's enough to protect against
casual abuse on a single Render instance. For production at scale, swap to a
shared store (Redis / Upstash) so limits hold across replicas.
"""

import time
from collections import defaultdict, deque

from fastapi import Request, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Per-(IP, path-prefix) sliding window — strict caps on AI-cost endpoints."""

    BUCKETS: dict[str, tuple[int, int]] = {
        # path-prefix : (max_requests, window_seconds)
        "/api/chat": (30, 60),                 # AI chat: 30 req/min/IP
        "/api/notes/summarize": (10, 60),      # AI summary: 10/min/IP
        "/api/feed": (60, 60),
        "/api/notes": (60, 60),
        "/api/messages": (120, 60),
    }
    DEFAULT_LIMIT = (300, 60)  # everything else: 5 req/sec sustained

    def __init__(self, app):
        super().__init__(app)
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def _bucket_for(self, path: str) -> tuple[str, tuple[int, int]]:
        for prefix, limit in self.BUCKETS.items():
            if path.startswith(prefix):
                return prefix, limit
        return "default", self.DEFAULT_LIMIT

    async def dispatch(self, request: Request, call_next):
        if request.method == "OPTIONS":
            return await call_next(request)

        ip = (request.client.host if request.client else "unknown")
        bucket_key, (limit, window) = self._bucket_for(request.url.path)
        key = f"{ip}::{bucket_key}"

        now = time.time()
        hits = self._hits[key]
        cutoff = now - window
        while hits and hits[0] < cutoff:
            hits.popleft()

        if len(hits) >= limit:
            retry_after = int(window - (now - hits[0])) + 1
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={"detail": f"Too many requests. Retry in {retry_after}s."},
                headers={"Retry-After": str(retry_after)},
            )

        hits.append(now)
        return await call_next(request)
