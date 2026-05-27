from __future__ import annotations

import argparse
from pathlib import Path

import torch


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Merge photoz shard files into one dataset .pt")
    parser.add_argument(
        "--shards-dir",
        type=Path,
        required=True,
        help="Directory with photoz_dataset_shard_*.pt files.",
    )
    parser.add_argument(
        "--out-path",
        type=Path,
        required=True,
        help="Output merged dataset file path.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    shards_dir = args.shards_dir.resolve()
    out_path = args.out_path.resolve()

    files = sorted(shards_dir.glob("photoz_dataset_shard_*.pt"))
    if not files:
        raise FileNotFoundError(f"No shard files found in: {shards_dir}")

    xs = []
    ys = []
    obj_ids: list[str] = []
    bands = None
    img_size = None

    for f in files:
        data = torch.load(f, map_location="cpu")
        xs.append(data["X"])
        ys.append(data["y"])
        obj_ids.extend(data.get("obj_ids", []))
        bands = data.get("bands", bands)
        img_size = data.get("img_size", img_size)

    X = torch.cat(xs, dim=0)
    y = torch.cat(ys, dim=0)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    torch.save(
        {
            "X": X,
            "y": y,
            "obj_ids": obj_ids,
            "bands": bands,
            "img_size": img_size,
        },
        out_path,
    )

    print(f"Saved: {out_path}")
    print(f"X: {tuple(X.shape)} {X.dtype}")
    print(f"y: {tuple(y.shape)} {y.dtype}")
    print(f"count: {X.shape[0]}")


if __name__ == "__main__":
    main()
