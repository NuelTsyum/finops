import io
from uuid import uuid4
from minio import Minio
from minio.error import S3Error
from app.core.config import settings

_client: Minio | None = None


def get_storage() -> Minio:
    global _client
    if _client is None:
        _client = Minio(
            settings.STORAGE_ENDPOINT,
            access_key=settings.STORAGE_ACCESS_KEY,
            secret_key=settings.STORAGE_SECRET_KEY,
            secure=settings.STORAGE_SECURE,
        )
        try:
            if not _client.bucket_exists(settings.STORAGE_BUCKET):
                _client.make_bucket(settings.STORAGE_BUCKET)
        except S3Error:
            pass
    return _client


async def upload_file(file_bytes: bytes, filename: str, content_type: str) -> str:
    """Upload file and return public URL path."""
    client = get_storage()
    object_name = f"invoices/{uuid4().hex}_{filename}"
    client.put_object(
        settings.STORAGE_BUCKET,
        object_name,
        io.BytesIO(file_bytes),
        length=len(file_bytes),
        content_type=content_type,
    )
    return f"/{settings.STORAGE_BUCKET}/{object_name}"


def get_presigned_url(object_path: str, expires_seconds: int = 3600) -> str:
    from datetime import timedelta
    client = get_storage()
    # Strip leading slash and bucket prefix
    parts = object_path.lstrip("/").split("/", 1)
    object_name = parts[1] if len(parts) > 1 else parts[0]
    return client.presigned_get_object(
        settings.STORAGE_BUCKET,
        object_name,
        expires=timedelta(seconds=expires_seconds),
    )
