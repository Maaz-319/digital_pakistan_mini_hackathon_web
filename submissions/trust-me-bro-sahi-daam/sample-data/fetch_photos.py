#!/usr/bin/env python3
"""Download the Unsplash-licensed demo photos listed in photo-sources.json."""

from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent
APP = PROJECT / "app"
SOURCES_FILE = HERE / "photo-sources.json"
MAX_IMAGE_BYTES = 5 * 1024 * 1024


def image_url(source: dict) -> str:
    parts = urlsplit(source["sourceImage"])
    if parts.scheme != "https" or parts.hostname != "images.unsplash.com":
        raise ValueError(f"Unexpected image host: {source['sourceImage']}")

    params = dict(parse_qsl(parts.query))
    if source["assetPath"].startswith("assets/vendors/") and "-banner." in source["assetPath"]:
        params.update({"fit": "crop", "w": "1200", "h": "480"})
    else:
        params.update({"fit": "crop", "w": "480", "h": "480"})
    params.update({"fm": "jpg", "q": "76"})
    return urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(params), ""))


def download(source: dict) -> int:
    destination = APP / source["assetPath"]
    destination.parent.mkdir(parents=True, exist_ok=True)
    temporary_path = None
    try:
        with tempfile.NamedTemporaryFile(dir=destination.parent, suffix=".download", delete=False) as temporary:
            temporary_path = Path(temporary.name)

        response = subprocess.run(
            [
                "curl", "-fsS", "--max-time", "30",
                "--max-filesize", str(MAX_IMAGE_BYTES),
                "-H", "User-Agent: SahiDaamDemo/1.0",
                "-H", "Accept: image/jpeg",
                "-o", str(temporary_path),
                "-w", "%{content_type}",
                image_url(source),
            ],
            check=True,
            capture_output=True,
            text=True,
        )
        content_type = response.stdout
        payload = temporary_path.read_bytes()
        if content_type != "image/jpeg" or not payload.startswith(b"\xff\xd8"):
            raise RuntimeError(f"Unexpected image response for {source['sourcePage']}: {content_type}")
        if len(payload) > MAX_IMAGE_BYTES:
            raise RuntimeError(f"Image exceeds {MAX_IMAGE_BYTES} bytes: {source['sourcePage']}")

        os.replace(temporary_path, destination)
        temporary_path = None
        return len(payload)
    except (OSError, subprocess.CalledProcessError) as error:
        detail = error.stderr.strip() if isinstance(error, subprocess.CalledProcessError) and error.stderr else str(error)
        raise RuntimeError(f"Could not download {source['sourcePage']}: {detail}") from error
    finally:
        if temporary_path is not None:
            temporary_path.unlink(missing_ok=True)


def main() -> int:
    sources = json.loads(SOURCES_FILE.read_text(encoding="utf-8"))
    failures = []
    total_bytes = 0
    for source in sources:
        try:
            size = download(source)
            total_bytes += size
            print(f"Downloaded {source['assetPath']} ({size // 1024} KiB)")
        except (KeyError, ValueError, RuntimeError) as error:
            failures.append(str(error))

    if failures:
        print("\nImage download errors:", file=sys.stderr)
        for failure in failures:
            print(f"- {failure}", file=sys.stderr)
        return 1

    print(f"\nDownloaded {len(sources)} photos ({total_bytes // 1024} KiB total).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
