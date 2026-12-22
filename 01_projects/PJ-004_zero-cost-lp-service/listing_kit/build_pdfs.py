#!/usr/bin/env python3
"""Export PJ-004 listing_kit HTML guides to PDFs via headless Chrome/Edge."""

from pathlib import Path
import os
import re
import subprocess
import sys

KIT_DIR = Path(__file__).resolve().parent

TARGETS = [
    (KIT_DIR / "04_CLIENT_QUICK_GUIDE.html", KIT_DIR / "04_CLIENT_QUICK_GUIDE.pdf"),
    (KIT_DIR / "booth_download" / "はじめに.html", KIT_DIR / "booth_download" / "はじめに.pdf"),
]

BROWSER_CANDIDATES = [
    Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"),
    Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
]


def find_browser() -> Path:
    for path in BROWSER_CANDIDATES:
        if path.exists():
            return path
    raise FileNotFoundError("Chrome or Edge executable not found.")


def inspect_pdf(pdf_path: Path) -> None:
    data = pdf_path.read_bytes()
    pages = len(re.findall(rb"/Type\s*/Page(?![sA-Za-z])", data))
    uris = sorted(set(m.decode("latin-1", errors="replace") for m in re.findall(rb"/URI\s*\(([^)]+)\)", data)))
    print(f"OK: {pdf_path.name} | {len(data):,} bytes | ~{pages} pages")
    print(f"  URIs ({len(uris)}):")
    for uri in uris:
        print(f"    - {uri}")


def export_pdf(browser: Path, html_path: Path, pdf_path: Path) -> None:
    if not html_path.exists():
        raise FileNotFoundError(f"Source HTML missing: {html_path}")

    # Use an ASCII temp filename in the target folder to avoid Windows ANSI path issues.
    tmp_pdf = pdf_path.parent / f"_tmp_export_{abs(hash(pdf_path.name))}.pdf"
    if tmp_pdf.exists():
        tmp_pdf.unlink()

    cmd = [
        str(browser),
        "--headless=new",
        "--disable-gpu",
        "--no-pdf-header-footer",
        "--virtual-time-budget=5000",
        f"--print-to-pdf={tmp_pdf}",
        html_path.resolve().as_uri(),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if res.returncode != 0 or not tmp_pdf.exists() or tmp_pdf.stat().st_size == 0:
        print(f"STDERR for {html_path.name}:\n{res.stderr}", file=sys.stderr)
        raise RuntimeError(f"Failed to export PDF for {html_path}")

    os.replace(tmp_pdf, pdf_path)
    inspect_pdf(pdf_path)


def main() -> None:
    browser = find_browser()
    print(f"Using browser: {browser}")
    for html_path, pdf_path in TARGETS:
        export_pdf(browser, html_path, pdf_path)


if __name__ == "__main__":
    main()
