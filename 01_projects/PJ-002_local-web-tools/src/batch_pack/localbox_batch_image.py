"""LocalBox Batch Image Converter (PJ-002 PBI-004).

Completely local batch image conversion, resizing, and EXIF/GPS metadata removal.
Requires Pillow (PIL).
"""

from __future__ import annotations

import argparse
import csv
from dataclasses import dataclass
from pathlib import Path
import sys
from typing import Iterable

try:
    from PIL import Image, ImageOps
except ImportError:
    print(
        "[ERROR] Pillow が見つかりません。次のコマンドでインストールしてください:\n"
        "  pip install Pillow",
        file=sys.stderr,
    )
    raise SystemExit(1)

SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"}
FORMAT_EXTENSIONS = {"webp": ".webp", "jpeg": ".jpg", "png": ".png"}
PIL_FORMATS = {"webp": "WEBP", "jpeg": "JPEG", "png": "PNG"}


@dataclass
class ProcessRecord:
    """Single image conversion outcome."""

    source: Path
    destination: Path
    status: str  # "converted" | "skipped" | "dry-run" | "error"
    before_bytes: int = 0
    after_bytes: int = 0
    width: int = 0
    height: int = 0
    message: str = ""


def iter_image_files(input_dir: Path, recursive: bool) -> Iterable[Path]:
    """Yield supported image files in deterministic sorted order."""
    iterator = input_dir.rglob("*") if recursive else input_dir.iterdir()
    files = [
        p
        for p in iterator
        if p.is_file() and p.suffix.lower() in SUPPORTED_EXTENSIONS
    ]
    return sorted(files)


def calc_resized_dimensions(
    width: int,
    height: int,
    max_width: int,
    max_height: int,
) -> tuple[int, int]:
    """Compute target dimensions preserving aspect ratio without upscaling."""
    scale = 1.0
    if max_width > 0 and width > max_width:
        scale = min(scale, max_width / width)
    if max_height > 0 and height > max_height:
        scale = min(scale, max_height / height)
    if scale >= 1.0:
        return width, height
    new_w = max(1, round(width * scale))
    new_h = max(1, round(height * scale))
    return new_w, new_h


def prepare_clean_image(
    img: Image.Image,
    target_format: str,
    max_width: int,
    max_height: int,
) -> Image.Image:
    """Normalize orientation, resize, convert color mode, and strip all metadata."""
    oriented = ImageOps.exif_transpose(img)
    new_w, new_h = calc_resized_dimensions(
        oriented.width, oriented.height, max_width=max_width, max_height=max_height
    )
    if (new_w, new_h) != (oriented.width, oriented.height):
        resampling = getattr(Image, "Resampling", Image).LANCZOS
        oriented = oriented.resize((new_w, new_h), resampling)

    if target_format == "jpeg":
        if oriented.mode in ("RGBA", "LA") or (
            oriented.mode == "P" and "transparency" in oriented.info
        ):
            rgba = oriented.convert("RGBA")
            bg = Image.new("RGB", rgba.size, (255, 255, 255))
            bg.paste(rgba, mask=rgba.split()[3])
            converted = bg
        elif oriented.mode != "RGB":
            converted = oriented.convert("RGB")
        else:
            converted = oriented
    else:
        if oriented.mode == "P":
            converted = (
                oriented.convert("RGBA")
                if "transparency" in oriented.info
                else oriented.convert("RGB")
            )
        elif oriented.mode not in ("RGB", "RGBA", "L"):
            converted = oriented.convert("RGBA" if "A" in oriented.mode else "RGB")
        else:
            converted = oriented

    # Recreate from raw pixel bytes so EXIF/GPS/XMP/tEXt metadata is completely stripped.
    return Image.frombytes(converted.mode, converted.size, converted.tobytes())


def build_destination_path(
    src: Path,
    input_root: Path,
    output_root: Path,
    target_format: str,
    keep_tree: bool,
    prefix: str,
) -> Path:
    """Build output file path while optionally preserving subfolder hierarchy."""
    ext = FORMAT_EXTENSIONS[target_format]
    out_name = f"{prefix}{src.stem}{ext}"
    if keep_tree:
        rel_parent = src.parent.relative_to(input_root)
        return output_root / rel_parent / out_name
    return output_root / out_name


def process_batch(
    input_dir: Path,
    output_dir: Path | None = None,
    target_format: str = "webp",
    quality: int = 85,
    max_width: int = 1600,
    max_height: int = 0,
    recursive: bool = True,
    keep_tree: bool = True,
    prefix: str = "",
    overwrite: bool = False,
    dry_run: bool = False,
    report_csv: Path | None = None,
) -> list[ProcessRecord]:
    """Run batch conversion on all supported images in input_dir."""
    if not input_dir.exists() or not input_dir.is_dir():
        raise FileNotFoundError(f"入力フォルダが見つかりません: {input_dir}")
    if target_format not in PIL_FORMATS:
        raise ValueError(f"未対応の出力形式です: {target_format}")
    if not (1 <= quality <= 100):
        raise ValueError("quality は 1〜100 の間で指定してください。")

    resolved_out = output_dir or (input_dir.parent / f"{input_dir.name}_{target_format}")
    files = list(iter_image_files(input_dir, recursive=recursive))
    records: list[ProcessRecord] = []

    for src in files:
        dest = build_destination_path(
            src=src,
            input_root=input_dir,
            output_root=resolved_out,
            target_format=target_format,
            keep_tree=keep_tree,
            prefix=prefix,
        )
        before_bytes = src.stat().st_size

        if dest.exists() and not overwrite:
            records.append(
                ProcessRecord(
                    source=src,
                    destination=dest,
                    status="skipped",
                    before_bytes=before_bytes,
                    message="既存ファイルのためスキップ (--overwrite で上書き可能)",
                )
            )
            continue

        if dry_run:
            records.append(
                ProcessRecord(
                    source=src,
                    destination=dest,
                    status="dry-run",
                    before_bytes=before_bytes,
                    message="ドライラン (保存なし)",
                )
            )
            continue

        try:
            with Image.open(src) as img:
                clean = prepare_clean_image(
                    img,
                    target_format=target_format,
                    max_width=max_width,
                    max_height=max_height,
                )
            dest.parent.mkdir(parents=True, exist_ok=True)
            save_kwargs: dict[str, object] = {}
            if target_format in ("webp", "jpeg"):
                save_kwargs["quality"] = quality
                save_kwargs["optimize"] = True
            else:
                save_kwargs["optimize"] = True
            clean.save(dest, format=PIL_FORMATS[target_format], **save_kwargs)
            after_bytes = dest.stat().st_size
            records.append(
                ProcessRecord(
                    source=src,
                    destination=dest,
                    status="converted",
                    before_bytes=before_bytes,
                    after_bytes=after_bytes,
                    width=clean.width,
                    height=clean.height,
                    message="OK (EXIF除去済み)",
                )
            )
        except Exception as exc:
            records.append(
                ProcessRecord(
                    source=src,
                    destination=dest,
                    status="error",
                    before_bytes=before_bytes,
                    message=str(exc),
                )
            )

    if report_csv is not None:
        report_csv.parent.mkdir(parents=True, exist_ok=True)
        with report_csv.open("w", encoding="utf-8-sig", newline="") as fh:
            writer = csv.writer(fh)
            writer.writerow(
                [
                    "status",
                    "source",
                    "destination",
                    "before_bytes",
                    "after_bytes",
                    "width",
                    "height",
                    "message",
                ]
            )
            for rec in records:
                writer.writerow(
                    [
                        rec.status,
                        str(rec.source),
                        str(rec.destination),
                        rec.before_bytes,
                        rec.after_bytes,
                        rec.width,
                        rec.height,
                        rec.message,
                    ]
                )

    return records


def format_bytes(num_bytes: int) -> str:
    """Format byte size cleanly."""
    if num_bytes < 1024:
        return f"{num_bytes} B"
    if num_bytes < 1024 * 1024:
        return f"{num_bytes / 1024:.1f} KB"
    return f"{num_bytes / (1024 * 1024):.2f} MB"


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="LocalBox Batch Image Converter (完全ローカル一括変換・リサイズ・EXIF削除)"
    )
    parser.add_argument("input_dir", type=Path, help="変換元画像が入っているフォルダ")
    parser.add_argument(
        "--output",
        type=Path,
        default=None,
        help="出力先フォルダ (省略時は <入力フォルダ>_<形式>)",
    )
    parser.add_argument(
        "--format",
        choices=("webp", "jpeg", "png"),
        default="webp",
        help="出力フォーマット (default: webp)",
    )
    parser.add_argument(
        "--quality",
        type=int,
        default=85,
        help="出力画質 1-100 (webp/jpeg用, default: 85)",
    )
    parser.add_argument(
        "--max-width",
        type=int,
        default=1600,
        help="最大横幅 px (0で無制限, default: 1600)",
    )
    parser.add_argument(
        "--max-height",
        type=int,
        default=0,
        help="最大縦幅 px (0で無制限, default: 0)",
    )
    parser.add_argument(
        "--recursive",
        action="store_true",
        help="サブフォルダ内の画像も再帰的に対象にする",
    )
    parser.add_argument(
        "--keep-tree",
        action="store_true",
        help="出力先にサブフォルダ構造を維持する",
    )
    parser.add_argument("--prefix", default="", help="出力ファイル名の接頭辞")
    parser.add_argument(
        "--overwrite",
        action="store_true",
        help="出力先に同名ファイルがある場合に上書きする",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="実ファイルを書かずに処理対象だけ確認する",
    )
    parser.add_argument(
        "--report-csv",
        type=Path,
        default=None,
        help="処理結果レポート CSV の出力パス",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    try:
        records = process_batch(
            input_dir=args.input_dir,
            output_dir=args.output,
            target_format=args.format,
            quality=args.quality,
            max_width=args.max_width,
            max_height=args.max_height,
            recursive=args.recursive,
            keep_tree=args.keep_tree,
            prefix=args.prefix,
            overwrite=args.overwrite,
            dry_run=args.dry_run,
            report_csv=args.report_csv,
        )
    except Exception as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1

    converted = [r for r in records if r.status == "converted"]
    skipped = [r for r in records if r.status == "skipped"]
    dry = [r for r in records if r.status == "dry-run"]
    errors = [r for r in records if r.status == "error"]

    total_before = sum(r.before_bytes for r in converted)
    total_after = sum(r.after_bytes for r in converted)
    savings = (
        round(((total_before - total_after) / total_before) * 100, 1)
        if total_before > 0
        else 0.0
    )

    print(
        f"[LocalBox Batch] 対象={len(records)}件 | 変換={len(converted)} | "
        f"スキップ={len(skipped)} | ドライラン={len(dry)} | エラー={len(errors)}"
    )
    if converted:
        print(
            f"[LocalBox Batch] 容量変化: {format_bytes(total_before)} -> "
            f"{format_bytes(total_after)} ({savings}% 削減 / EXIF除去済み)"
        )
    for err in errors:
        print(f"  [WARN] {err.source}: {err.message}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
