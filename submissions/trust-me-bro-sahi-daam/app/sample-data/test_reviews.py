from __future__ import annotations

import base64
import sys
import tempfile
import unittest
from pathlib import Path

APP_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(APP_DIR))
import server


class ReviewPersistenceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary_directory = tempfile.TemporaryDirectory()
        self.original_review_database = server.REVIEW_DATABASE
        server.REVIEW_DATABASE = Path(self.temporary_directory.name) / "reviews.sqlite3"

    def tearDown(self) -> None:
        server.REVIEW_DATABASE = self.original_review_database
        self.temporary_directory.cleanup()

    def review_payload(self, rating: str = "1", vendor_id: str = "al-madina") -> dict:
        image = (APP_DIR / "assets" / "products" / "tomato.jpg").read_bytes()
        return {
            "vendorId": vendor_id,
            "rating": rating,
            "feedback": "Fresh produce and quick service.",
            "receipt": {
                "mimeType": "image/jpeg",
                "data": base64.b64encode(image).decode("ascii"),
            },
        }

    def test_review_updates_aggregate_rating_and_count(self) -> None:
        initial_vendor = next(
            vendor for vendor in server.read_catalog()["vendors"] if vendor["id"] == "al-madina"
        )
        result = server.save_review(self.review_payload())
        updated_vendor = next(
            vendor for vendor in server.read_catalog()["vendors"] if vendor["id"] == "al-madina"
        )

        expected_rating = (
            initial_vendor["rating"] * initial_vendor["reviews"] + 1
        ) / (initial_vendor["reviews"] + 1)
        self.assertAlmostEqual(result["rating"], expected_rating)
        self.assertEqual(updated_vendor["rating"], result["rating"])
        self.assertEqual(updated_vendor["reviews"], initial_vendor["reviews"] + 1)
        self.assertNotIn("receipt_image", updated_vendor)
        self.assertNotIn("feedback", updated_vendor)

    def test_low_volume_vendor_rating_drops_after_low_score(self) -> None:
        vendor_id = "bedian-road-kiryana"
        initial_vendor = next(
            vendor for vendor in server.read_catalog()["vendors"] if vendor["id"] == vendor_id
        )
        result = server.save_review(self.review_payload("1", vendor_id))

        self.assertEqual(initial_vendor["reviews"], 3)
        self.assertLess(round(result["rating"], 1), round(initial_vendor["rating"], 1))
        self.assertEqual(result["reviews"], 4)

    def test_low_volume_vendor_rating_rises_after_high_score(self) -> None:
        vendor_id = "bedian-road-kiryana"
        initial_vendor = next(
            vendor for vendor in server.read_catalog()["vendors"] if vendor["id"] == vendor_id
        )
        result = server.save_review(self.review_payload("5", vendor_id))

        self.assertEqual(initial_vendor["reviews"], 3)
        self.assertGreater(round(result["rating"], 1), round(initial_vendor["rating"], 1))
        self.assertEqual(result["reviews"], 4)

    def test_invalid_ratings_and_receipts_are_rejected(self) -> None:
        invalid_rating = self.review_payload("6")
        with self.assertRaises(server.ReviewRequestError) as rating_error:
            server.save_review(invalid_rating)
        self.assertEqual(rating_error.exception.code, "invalid_rating")

        invalid_receipt = self.review_payload()
        invalid_receipt["receipt"]["mimeType"] = "image/png"
        with self.assertRaises(server.ReviewRequestError) as receipt_error:
            server.save_review(invalid_receipt)
        self.assertEqual(receipt_error.exception.code, "invalid_receipt")

        connection = server.connect_review_database()
        try:
            self.assertEqual(
                connection.execute("SELECT COUNT(*) FROM customer_reviews").fetchone()[0],
                0,
            )
        finally:
            connection.close()


if __name__ == "__main__":
    unittest.main()
