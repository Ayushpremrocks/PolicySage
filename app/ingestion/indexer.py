from app.core.observability import traced_operation
from app.infrastructure.embeddings import get_embedding_client
from app.infrastructure.vector_store import (delete_points, point_id, records, refresh_text_statistics,
                                             upsert_points, wait_for_records)


@traced_operation("vector_write_chunks")
def write_chunks(chunks, *, record_ids):
    pairs = list(zip(record_ids, chunks, strict=True))
    changed = False
    for start in range(0, len(pairs), 25):
        batch = pairs[start:start + 25]
        existing = records([key for key, _ in batch])
        pending = []
        for key, chunk in batch:
            payload = {**chunk.metadata, "text": chunk.page_content}
            if existing.get(point_id(key)) != payload:
                pending.append((point_id(key), payload))
        if pending:
            vectors = get_embedding_client().embed_documents([payload["text"] for _, payload in pending])
            upsert_points([(key, payload, vector)
                           for (key, payload), vector in zip(pending, vectors, strict=True)])
            changed = True
    if changed:
        refresh_text_statistics()
    return record_ids


@traced_operation("vector_cleanup")
def delete_records(ids):
    for start in range(0, len(ids), 100):
        delete_points(ids[start:start + 100])
    if ids:
        wait_for_records(ids, absent=True)
        refresh_text_statistics()
