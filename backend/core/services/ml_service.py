import logging
from pathlib import Path
from collections import OrderedDict

import numpy as np
import torch
from django.conf import settings
from PIL import Image
import torch.nn.functional as F

from core.ml.photoz_net import PhotoZNet, PhotoZNetV2
from core.services.image_data import load_grayscale_array, normalize_for_model

logger = logging.getLogger(__name__)

H0_KM_S_MPC = 70
C_KM_S = 299792

MODEL_BANDS = ("u", "g", "r", "i", "z")

FILTER_NAME_TO_BAND = {
    "Ультрафиолетовый": "u",
    "Синий": "g",
    "Зелёный": "r",
    "Красный": "i",
    "Инфракрасный": "z",
    "u": "u",
    "g": "g",
    "r": "r",
    "i": "i",
    "z": "z",
}

BAND_REFERENCE_WAVELENGTH_NM = {
    "u": 365.0,
    "g": 450.0,
    "r": 550.0,
    "i": 700.0,
    "z": 850.0,
}

DEFAULT_CONFIDENCE = 0.92
V2_IMAGE_SIZE = 128

_model: torch.nn.Module | None = None
_device: torch.device | None = None
_model_input_channels: int = 5


def calculate_distance(redshift: float) -> float:
    return (C_KM_S * redshift) / H0_KM_S_MPC


def _resolve_band(filter_name: str | None, wavelength_nm: float | None) -> str:
    if filter_name:
        key = filter_name.strip()
        if key in FILTER_NAME_TO_BAND:
            return FILTER_NAME_TO_BAND[key]
        lower = key.lower()
        if lower in FILTER_NAME_TO_BAND:
            return FILTER_NAME_TO_BAND[lower]

    if wavelength_nm is not None:
        return min(
            MODEL_BANDS,
            key=lambda b: abs(BAND_REFERENCE_WAVELENGTH_NM[b] - wavelength_nm),
        )

    raise ValueError(
        f"Не удалось сопоставить фильтр «{filter_name}» с полосой u/g/r/i/z."
    )


def _preprocess_image(source, source_name: str | None = None) -> np.ndarray:
    arr = load_grayscale_array(source, source_name)
    return normalize_for_model(arr)


def _preprocess_image_v2(source, source_name: str | None = None) -> np.ndarray:
    """
    Препроцессинг из последней ячейки Untitled0.ipynb:
    nan_to_num -> percentile clip (1..99) -> shift positive -> log1p
    -> resize 128x128 -> z-score.
    """
    arr = _load_raw_array_v2(source, source_name).astype(np.float32)
    arr = np.nan_to_num(arr, nan=0.0, posinf=0.0, neginf=0.0)

    p1 = np.percentile(arr, 1)
    p99 = np.percentile(arr, 99)
    arr = np.clip(arr, p1, p99)

    arr = arr - arr.min()
    arr = np.log1p(arr)

    arr = _resize_area(arr, V2_IMAGE_SIZE, V2_IMAGE_SIZE)

    arr = (arr - arr.mean()) / (arr.std() + 1e-6)
    return arr


def _load_raw_array_v2(source, source_name: str | None = None) -> np.ndarray:
    """
    Максимально близко к ноутбуку:
    - FITS: hdul[0].data.astype(np.float32)
    - fallback для растровых: grayscale.
    """
    name = (source_name or getattr(source, "name", "")).lower()
    if name.endswith((".fits", ".fit", ".fts")):
        from astropy.io import fits
        import io

        if hasattr(source, "open") and hasattr(source, "read"):
            source.open("rb")
            try:
                payload = source.read()
            finally:
                source.close()
        elif isinstance(source, str):
            with open(source, "rb") as fp:
                payload = fp.read()
        else:
            payload = source.read()

        with fits.open(io.BytesIO(payload), memmap=False) as hdul:
            primary = hdul[0].data
            if primary is None:
                # fallback, если в primary нет данных
                for hdu in hdul:
                    if getattr(hdu, "data", None) is not None:
                        primary = hdu.data
                        break
            if primary is None:
                raise ValueError("FITS не содержит данных изображения.")
            return np.asarray(primary, dtype=np.float32)

    return load_grayscale_array(source, source_name)


def _resize_area(arr: np.ndarray, width: int, height: int) -> np.ndarray:
    """Эквивалент cv2.INTER_AREA через torch interpolate(mode='area')."""
    tensor = torch.from_numpy(arr).unsqueeze(0).unsqueeze(0).float()
    resized = F.interpolate(tensor, size=(height, width), mode="area")
    return resized.squeeze(0).squeeze(0).numpy()


def _get_model() -> tuple[PhotoZNet, torch.device]:
    global _model, _device, _model_input_channels
    if _model is not None and _device is not None:
        return _model, _device

    model_path = Path(settings.ML_MODEL_PATH)
    if not model_path.is_file():
        raise FileNotFoundError(f"Файл модели не найден: {model_path}")

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    raw_state = torch.load(model_path, map_location=device)
    state = _extract_state_dict(raw_state)

    if _looks_like_v2_checkpoint(state):
        in_channels = _checkpoint_input_channels(state)
        model = PhotoZNetV2(in_channels=in_channels).to(device)
        model.load_state_dict(state, strict=True)
        _model_input_channels = in_channels
        logger.info("Loaded V2 model (%d channels).", in_channels)
    else:
        state = _normalize_v1_state_keys(state)
        model = PhotoZNet().to(device)
        model.load_state_dict(state, strict=True)
        _model_input_channels = 5
        logger.info("Loaded V1 model (5 channels).")

    model.eval()

    _model = model
    _device = device
    logger.info("Photo-z модель загружена (%s): %s", device, model_path)
    return _model, _device


def _empty_channel(shape: tuple[int, int]) -> np.ndarray:
    return np.zeros(shape, dtype=np.float32)


def _build_tensor(images: list[dict]) -> torch.Tensor:
    channels: dict[str, np.ndarray] = {}

    for item in images:
        source = item.get("file") or item.get("path")
        source_name = item.get("file_name")
        if not source:
            continue

        filter_name = item.get("filter")
        wavelength_nm = item.get("wavelength_nm")
        if not filter_name and wavelength_nm is None:
            raise ValueError(
                "У каждого снимка должен быть выбран фильтр для сопоставления с полосой u–z."
            )

        band = _resolve_band(filter_name, wavelength_nm)
        if band in channels:
            label = filter_name or band
            raise ValueError(f"Для полосы «{band}» уже загружен снимок (фильтр «{label}»).")

        if _model_input_channels >= 10:
            channels[band] = _preprocess_image_v2(source, source_name)
        else:
            channels[band] = _preprocess_image(source, source_name)

    if not channels:
        raise ValueError("Нет снимков с указанным фильтром для вычисления.")

    target_shape = next(iter(channels.values())).shape
    base_stack = [channels.get(b, _empty_channel(target_shape)) for b in MODEL_BANDS]

    if _model_input_channels >= 10:
        # Как в ноутбуке: 5 каналов изображений + 5 каналов маски наличия.
        mask_stack = [
            np.ones(target_shape, dtype=np.float32) if b in channels else np.zeros(target_shape, dtype=np.float32)
            for b in MODEL_BANDS
        ]
        stack = np.stack(base_stack + mask_stack, axis=0)
        if _model_input_channels != 10:
            if _model_input_channels < 10:
                stack = stack[:_model_input_channels]
            else:
                pad = np.zeros((_model_input_channels - 10, *target_shape), dtype=np.float32)
                stack = np.concatenate([stack, pad], axis=0)
    else:
        stack = np.stack(base_stack, axis=0)
        if _model_input_channels < stack.shape[0]:
            stack = stack[:_model_input_channels]
        elif _model_input_channels > stack.shape[0]:
            repeats = int(np.ceil(_model_input_channels / stack.shape[0]))
            stack = np.concatenate([stack] * repeats, axis=0)[:_model_input_channels]

    return torch.from_numpy(stack).unsqueeze(0)


def predict_redshift(images: list[dict]) -> dict:
    if not images:
        raise ValueError("В проекте нет снимков для вычисления.")

    model, device = _get_model()
    tensor = _build_tensor(images).to(device)

    with torch.no_grad():
        pred = model(tensor)

    redshift = float(pred.squeeze().cpu().item())
    redshift = max(0.0, min(5.0, redshift))

    return {
        "redshift": redshift,
        "confidence": DEFAULT_CONFIDENCE,
    }


def _extract_state_dict(raw_state) -> OrderedDict:
    if isinstance(raw_state, OrderedDict):
        return raw_state
    if isinstance(raw_state, dict):
        for key in ("state_dict", "model_state_dict", "model", "weights"):
            candidate = raw_state.get(key)
            if isinstance(candidate, (dict, OrderedDict)):
                return OrderedDict(candidate)
        return OrderedDict(raw_state)
    raise ValueError("Неподдерживаемый формат checkpoint файла модели.")


def _looks_like_v2_checkpoint(state: OrderedDict) -> bool:
    return any(k.startswith("backbone.features.") for k in state.keys())


def _checkpoint_input_channels(state: OrderedDict) -> int:
    weight = state.get("backbone.features.0.0.weight")
    if weight is None or len(weight.shape) < 2:
        return 10
    return int(weight.shape[1])


def _normalize_v1_state_keys(state: OrderedDict) -> OrderedDict:
    keys = list(state.keys())
    if any(k.startswith("module.") for k in keys):
        state = OrderedDict((k.removeprefix("module."), v) for k, v in state.items())
        keys = list(state.keys())

    if not any(k.startswith("net.") for k in keys):
        state = OrderedDict((f"net.{k}", v) for k, v in state.items())
    return state
