import logging
import uuid
from urllib.parse import urlparse

import boto3
from botocore.client import Config
from botocore.exceptions import BotoCoreError, ClientError
from django.conf import settings

logger = logging.getLogger(__name__)


class StorageError(Exception):
    """Ошибка загрузки в MinIO с понятным сообщением для API."""

    def __init__(self, message: str):
        self.message = message
        super().__init__(message)


def _s3_client():
    return boto3.client(
        's3',
        endpoint_url=settings.MINIO_ENDPOINT,
        aws_access_key_id=settings.MINIO_ACCESS_KEY,
        aws_secret_access_key=settings.MINIO_SECRET_KEY,
        config=Config(
            signature_version='s3v4',
            s3={'addressing_style': 'path'},
        ),
        region_name='us-east-1',
    )


def ensure_bucket_exists():
    client = _s3_client()
    bucket = settings.MINIO_BUCKET
    try:
        client.head_bucket(Bucket=bucket)
    except ClientError as exc:
        code = exc.response.get('Error', {}).get('Code', '')
        if code in ('404', 'NoSuchBucket', 'NotFound'):
            client.create_bucket(Bucket=bucket)
        else:
            raise StorageError(
                f'Не удалось подключиться к MinIO ({settings.MINIO_ENDPOINT}). '
                'Запустите MinIO: docker compose -f docker-compose.minio.yml up -d'
            ) from exc


def _public_url(key: str) -> str:
    base = settings.MINIO_PUBLIC_URL.rstrip('/')
    return f'{base}/{settings.MINIO_BUCKET}/{key}'


def _key_from_url(url: str) -> str | None:
    if not url:
        return None
    prefix = f'{settings.MINIO_PUBLIC_URL.rstrip("/")}/{settings.MINIO_BUCKET}/'
    if url.startswith(prefix):
        return url[len(prefix):]
    parsed = urlparse(url)
    path = parsed.path.lstrip('/')
    if path.startswith(f'{settings.MINIO_BUCKET}/'):
        return path[len(settings.MINIO_BUCKET) + 1:]
    return None


def delete_object_by_url(url: str) -> None:
    key = _key_from_url(url)
    if not key:
        return
    try:
        _s3_client().delete_object(Bucket=settings.MINIO_BUCKET, Key=key)
    except ClientError:
        logger.warning('Failed to delete MinIO object: %s', key)


def upload_profile_photo(user_id: int, file_obj, content_type: str) -> str:
    try:
        ensure_bucket_exists()
    except (BotoCoreError, ClientError, OSError) as exc:
        logger.exception('MinIO connection failed')
        raise StorageError(
            'MinIO недоступен. Запустите Docker Desktop и выполните: '
            'docker compose -f docker-compose.minio.yml up -d'
        ) from exc

    ext = {
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/pjpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
    }.get(content_type.lower() if content_type else '', 'jpg')

    key = f'avatars/{user_id}/{uuid.uuid4().hex}.{ext}'
    client = _s3_client()
    try:
        file_obj.seek(0)
        client.upload_fileobj(
            file_obj,
            settings.MINIO_BUCKET,
            key,
            ExtraArgs={'ContentType': content_type or 'image/jpeg'},
        )
    except (BotoCoreError, ClientError, OSError) as exc:
        logger.exception('MinIO upload failed')
        raise StorageError(
            'Не удалось загрузить фото в MinIO. Проверьте, что сервис запущен на порту 9000.'
        ) from exc

    return _public_url(key)
