"""Automated tests for localbox_batch_image.py (PJ-002 PBI-004)."""

from __future__ import annotations

import csv
from pathlib import Path
import sys
import tempfile
import unittest

from PIL import Image

PACK_DIR = Path(__file__).resolve().parent
if str(PACK_DIR) not in sys.path:
    sys.path.insert(0, str(PACK_DIR))

import localbox_batch_image as batch  # noqa: E402


class TestBatchImagePack(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.input_dir = self.root / "input_photos"
        self.sub_dir = self.input_dir / "nested"
        self.sub_dir.mkdir(parents=True, exist_ok=True)

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def _create_jpeg_with_exif(self, path: Path, size: tuple[int, int]) -> None:
        img = Image.new("RGB", size, color=(30, 120, 220))
        exif = img.getexif()
        exif[0x010F] = "TestCameraMaker"  # Make
        exif[0x0110] = "Model-X"  # Model
        exif[0x0131] = "SecretSoftware"  # Software
        img.save(path, format="JPEG", exif=exif.tobytes(), quality=95)

    def _create_transparent_png(self, path: Path, size: tuple[int, int]) -> None:
        img = Image.new("RGBA", size, color=(200, 50, 50, 128))
        img.save(path, format="PNG")

    def test_webp_conversion_strips_exif_and_resizes(self) -> None:
        src_jpg = self.input_dir / "sample.jpg"
        self._create_jpeg_with_exif(src_jpg, (2400, 1200))

        # Verify source really has EXIF before conversion
        with Image.open(src_jpg) as orig:
            self.assertGreater(len(orig.getexif()), 0)

        out_dir = self.root / "out_webp"
        records = batch.process_batch(
            input_dir=self.input_dir,
            output_dir=out_dir,
            target_format="webp",
            quality=80,
            max_width=1200,
            recursive=False,
        )
        self.assertEqual(len(records), 1)
        rec = records[0]
        self.assertEqual(rec.status, "converted")
        self.assertEqual(rec.width, 1200)
        self.assertEqual(rec.height, 600)
        self.assertTrue(rec.destination.exists())

        with Image.open(rec.destination) as converted:
            self.assertEqual(converted.format, "WEBP")
            self.assertEqual(converted.size, (1200, 600))
            self.assertEqual(len(converted.getexif()), 0)

    def test_recursive_keep_tree_transparent_png_to_jpeg_and_error_resilience(self) -> None:
        src_jpg = self.input_dir / "top.jpg"
        src_png = self.sub_dir / "alpha.png"
        broken = self.sub_dir / "corrupted.jpg"
        self._create_jpeg_with_exif(src_jpg, (800, 600))
        self._create_transparent_png(src_png, (1000, 500))
        broken.write_bytes(b"not-a-real-image")

        out_dir = self.root / "out_jpeg"
        csv_path = self.root / "report.csv"
        records = batch.process_batch(
            input_dir=self.input_dir,
            output_dir=out_dir,
            target_format="jpeg",
            quality=85,
            max_width=1600,
            recursive=True,
            keep_tree=True,
            prefix="clean_",
            report_csv=csv_path,
        )
        by_name = {r.source.name: r for r in records}
        self.assertEqual(by_name["top.jpg"].status, "converted")
        self.assertEqual(by_name["alpha.png"].status, "converted")
        self.assertEqual(by_name["corrupted.jpg"].status, "error")

        expected_nested = out_dir / "nested" / "clean_alpha.jpg"
        self.assertTrue(expected_nested.exists())
        with Image.open(expected_nested) as out_img:
            self.assertEqual(out_img.format, "JPEG")
            self.assertEqual(out_img.mode, "RGB")
            self.assertEqual(len(out_img.getexif()), 0)

        self.assertTrue(csv_path.exists())
        with csv_path.open("r", encoding="utf-8-sig") as fh:
            rows = list(csv.reader(fh))
        self.assertEqual(len(rows), 4)  # header + 3 files

    def test_skip_existing_without_overwrite_and_dry_run(self) -> None:
        src_jpg = self.input_dir / "photo.jpg"
        self._create_jpeg_with_exif(src_jpg, (600, 400))
        out_dir = self.root / "out_dry"

        dry_records = batch.process_batch(
            input_dir=self.input_dir,
            output_dir=out_dir,
            target_format="webp",
            dry_run=True,
        )
        self.assertEqual(dry_records[0].status, "dry-run")
        self.assertFalse(out_dir.exists())

        first = batch.process_batch(
            input_dir=self.input_dir,
            output_dir=out_dir,
            target_format="webp",
        )
        self.assertEqual(first[0].status, "converted")

        second = batch.process_batch(
            input_dir=self.input_dir,
            output_dir=out_dir,
            target_format="webp",
            overwrite=False,
        )
        self.assertEqual(second[0].status, "skipped")

        third = batch.process_batch(
            input_dir=self.input_dir,
            output_dir=out_dir,
            target_format="webp",
            overwrite=True,
        )
        self.assertEqual(third[0].status, "converted")


if __name__ == "__main__":
    unittest.main()
