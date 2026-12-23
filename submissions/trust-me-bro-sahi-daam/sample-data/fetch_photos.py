#!/usr/bin/env python3
"""Download the Unsplash-licensed demo photos listed in photo-sources.json."""

from __future__ import annotations

import json
import sys
from pathlib import Path
from urllib.error import URLError
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from urllib.request import Request, urlopen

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
    request = Request(
        image_url(source),
        headers={"User-Agent": "SahiDaamDemo/1.0", "Accept": "image/jpeg"},
    )
    try:
        with urlopen(request, timeout=30) as response:
            content_type = response.headers.get_content_type()
            payload = response.read(MAX_IMAGE_BYTES + 1)
    except (OSError, URLError) as error:
        raise RuntimeError(f"Could not download {source['sourcePage']}: {error}") from error

    if content_type != "image/jpeg" or not payload.startswith(b"\xff\xd8"):
        raise RuntimeError(f"Unexpected image response for {source['sourcePage']}: {content_type}")
    if len(payload) > MAX_IMAGE_BYTES:
        raise RuntimeError(f"Image exceeds {MAX_IMAGE_BYTES} bytes: {source['sourcePage']}")

    destination.write_bytes(payload)
    return len(payload)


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
