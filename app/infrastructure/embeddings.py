from collections import OrderedDict
from copy import deepcopy
from functools import lru_cache
from hashlib import sha256
from threading import RLock
from time import monotonic

from langchain_google_genai import GoogleGenerativeAIEmbeddings

from app.core.config import get_settings
from app.core.observability import span


class TTLCache:
    def __init__(self):
        self.entries = OrderedDict()
        self.lock = RLock()
        self.generation = 0

    def clear(self):
        with self.lock:
            self.entries.clear()
            self.generation += 1

    def get(self, key):
        with self.lock:
            entry = self.entries.get(key)
            if entry is None:
                return None
            expires, value = entry
            if monotonic() >= expires:
                del self.entries[key]
                return None
            self.entries.move_to_end(key)
            return deepcopy(value)

    def put(self, key, value, generation, ttl, capacity):
        with self.lock:
            if generation != self.generation:
                return
            self.entries[key] = (monotonic() + ttl, deepcopy(value))
            self.entries.move_to_end(key)
            while len(self.entries) > capacity:
                self.entries.popitem(last=False)


BATCH_SIZE = 64
QUERY_EMBEDDING_CACHE = TTLCache()
QUERY_EMBEDDING_TTL_SECONDS = 300
QUERY_EMBEDDING_MAX_ENTRIES = 128
# Gemini embedding models and the output sizes they support.
EMBEDDING_DIMENSIONS = {
    "gemini-embedding-001": (768, 1536, 3072),
}


def get_embedding_dimension(model_name: str | None = None) -> int:
    settings = get_settings()
    model_name = model_name or settings.embedding_model
    if model_name not in EMBEDDING_DIMENSIONS:
        raise ValueError(f"Unsupported embedding model: {model_name}")
    if settings.embedding_dimensions not in EMBEDDING_DIMENSIONS[model_name]:
        raise ValueError(f"Unsupported embedding size {settings.embedding_dimensions} for {model_name}")
    return settings.embedding_dimensions


class CachedQueryEmbeddings(GoogleGenerativeAIEmbeddings):
    # Queries use the RETRIEVAL_QUERY task type and documents RETRIEVAL_DOCUMENT by default.
    def embed_documents(self, texts, **kwargs):
        kwargs.setdefault("batch_size", BATCH_SIZE)
        return super().embed_documents(list(texts), **kwargs)

    def embed_query(self, text, **kwargs):
        if kwargs:
            return super().embed_query(text, **kwargs)
        key = sha256(f"{self.model}\0{self.output_dimensionality}\0{text}".encode()).hexdigest()
        cached = QUERY_EMBEDDING_CACHE.get(key)
        if cached is not None:
            with span("query_embedding") as trace:
                trace["cache_hit"] = True
            return cached
        with span("query_embedding") as trace:
            trace["cache_hit"] = False
            trace["embedding_model"] = self.model
            vector = super().embed_query(text)
        QUERY_EMBEDDING_CACHE.put(
            key, vector, QUERY_EMBEDDING_CACHE.generation,
            QUERY_EMBEDDING_TTL_SECONDS, QUERY_EMBEDDING_MAX_ENTRIES,
        )
        return vector


@lru_cache(maxsize=1)
def get_embedding_client() -> GoogleGenerativeAIEmbeddings:
    # Reuse this client; creating it does not generate embeddings.
    settings = get_settings()
    return CachedQueryEmbeddings(
        model=settings.embedding_model,
        google_api_key=settings.google_api_key.get_secret_value(),
        output_dimensionality=get_embedding_dimension(settings.embedding_model),
    )
