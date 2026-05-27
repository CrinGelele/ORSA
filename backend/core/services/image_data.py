"""Загрузка снимков (FITS / растровые), превью и препроцессинг для модели."""

from __future__ import annotations

import io
from pathlib import Path

import numpy as np
from django.core.files.base import ContentFile
from PIL import Image

FITS_EXTENSIONS = frozenset({".fits", ".fit", ".fts"})
RASTER_EXTENSIONS = frozenset({".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".tif", ".tiff"})

def file_extension(name: str) -> str:
    return Path(name).suffix.lstrip(".").lower()[:10]


def is_fits_filename(name: str) -> bool:
    return Path(name).suffix.lower() in FITS_EXTENSIONS


def is_raster_filename(name: str) -> bool:
    ext = "." + file_extension(name)
    return ext in RASTER_EXTENSIONS


def _read_source_bytes(source) -> bytes:
    if isinstance(source, (bytes, bytearray)):
        return bytes(source)
    if isinstance(source, str):
        with open(source, "rb") as fp:
            return fp.read()
    if hasattr(source, "open") and hasattr(source, "read"):
        source.open("rb")
        try:
            return source.read()
        finally:
            source.close()
    if hasattr(source, "read"):
        return source.read()
    raise ValueError("Неподдерживаемый источник изображения.")


def load_fits_array(source) -> np.ndarray:
    from astropy.io import fits

    data = _read_source_bytes(source)
    with fits.open(io.BytesIO(data), memmap=False) as hdul:
        image_data = None
        for hdu in hdul:
            if getattr(hdu, "data", None) is not None:
                image_data = hdu.data
                break

    if image_data is None:
        raise ValueError("Не удалось прочитать данные из FITS.")
    arr = np.asarray(image_data, dtype=np.float32)
    if arr.ndim > 2:
        arr = arr.reshape(-1, arr.shape[-2], arr.shape[-1])[0]
    return arr


def load_grayscale_array(source, source_name: str | None = None) -> np.ndarray:
    """Сырые значения пикселей (без нормализации модели)."""
    name = source_name or getattr(source, "name", "")
    if is_fits_filename(name):
        return load_fits_array(source)

    data = _read_source_bytes(source)
    with Image.open(io.BytesIO(data)) as img:
        gray = img.convert("L")
        return np.array(gray, dtype=np.float32)


def normalize_for_model(arr: np.ndarray) -> np.ndarray:
    """Препроцессинг из обучения: nan_to_num -> log1p(abs) -> z-score."""
    arr = np.nan_to_num(arr, nan=0.0, posinf=0.0, neginf=0.0)
    arr = np.log1p(np.abs(arr))
    arr = (arr - arr.mean()) / (arr.std() + 1e-6)
    return arr


def array_to_preview_png(arr: np.ndarray) -> ContentFile:
    """Превью для UI: линейное растяжение по перцентилям."""
    arr = np.nan_to_num(arr, nan=0.0, posinf=0.0, neginf=0.0)
    if arr.size == 0:
        arr = np.zeros((64, 64), dtype=np.float32)

    pil = Image.fromarray(arr)
    pil = pil.resize((256, 256), Image.Resampling.BILINEAR)
    arr = np.array(pil, dtype=np.float32)

    positive = arr[arr > 0]
    if positive.size == 0:
        scaled = np.zeros_like(arr)
    else:
        lo, hi = np.percentile(positive, [2, 98])
        if hi <= lo:
            hi = lo + 1e-6
        scaled = np.clip((arr - lo) / (hi - lo), 0, 1)

    uint8 = (scaled * 255).astype(np.uint8)
    buffer = io.BytesIO()
    Image.fromarray(uint8, mode="L").save(buffer, format="PNG")
    buffer.seek(0)
    base = "preview.png"
    return ContentFile(buffer.read(), name=base)


def build_preview_content_file(source, original_name: str) -> ContentFile | None:
    if is_raster_filename(original_name) and not is_fits_filename(original_name):
        return None
    arr = load_grayscale_array(source, original_name)
    return array_to_preview_png(arr)


def save_upload_preview(instance, original_name: str) -> None:
    """Создаёт preview для FITS (и при необходимости для других форматов)."""
    if not instance.image:
        return
    preview_file = build_preview_content_file(instance.image, original_name)
    if preview_file is None:
        if instance.preview:
            instance.preview.delete(save=False)
            instance.preview = None
        return
    preview_name = f"{Path(original_name).stem}_preview.png"
    if instance.preview:
        instance.preview.delete(save=False)
    instance.preview.save(preview_name, preview_file, save=False)
