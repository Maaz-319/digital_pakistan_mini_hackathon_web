#!/usr/bin/env python3
"""Serve the demo app and its sample catalog from SQLite using only Python's stdlib."""

from __future__ import annotations

import base64
import binascii
import json
import logging
import math
import os
import sqlite3
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

APP_DIR = Path(__file__).resolve().parent
DATABASE = APP_DIR / "sample-data" / "sahi_daam_demo.sqlite3"
USER_DATA_DIR = APP_DIR / "user-data"
REVIEW_DATABASE = Path(
    os.environ.get(
        "SAHI_DAAM_REVIEW_DATABASE",
        str(USER_DATA_DIR / "reviews.sqlite3"),
    )
)
HOST = os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", "8000"))
MAX_RECEIPT_BYTES = 2 * 1024 * 1024
MAX_REVIEW_BODY_BYTES = 3 * 1024 * 1024
MAX_FEEDBACK_LENGTH = 1000
RECEIPT_SIGNATURES = {
    "image/jpeg": lambda image: image.startswith(b"\xff\xd8\xff"),
    "image/png": lambda image: image.startswith(b"\x89PNG\r\n\x1a\n"),
    "image/webp": lambda image: image.startswith(b"RIFF") and image[8:12] == b"WEBP",
}

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")


class ReviewRequestError(Exception):
    def __init__(self, status: int, code: str):
        super().__init__(code)
        self.status = status
        self.code = code


def connect_database() -> sqlite3.Connection:
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def connect_review_database() -> sqlite3.Connection:
    REVIEW_DATABASE.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(REVIEW_DATABASE)
    connection.row_factory = sqlite3.Row
    connection.execute(
        """CREATE TABLE IF NOT EXISTS customer_reviews (
               id INTEGER PRIMARY KEY AUTOINCREMENT,
               vendor_id TEXT NOT NULL,
               rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
               feedback TEXT NOT NULL CHECK (length(trim(feedback)) BETWEEN 1 AND 1000),
               receipt_mime_type TEXT NOT NULL
                   CHECK (receipt_mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
               receipt_image BLOB NOT NULL,
               created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
           )"""
    )
    connection.execute(
        "CREATE INDEX IF NOT EXISTS idx_customer_reviews_vendor ON customer_reviews(vendor_id)"
    )
    connection.commit()
    return connection


def vendor_rating(
    catalog: sqlite3.Connection,
    reviews: sqlite3.Connection,
    vendor_id: str,
) -> tuple[float, int] | None:
    vendor = catalog.execute(
        "SELECT rating, review_count FROM vendors WHERE id = ?", (vendor_id,)
    ).fetchone()
    if vendor is None:
        return None

    submitted = reviews.execute(
        "SELECT COUNT(*) AS count, COALESCE(SUM(rating), 0) AS total FROM customer_reviews WHERE vendor_id = ?",
        (vendor_id,),
    ).fetchone()
    sample_count = int(vendor["review_count"])
    submitted_count = int(submitted["count"])
    total_count = sample_count + submitted_count
    if total_count == 0:
        return 0.0, 0
    total_score = float(vendor["rating"]) * sample_count + int(submitted["total"])
    return total_score / total_count, total_count


def read_catalog() -> dict:
    connection = connect_database()
    review_connection: sqlite3.Connection | None = None
    try:
        review_connection = connect_review_database()
        meta = {
            row["key"]: row["value"]
            for row in connection.execute("SELECT key, value FROM catalog_meta")
        }
        products = [
            {
                "id": row["id"],
                "name": row["name"],
                "nameUr": row["name_ur"],
                "category": row["category"],
                "unit": row["unit"],
                "dc": row["sample_dc_rate"],
                "image": row["image_path"],
            }
            for row in connection.execute(
                """SELECT id, name, name_ur, category, unit, sample_dc_rate, image_path
                   FROM products ORDER BY rowid"""
            )
        ]
        vendors = []
        for row in connection.execute(
            """SELECT id, name, owner, area, rating, review_count, sample_distance_km,
                      offers_delivery, bio, profile_image_path, banner_image_path, demo_phone
               FROM vendors ORDER BY name"""
        ):
            rating_summary = vendor_rating(connection, review_connection, row["id"])
            if rating_summary is None:
                raise sqlite3.DatabaseError(f"Vendor rating missing for {row['id']}")
            rating, review_count = rating_summary
            prices = {
                price["product_id"]: price["price"]
                for price in connection.execute(
                    "SELECT product_id, price FROM vendor_products WHERE vendor_id = ?",
                    (row["id"],),
                )
            }
            vendors.append(
                {
                    "id": row["id"],
                    "name": row["name"],
                    "owner": row["owner"],
                    "area": row["area"],
                    "rating": rating,
                    "reviews": review_count,
                    "sampleDistanceKm": row["sample_distance_km"],
                    "delivery": bool(row["offers_delivery"]),
                    "bio": row["bio"],
                    "profileImage": row["profile_image_path"],
                    "bannerImage": row["banner_image_path"],
                    "demoPhone": row["demo_phone"],
                    "prices": prices,
                }
            )
        return {
            "rateDate": meta["rate_date"],
            "rateSource": meta["rate_source"],
            "products": products,
            "vendors": vendors,
        }
    finally:
        connection.close()
        if review_connection is not None:
            review_connection.close()


def save_review(payload: object) -> dict:
    if not isinstance(payload, dict):
        raise ReviewRequestError(400, "invalid_review")

    vendor_id = payload.get("vendorId")
    if not isinstance(vendor_id, str) or not vendor_id or len(vendor_id) > 100:
        raise ReviewRequestError(400, "invalid_vendor")

    rating_value = payload.get("rating")
    if isinstance(rating_value, bool) or str(rating_value) not in {"1", "2", "3", "4", "5"}:
        raise ReviewRequestError(400, "invalid_rating")
    rating = int(rating_value)

    feedback = payload.get("feedback")
    if not isinstance(feedback, str):
        raise ReviewRequestError(400, "invalid_feedback")
    feedback = feedback.strip()
    if not feedback or len(feedback) > MAX_FEEDBACK_LENGTH:
        raise ReviewRequestError(400, "invalid_feedback")

    receipt = payload.get("receipt")
    if not isinstance(receipt, dict):
        raise ReviewRequestError(400, "invalid_receipt")
    mime_type = receipt.get("mimeType")
    encoded_image = receipt.get("data")
    if mime_type not in RECEIPT_SIGNATURES or not isinstance(encoded_image, str):
        raise ReviewRequestError(400, "invalid_receipt")
    if len(encoded_image) > math.ceil(MAX_RECEIPT_BYTES / 3) * 4:
        raise ReviewRequestError(413, "receipt_too_large")
    try:
        image = base64.b64decode(encoded_image, validate=True)
    except (binascii.Error, ValueError):
        raise ReviewRequestError(400, "invalid_receipt") from None
    if not image or len(image) > MAX_RECEIPT_BYTES:
        raise ReviewRequestError(413 if image else 400, "receipt_too_large" if image else "invalid_receipt")
    if not RECEIPT_SIGNATURES[mime_type](image):
        raise ReviewRequestError(400, "invalid_receipt")

    catalog_connection = connect_database()
    review_connection: sqlite3.Connection | None = None
    try:
        review_connection = connect_review_database()
        if catalog_connection.execute(
            "SELECT 1 FROM vendors WHERE id = ?", (vendor_id,)
        ).fetchone() is None:
            raise ReviewRequestError(404, "vendor_not_found")
        review_connection.execute(
            """INSERT INTO customer_reviews
               (vendor_id, rating, feedback, receipt_mime_type, receipt_image)
               VALUES (?, ?, ?, ?, ?)""",
            (vendor_id, rating, feedback, mime_type, image),
        )
        review_connection.commit()
        summary = vendor_rating(catalog_connection, review_connection, vendor_id)
        if summary is None:
            raise RuntimeError("The vendor disappeared after saving a review")
        average_rating, review_count = summary
        return {"vendorId": vendor_id, "rating": average_rating, "reviews": review_count}
    finally:
        catalog_connection.close()
        if review_connection is not None:
            review_connection.close()


class SahiDaamHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(APP_DIR), **kwargs)

    def _send_json(self, status: int, body: dict) -> None:
        response = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(response)))
        self.end_headers()
        self.wfile.write(response)

    def send_head(self):
        private_directory = USER_DATA_DIR.resolve()
        requested_path = Path(super().translate_path(self.path))
        resolved_path = requested_path.resolve()
        if (
            requested_path == USER_DATA_DIR
            or USER_DATA_DIR in requested_path.parents
            or resolved_path == private_directory
            or private_directory in resolved_path.parents
        ):
            self.send_error(404, "File not found")
            return None
        return super().send_head()

    def do_GET(self) -> None:
        if urlsplit(self.path).path != "/api/catalog":
            super().do_GET()
            return

        try:
            catalog = read_catalog()
        except (OSError, sqlite3.Error, KeyError) as error:
            logging.exception("Could not read the sample SQLite catalog")
            message = json.dumps(
                {"error": "Sample catalog unavailable. Run sample-data/seed_catalog.py."}
            ).encode("utf-8")
            self.send_response(503)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(message)))
            self.end_headers()
            self.wfile.write(message)
            return

        self._send_json(200, catalog)

    def do_POST(self) -> None:
        if urlsplit(self.path).path != "/api/reviews":
            self._send_json(404, {"error": "not_found"})
            return

        if self.headers.get_content_type() != "application/json":
            self._send_json(415, {"error": "content_type"})
            return
        try:
            content_length = int(self.headers.get("Content-Length", ""))
        except ValueError:
            self._send_json(400, {"error": "invalid_content_length"})
            return
        if content_length <= 0:
            self._send_json(400, {"error": "empty_body"})
            return
        if content_length > MAX_REVIEW_BODY_BYTES:
            self._send_json(413, {"error": "review_too_large"})
            return

        body = self.rfile.read(content_length)
        if len(body) != content_length:
            self._send_json(400, {"error": "incomplete_body"})
            return
        try:
            payload = json.loads(body.decode("utf-8"))
            response = save_review(payload)
        except (UnicodeDecodeError, json.JSONDecodeError):
            self._send_json(400, {"error": "invalid_json"})
        except ReviewRequestError as error:
            self._send_json(error.status, {"error": error.code})
        except (OSError, sqlite3.Error):
            logging.exception("Could not save the customer review")
            self._send_json(500, {"error": "review_unavailable"})
        else:
            self._send_json(201, response)


def main() -> None:
    if not DATABASE.is_file():
        raise SystemExit(
            f"Missing sample database: {DATABASE}\n"
            "Build it with: python3 sample-data/seed_catalog.py"
        )

    server = ThreadingHTTPServer((HOST, PORT), SahiDaamHandler)
    print(f"Sahi Daam demo: http://{HOST}:{PORT}/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping Sahi Daam demo server.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
