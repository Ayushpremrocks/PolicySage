"""Passage storage and hybrid search in Neon Postgres.

Dense search uses pgvector cosine distance. Keyword search uses Neon's `lakebase_text`
BM25 index. Each chunk row keeps the same payload (metadata plus text) that ingestion
verifies, and its ID is a UUID derived from the stable revision record ID.
"""
import time
from threading import RLock
from uuid import NAMESPACE_URL, uuid5

from psycopg.types.json import Jsonb

from app.core.config import get_settings
from app.db.connection import connect

INDEX_LOCK = RLock()
TABLE = "kb_chunks"
BM25_INDEX = "kb_chunks_text_bm25"
SEARCH_LIMIT = 20
CHUNK_METADATA_KEYS = (
    "document_id", "document_revision", "is_active",
    "insurer", "category", "product_name", "document_type", "uin",
    "document_title", "source_url",
    "chunk_index", "page_start", "page_end", "start_index", "end_index",
    "embedding_model", "token_count",
)


def point_id(record_id):
    return str(uuid5(NAMESPACE_URL, f"policysage/{record_id}"))


def chunk_vector_metadata(metadata):
    return {key: metadata.get(key) for key in CHUNK_METADATA_KEYS}


def vector_literal(vector):
    return "[" + ",".join(str(float(value)) for value in vector) + "]"


def ensure_schema(conn):
    """Create the chunk table and indexes. Called by `python -m app.ingestion init`."""
    # Imported here: embeddings pulls in the Gemini client, which schema setup doesn't need.
    from app.infrastructure.embeddings import get_embedding_dimension

    dimensions = get_embedding_dimension()
    conn.execute("CREATE EXTENSION IF NOT EXISTS vector")
    conn.execute("CREATE EXTENSION IF NOT EXISTS lakebase_text")
    existing = conn.execute(
        """SELECT format_type(atttypid, atttypmod) AS type FROM pg_attribute
           WHERE attrelid = to_regclass(%s) AND attname = 'embedding' AND NOT attisdropped""",
        (TABLE,),
    ).fetchone()
    if existing and existing["type"] != f"vector({dimensions})":
        raise RuntimeError(
            f"{TABLE}.embedding is {existing['type']} but EMBEDDING_DIMENSIONS is {dimensions}. "
            f"Drop the {TABLE} table and re-index, or restore the original setting."
        )
    conn.execute(f"""
        CREATE TABLE IF NOT EXISTS {TABLE} (
            id uuid PRIMARY KEY,
            document_revision text NOT NULL,
            embedding_model text NOT NULL,
            payload jsonb NOT NULL,
            embedding vector({dimensions}) NOT NULL,
            text_tsv tsvector GENERATED ALWAYS AS
                (to_tsvector('english', coalesce(payload->>'text', ''))) STORED
        )""")
    conn.execute(f"CREATE INDEX IF NOT EXISTS {TABLE}_revision ON {TABLE} (document_revision, embedding_model)")
    # Dense search is an exact scan over published revisions: at this corpus size it is fast
    # and has perfect recall. Add a lakebase_ann index if the table grows to millions of rows.
    conn.execute(f"CREATE INDEX IF NOT EXISTS {BM25_INDEX} ON {TABLE} USING lakebase_bm25 (text_tsv)")


def records(ids):
    if not ids:
        return {}
    with connect() as conn:
        rows = conn.execute(f"SELECT id::text AS id, payload FROM {TABLE} WHERE id = ANY(%s::uuid[])",
                            ([point_id(key) for key in ids],)).fetchall()
    return {row["id"]: row["payload"] for row in rows}


def wait_for_records(ids, *, absent=False, expected=None):
    deadline = time.monotonic() + get_settings().request_timeout
    while True:
        found = {}
        for start in range(0, len(ids), 100):
            found.update(records(ids[start:start + 100]))
        if absent and not found:
            return
        if not absent and all(point_id(key) in found and
                              (expected is None or found[point_id(key)] == expected[key])
                              for key in ids):
            return
        if time.monotonic() >= deadline:
            raise TimeoutError("Stored passages did not reach the expected state.")
        time.sleep(1)


def upsert_points(points):
    """Insert or replace (point_id, payload, vector) rows."""
    if not points:
        return
    with connect() as conn:
        with conn.cursor() as cursor:
            cursor.executemany(
                f"""INSERT INTO {TABLE} (id, document_revision, embedding_model, payload, embedding)
                    VALUES (%s, %s, %s, %s, %s::vector)
                    ON CONFLICT (id) DO UPDATE SET document_revision = EXCLUDED.document_revision,
                        embedding_model = EXCLUDED.embedding_model, payload = EXCLUDED.payload,
                        embedding = EXCLUDED.embedding""",
                [(key, payload["document_revision"], payload["embedding_model"], Jsonb(payload),
                  vector_literal(vector)) for key, payload, vector in points],
            )


def delete_points(ids):
    if not ids:
        return
    with connect() as conn:
        conn.execute(f"DELETE FROM {TABLE} WHERE id = ANY(%s::uuid[])", ([point_id(key) for key in ids],))


def refresh_text_statistics():
    # BM25 ranking uses corpus statistics that VACUUM refreshes after bulk changes.
    with connect(autocommit=True) as conn:
        conn.execute(f"VACUUM (ANALYZE) {TABLE}")


def query_points(query, revision_ids, *, using=None):
    """Return up to 20 {"id", "payload", "score"} matches; higher scores are better.

    `using=None` runs dense search with `query` as an embedding. `using="text"` runs BM25
    keyword search with `query` as {"text": question}.
    """
    filters = {"revisions": list(revision_ids), "model": get_settings().embedding_model,
               "limit": SEARCH_LIMIT}
    if using is None:
        sql = f"""SELECT id::text AS id, payload, 1 - (embedding <=> %(vector)s::vector) AS score
                  FROM {TABLE}
                  WHERE document_revision = ANY(%(revisions)s) AND embedding_model = %(model)s
                  ORDER BY embedding <=> %(vector)s::vector, id
                  LIMIT %(limit)s"""
        params = {**filters, "vector": vector_literal(query)}
    elif using == "text":
        # `<@>` returns a negative BM25 score; zero means no query term matched.
        sql = f"""SELECT id::text AS id, payload, -score AS score FROM (
                      SELECT id, payload, text_tsv <@> to_bm25query(
                          to_tsvector('english', %(text)s), '{BM25_INDEX}'::regclass) AS score
                      FROM {TABLE}
                      WHERE document_revision = ANY(%(revisions)s) AND embedding_model = %(model)s
                  ) AS scored
                  WHERE scored.score < 0
                  -- Qualified: a bare `score` would sort by the negated output column.
                  ORDER BY scored.score, scored.id
                  LIMIT %(limit)s"""
        params = {**filters, "text": query["text"]}
    else:
        raise ValueError(f"Unsupported search: {using}")
    with connect() as conn:
        return [dict(row) for row in conn.execute(sql, params).fetchall()]
