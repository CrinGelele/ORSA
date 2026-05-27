import io
import os
import posixpath
import uuid
from pathlib import Path

from botocore.exceptions import ClientError
from django.conf import settings
from django.core.files.base import File
from django.core.files.storage import Storage

from core.services.storage import _s3_client, ensure_bucket_exists


class MinioMediaStorage(Storage):
    """File/Image storage for project images in MinIO."""

    def _normalize_name(self, name: str) -> str:
        clean = (name or "").replace("\\", "/").lstrip("/")
        return posixpath.normpath(clean).replace("\\", "/")

    def _open(self, name, mode="rb"):
        key = self._normalize_name(name)
        try:
            response = _s3_client().get_object(Bucket=settings.MINIO_BUCKET, Key=key)
            content = response["Body"].read()
            return File(io.BytesIO(content), name=key)
        except ClientError as exc:
            code = str(exc.response.get("Error", {}).get("Code", ""))
            if code not in {"404", "NoSuchKey", "NotFound"}:
                raise

        # Legacy fallback: если файл остался в локальном media, читаем оттуда и
        # сразу восстанавливаем его в MinIO тем же ключом.
        local_path = self._local_media_path(key)
        if local_path.is_file():
            with local_path.open("rb") as fp:
                content = fp.read()
            try:
                _s3_client().put_object(
                    Bucket=settings.MINIO_BUCKET,
                    Key=key,
                    Body=content,
                )
            except ClientError:
                pass
            return File(io.BytesIO(content), name=key)

        raise FileNotFoundError(f"File not found in MinIO and local media: {key}")

    def _save(self, name, content):
        ensure_bucket_exists()
        key = self.get_available_name(self._normalize_name(name))
        client = _s3_client()

        content_type = getattr(content, "content_type", None)
        extra_args = {"ContentType": content_type} if content_type else None

        if hasattr(content, "seek"):
            content.seek(0)

        client.upload_fileobj(
            content,
            settings.MINIO_BUCKET,
            key,
            ExtraArgs=extra_args or {},
        )
        return key

    def delete(self, name):
        key = self._normalize_name(name)
        try:
            _s3_client().delete_object(Bucket=settings.MINIO_BUCKET, Key=key)
        except ClientError:
            pass

    def exists(self, name):
        key = self._normalize_name(name)
        try:
            _s3_client().head_object(Bucket=settings.MINIO_BUCKET, Key=key)
            return True
        except ClientError as exc:
            code = str(exc.response.get("Error", {}).get("Code", ""))
            if code in {"404", "NoSuchKey", "NotFound"}:
                return False
            raise

    def size(self, name):
        key = self._normalize_name(name)
        response = _s3_client().head_object(Bucket=settings.MINIO_BUCKET, Key=key)
        return int(response.get("ContentLength", 0))

    def url(self, name):
        key = self._normalize_name(name)
        if not self.exists(key):
            local_path = self._local_media_path(key)
            if local_path.is_file():
                return f"{settings.MEDIA_URL.rstrip('/')}/{key}"
        base = settings.MINIO_PUBLIC_URL.rstrip("/")
        return f"{base}/{settings.MINIO_BUCKET}/{key}"

    def get_available_name(self, name, max_length=None):
        name = self._normalize_name(name)
        if not self.exists(name):
            return name

        root, ext = os.path.splitext(name)
        candidate = f"{root}_{uuid.uuid4().hex[:8]}{ext}"
        if max_length and len(candidate) > max_length:
            overflow = len(candidate) - max_length
            root = root[:-overflow] if overflow < len(root) else ""
            candidate = f"{root}_{uuid.uuid4().hex[:8]}{ext}"
        return candidate

    @staticmethod
    def _local_media_path(key: str) -> Path:
        media_root = Path(settings.MEDIA_ROOT)
        return media_root / key


minio_media_storage = MinioMediaStorage()
