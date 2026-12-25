"""Stable IDs for managed chunk records in the vector store."""


def revision_record_ids(revision_id, count):
    return [f"{revision_id}-{number:06d}" for number in range(count)]
