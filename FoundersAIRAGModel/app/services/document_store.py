"""Utility helpers for persisting ingested document metadata and chunks in Postgres."""

from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional

from ..core.database import get_database_manager

logger = logging.getLogger(__name__)


class DocumentStore:
    """Persist PDF ingestion metadata and chunks in the Postgres database."""

    def __init__(self) -> None:
        self._db = get_database_manager()

    async def get_file_by_hash(self, file_hash: str) -> Optional[Dict[str, Any]]:
        return await self._db.execute_one(
            "SELECT id, file_name, source, document_count, metadata, created_at FROM ingested_files WHERE file_hash=$1",
            file_hash,
        )

    async def create_file_record(
        self,
        *,
        file_name: str,
        file_hash: str,
        source: Optional[str],
        metadata: Optional[Dict[str, Any]] = None,
    ) -> int:
        row = await self._db.execute_one(
            """
            INSERT INTO ingested_files (file_name, file_hash, source, metadata)
            VALUES ($1, $2, $3, $4)
            RETURNING id
            """,
            file_name,
            file_hash,
            source,
            metadata or {},
        )
        return int(row["id"])

    async def finalize_file_record(
        self,
        file_id: int,
        *,
        document_count: int,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> None:
        await self._db.execute_command(
            "UPDATE ingested_files SET document_count=$1, metadata=$2, updated_at=NOW() WHERE id=$3",
            document_count,
            metadata or {},
            file_id,
        )

    async def delete_file_record(self, file_id: int) -> None:
        await self._db.execute_command("DELETE FROM ingested_files WHERE id=$1", file_id)

    async def save_document_chunk(
        self,
        *,
        file_id: Optional[int],
        content: str,
        title: Optional[str],
        source: Optional[str],
        status: str,
        metadata: Optional[Dict[str, Any]],
        embedding: Optional[List[float]],
        similarity_score: Optional[float] = None,
    ) -> int:
        row = await self._db.execute_one(
            """
            INSERT INTO documents (content, title, source, status, metadata, embedding, similarity_score, file_id)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING id
            """,
            content,
            title,
            source,
            status,
            metadata or {},
            embedding,
            similarity_score,
            file_id,
        )
        return int(row["id"])


document_store = DocumentStore()
