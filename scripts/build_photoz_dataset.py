from __future__ import annotations

import argparse
import os
from multiprocessing import Pool
from pathlib import Path
from typing import Iterable

import cv2
import numpy as np
import pandas as pd
import torch
from astropy.io import fits
from tqdm import tqdm


BANDS = ("u", "g", "r", "i", "z")


def load_fits_image(path: Path, img_size: int) -> np.ndarray:
    with fits.open(path, memmap=False, lazy_load_hdus=False) as hdul:
        img = hdul[0].data.astype(np.float32, copy=False)

    np.nan_to_num(img, copy=False, nan=0.0, posinf=0.0, neginf=0.0)

    p1, p99 = np.percentile(img, [1, 99])
    img = np.clip(img, p1, p99)

    img -= img.min()
    img = np.log1p(img)
    img = cv2.resize(img, (img_size, img_size), interpolation=cv2.INTER_AREA)
    img = (img - img.mean()) / (img.std() + 1e-6)

    return img.astype(np.float32, copy=False)


def process_one(args: tuple[str, float, Path, int]) -> tuple[str, float, np.ndarray] | None:
    obj_id, target_z, objects_dir, img_size = args
    obj_dir = objects_dir / f"{obj_id}.0"
    if not obj_dir.is_dir():
        return None

    channels: list[np.ndarray] = []
    for band in BANDS:
        fp = obj_dir / f"{band}.fits"
        if not fp.is_file():
            return None
        try:
            channels.append(load_fits_image(fp, img_size))
        except Exception:
            return None

    x = np.stack(channels, axis=0)
    return obj_id, target_z, x


def _init_worker() -> None:
    # Avoid OpenCV oversubscribing CPU inside each process.
    cv2.setNumThreads(1)


def flush_shard(
    out_path: Path,
    ids: list[str],
    ys: list[float],
    xs: list[np.ndarray],
    img_size: int,
    x_dtype: str,
) -> int:
    if not xs:
        return 0

    np_x = np.stack(xs)
    if x_dtype == "float16":
        x = torch.tensor(np_x, dtype=torch.float16)
    else:
        x = torch.tensor(np_x, dtype=torch.float32)

    y = torch.tensor(ys, dtype=torch.float32)
    torch.save(
        {
            "X": x,
            "y": y,
            "obj_ids": ids,
            "bands": list(BANDS),
            "img_size": img_size,
        },
        out_path,
    )
    return len(xs)


def chunked(items: list[tuple[str, float]], size: int) -> Iterable[list[tuple[str, float]]]:
    for i in range(0, len(items), size):
        yield items[i : i + size]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Build photo-z tensor dataset from objects/{obj_id}.0/*.fits"
    )
    parser.add_argument(
        "--objects-dir",
        type=Path,
        required=True,
        help="Path to objects directory (contains folders like 2707.0).",
    )
    parser.add_argument(
        "--csv-path",
        type=Path,
        required=True,
        help="Path to obj_list.csv with columns obj_id,z.",
    )
    parser.add_argument(
        "--out-path",
        type=Path,
        default=Path("photoz_dataset.pt"),
        help="Output .pt path (ignored if --shard-size > 0).",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=Path("photoz_shards"),
        help="Output folder for shards when --shard-size > 0.",
    )
    parser.add_argument(
        "--img-size",
        type=int,
        default=96,
        help="Image size for resized tensors (default: 96).",
    )
    parser.add_argument(
        "--workers",
        type=int,
        default=max(1, (os.cpu_count() or 8) - 1),
        help="Process workers count.",
    )
    parser.add_argument(
        "--chunk-size",
        type=int,
        default=32,
        help="Chunk size for ProcessPool map.",
    )
    parser.add_argument(
        "--shard-size",
        type=int,
        default=2000,
        help="Objects per shard; set 0 to write a single file.",
    )
    parser.add_argument(
        "--x-dtype",
        choices=("float16", "float32"),
        default="float16",
        help="Storage dtype for X tensor.",
    )
    parser.add_argument(
        "--max-rows",
        type=int,
        default=0,
        help="Process only first N rows for quick tests (0 = all).",
    )
    return parser.parse_args()


def collect_existing_object_ids(objects_dir: Path) -> set[str]:
    existing: set[str] = set()
    with os.scandir(objects_dir) as entries:
        for entry in entries:
            if not entry.is_dir():
                continue
            name = entry.name
            if not name.endswith(".0"):
                continue
            existing.add(name[:-2])
    return existing


def main() -> None:
    args = parse_args()
    objects_dir = args.objects_dir.resolve()
    csv_path = args.csv_path.resolve()

    if not objects_dir.is_dir():
        raise FileNotFoundError(f"Objects dir not found: {objects_dir}")
    if not csv_path.is_file():
        raise FileNotFoundError(f"CSV not found: {csv_path}")

    print(f"Objects: {objects_dir}")
    print(f"CSV    : {csv_path}")
    print(f"Workers: {args.workers}")

    df = pd.read_csv(csv_path)
    norm_columns = {col.lower().strip(): col for col in df.columns}
    candidate_obj_cols = [
        norm_columns.get("obj_id"),
        norm_columns.get("objid"),
        norm_columns.get("id"),
    ]
    candidate_obj_cols = [c for c in candidate_obj_cols if c is not None]
    z_col = norm_columns.get("z")
    if not candidate_obj_cols or not z_col:
        raise ValueError(
            "CSV must contain one of ['obj_id', 'objid', 'id'] and column 'z'. "
            f"Got columns: {list(df.columns)}"
        )

    def score_column(col_name: str, sample_size: int = 200) -> int:
        sample = df[col_name].head(sample_size).astype(str).str.strip()
        return sum((objects_dir / f"{obj}.0").is_dir() for obj in sample)

    obj_col = max(candidate_obj_cols, key=score_column)
    print(f"Object id column selected: {obj_col}")

    if obj_col != "obj_id":
        df = df.rename(columns={obj_col: "obj_id"})
    if z_col != "z":
        df = df.rename(columns={z_col: "z"})

    df["obj_id"] = df["obj_id"].astype(str).str.strip()
    df["z"] = pd.to_numeric(df["z"], errors="coerce")
    df = df.dropna(subset=["obj_id", "z"]).reset_index(drop=True)

    existing_ids = collect_existing_object_ids(objects_dir)
    before_filter = len(df)
    df = df[df["obj_id"].isin(existing_ids)].reset_index(drop=True)
    print(f"Filtered by existing folders: {before_filter} -> {len(df)}")

    rows = [(obj_id, float(z)) for obj_id, z in df[["obj_id", "z"]].itertuples(index=False, name=None)]
    if args.max_rows > 0:
        rows = rows[: args.max_rows]
    total_rows = len(rows)
    if total_rows == 0:
        raise ValueError("No valid rows after cleaning CSV.")

    print(f"Rows to process: {total_rows}")
    skipped = 0
    saved = 0

    if args.shard_size > 0:
        out_dir = args.out_dir.resolve()
        out_dir.mkdir(parents=True, exist_ok=True)
    else:
        out_file = args.out_path.resolve()
        out_file.parent.mkdir(parents=True, exist_ok=True)

    if args.shard_size <= 0:
        all_ids: list[str] = []
        all_y: list[float] = []
        all_x: list[np.ndarray] = []

        payload = [(obj_id, z, objects_dir, args.img_size) for obj_id, z in rows]
        with Pool(processes=args.workers, initializer=_init_worker) as pool:
            for res in tqdm(
                pool.imap_unordered(process_one, payload, chunksize=args.chunk_size),
                total=total_rows,
            ):
                if res is None:
                    skipped += 1
                    continue
                obj_id, target_z, x = res
                all_ids.append(obj_id)
                all_y.append(target_z)
                all_x.append(x)

        saved = flush_shard(out_file, all_ids, all_y, all_x, args.img_size, args.x_dtype)
        print(f"Saved file: {out_file}")
    else:
        shard_idx = 0
        ids: list[str] = []
        ys: list[float] = []
        xs: list[np.ndarray] = []

        payload = [(obj_id, z, objects_dir, args.img_size) for obj_id, z in rows]
        with Pool(processes=args.workers, initializer=_init_worker) as pool:
            for res in tqdm(
                pool.imap_unordered(process_one, payload, chunksize=args.chunk_size),
                total=total_rows,
                desc="Building shards",
            ):
                if res is None:
                    skipped += 1
                    continue

                obj_id, target_z, x = res
                ids.append(obj_id)
                ys.append(target_z)
                xs.append(x)

                if len(xs) >= args.shard_size:
                    shard_path = out_dir / f"photoz_dataset_shard_{shard_idx:03d}.pt"
                    shard_saved = flush_shard(
                        shard_path, ids, ys, xs, args.img_size, args.x_dtype
                    )
                    saved += shard_saved
                    print(f"Wrote {shard_saved} samples: {shard_path}")
                    shard_idx += 1
                    ids, ys, xs = [], [], []

        if xs:
            shard_path = out_dir / f"photoz_dataset_shard_{shard_idx:03d}.pt"
            shard_saved = flush_shard(shard_path, ids, ys, xs, args.img_size, args.x_dtype)
            saved += shard_saved
            print(f"Wrote {shard_saved} samples: {shard_path}")

    print()
    print("Done.")
    print(f"Saved samples : {saved}")
    print(f"Skipped rows  : {skipped}")
    if total_rows:
        print(f"Retention     : {saved/total_rows:.1%}")


if __name__ == "__main__":
    main()
