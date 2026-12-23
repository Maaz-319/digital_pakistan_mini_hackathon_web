#!/usr/bin/env python3
"""Serve the demo app and its sample catalog from SQLite using only Python's stdlib."""

from __future__ import annotations

import json
import logging
import sqlite3
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

APP_DIR = Path(__file__).resolve().parent
DATABASE = APP_DIR.parent / "sample-data" / "sahi_daam_demo.sqlite3"
HOST = "127.0.0.1"
PORT = 8000

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")


def read_catalog() -> dict:
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    try:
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
                "imageCredit": row["image_credit"],
                "imageSource": row["image_source"],
            }
            for row in connection.execute(
                """SELECT id, name, name_ur, category, unit, sample_dc_rate, image_path,
                          image_credit, image_source
                   FROM products ORDER BY rowid"""
            )
        ]
        vendors = []
        for row in connection.execute(
            """SELECT id, name, owner, area, rating, review_count, sample_distance_km,
                      offers_delivery, bio, profile_image_path, profile_credit, profile_source,
                      banner_image_path, banner_credit, banner_source, demo_phone
               FROM vendors ORDER BY name"""
        ):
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
                    "rating": row["rating"],
                    "reviews": row["review_count"],
                    "sampleDistanceKm": row["sample_distance_km"],
                    "delivery": bool(row["offers_delivery"]),
                    "bio": row["bio"],
                    "profileImage": row["profile_image_path"],
                    "profileCredit": row["profile_credit"],
                    "profileSource": row["profile_source"],
                    "bannerImage": row["banner_image_path"],
                    "bannerCredit": row["banner_credit"],
                    "bannerSource": row["banner_source"],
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


class SahiDaamHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(APP_DIR), **kwargs)

    def do_GET(self) -> None:
        if urlsplit(self.path).path != "/api/catalog":
            super().do_GET()
            return

        try:
            response = json.dumps(read_catalog(), ensure_ascii=False).encode("utf-8")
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

        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(response)))
        self.end_headers()
        self.wfile.write(response)


def main() -> None:
    if not DATABASE.is_file():
        raise SystemExit(
            f"Missing sample database: {DATABASE}\n"
            "Build it with: python3 ../sample-data/seed_catalog.py"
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
