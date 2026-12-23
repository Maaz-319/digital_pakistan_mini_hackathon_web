#!/usr/bin/env python3
"""Rebuild the illustrative Sahi Daam SQLite catalog using bundled photo assets."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent
APP = PROJECT / "app"
DATABASE = HERE / "sahi_daam_demo.sqlite3"

PRODUCTS = [
    ("tomato", "Tomato", "ٹماٹر", "Produce", "kg", 120),
    ("potato", "Potato", "آلو", "Produce", "kg", 80),
    ("onion", "Onion", "پیاز", "Produce", "kg", 100),
    ("sugar", "Sugar", "چینی", "Staples", "kg", 150),
    ("basmati-rice", "Basmati rice", "باسمتی چاول", "Staples", "kg", 320),
    ("milk", "Milk", "دودھ", "Dairy", "litre", 220),
    ("eggs", "Eggs", "انڈے", "Dairy", "dozen", 360),
    ("garlic", "Garlic", "لہسن", "Produce", "kg", 420),
    ("green-chilli", "Green chilli", "ہری مرچ", "Produce", "kg", 160),
    ("capsicum", "Capsicum", "شملہ مرچ", "Produce", "kg", 240),
    ("carrot", "Carrot", "گاجر", "Produce", "kg", 90),
    ("lemon", "Lemon", "لیموں", "Produce", "kg", 240),
    ("apple", "Apple", "سیب", "Fruit", "kg", 320),
    ("banana", "Banana", "کیلا", "Fruit", "dozen", 180),
    ("mango", "Mango", "آم", "Fruit", "kg", 220),
    ("spinach", "Spinach", "پالک", "Produce", "kg", 70),
    ("cauliflower", "Cauliflower", "گوبھی", "Produce", "kg", 100),
    ("wheat-flour", "Wheat flour", "آٹا", "Staples", "kg", 140),
    ("masoor-lentils", "Masoor lentils", "مسور کی دال", "Staples", "kg", 300),
    ("cooking-oil", "Cooking oil", "کھانے کا تیل", "Staples", "litre", 550),
]

VENDORS = [
    {
        "id": "al-madina",
        "name": "Al-Madina Kiryana",
        "owner": "Aslam",
        "area": "Anarkali Bazaar",
        "rating": 4.9,
        "reviews": 128,
        "sample_distance_km": 0.8,
        "delivery": 1,
        "bio": "A neighborhood grocery serving fresh produce and everyday essentials.",
        "factor": 0.96,
    },
    {
        "id": "rehmat-store",
        "name": "Rehmat General Store",
        "owner": "Rashid",
        "area": "Urdu Bazaar",
        "rating": 4.8,
        "reviews": 96,
        "sample_distance_km": 2.7,
        "delivery": 0,
        "bio": "A local grocery offering everyday staples and household basics.",
        "factor": 1.0,
    },
    {
        "id": "green-basket",
        "name": "Green Basket Mart",
        "owner": "Sana",
        "area": "Garden Town",
        "rating": 4.7,
        "reviews": 84,
        "sample_distance_km": 4.9,
        "delivery": 1,
        "bio": "A neighborhood grocery with home delivery for everyday essentials.",
        "factor": 1.05,
    },
    {
        "id": "bismillah",
        "name": "Bismillah Fresh Foods",
        "owner": "Imran",
        "area": "Ichhra",
        "rating": 4.6,
        "reviews": 72,
        "sample_distance_km": 1.8,
        "delivery": 1,
        "bio": "Fresh produce and everyday groceries for the neighborhood.",
        "factor": 0.99,
    },
]

VENDORS.extend(
    [
        {
            "id": "gulberg-green-grocer",
            "name": "Gulberg Green Grocer",
            "owner": "Hamza",
            "area": "Gulberg",
            "rating": 4.8,
            "reviews": 118,
            "sample_distance_km": 0.9,
            "delivery": 1,
            "bio": "Fresh produce and pantry essentials for everyday shopping.",
            "factor": 0.98,
        },
        {
            "id": "mozang-corner-store",
            "name": "Mozang Corner Store",
            "owner": "Nadeem",
            "area": "Mozang",
            "rating": 4.5,
            "reviews": 47,
            "sample_distance_km": 1.1,
            "delivery": 0,
            "bio": "A neighborhood stop for produce, staples, and household basics.",
            "factor": 1.02,
        },
        {
            "id": "model-town-fresh-mart",
            "name": "Model Town Fresh Mart",
            "owner": "Areeba",
            "area": "Model Town",
            "rating": 4.7,
            "reviews": 93,
            "sample_distance_km": 1.4,
            "delivery": 1,
            "bio": "Daily groceries selected for freshness and value.",
            "factor": 0.97,
        },
        {
            "id": "township-grocery-hub",
            "name": "Township Grocery Hub",
            "owner": "Faisal",
            "area": "Township",
            "rating": 4.4,
            "reviews": 56,
            "sample_distance_km": 1.6,
            "delivery": 0,
            "bio": "Everyday groceries and kitchen staples in one place.",
            "factor": 1.04,
        },
        {
            "id": "faisal-town-family-store",
            "name": "Faisal Town Family Store",
            "owner": "Hira",
            "area": "Faisal Town",
            "rating": 4.6,
            "reviews": 72,
            "sample_distance_km": 2.0,
            "delivery": 1,
            "bio": "A family grocery shop with produce and household essentials.",
            "factor": 0.95,
        },
        {
            "id": "johar-town-pantry",
            "name": "Johar Town Pantry",
            "owner": "Usman",
            "area": "Johar Town",
            "rating": 4.9,
            "reviews": 164,
            "sample_distance_km": 2.2,
            "delivery": 1,
            "bio": "A well-stocked pantry for daily cooking and grocery needs.",
            "factor": 1.01,
        },
        {
            "id": "samanabad-kiryana",
            "name": "Samanabad Kiryana House",
            "owner": "Shahid",
            "area": "Samanabad",
            "rating": 4.3,
            "reviews": 39,
            "sample_distance_km": 2.4,
            "delivery": 0,
            "bio": "Local produce, grains, and everyday household supplies.",
            "factor": 1.05,
        },
        {
            "id": "shadman-daily-needs",
            "name": "Shadman Daily Needs",
            "owner": "Maham",
            "area": "Shadman",
            "rating": 4.6,
            "reviews": 87,
            "sample_distance_km": 2.9,
            "delivery": 1,
            "bio": "Fresh groceries and kitchen essentials with convenient delivery.",
            "factor": 0.99,
        },
        {
            "id": "muslim-town-bazaar-mart",
            "name": "Muslim Town Bazaar Mart",
            "owner": "Salman",
            "area": "Muslim Town",
            "rating": 4.2,
            "reviews": 34,
            "sample_distance_km": 3.1,
            "delivery": 0,
            "bio": "A convenient local source for fresh and packaged groceries.",
            "factor": 1.06,
        },
        {
            "id": "wapda-town-grocery",
            "name": "Wapda Town Grocery Co.",
            "owner": "Ayesha",
            "area": "Wapda Town",
            "rating": 4.8,
            "reviews": 142,
            "sample_distance_km": 3.4,
            "delivery": 1,
            "bio": "Produce, dairy, and pantry staples for neighborhood homes.",
            "factor": 0.96,
        },
        {
            "id": "cavalry-fresh-foods",
            "name": "Cavalry Fresh Foods",
            "owner": "Bilal",
            "area": "Cavalry Ground",
            "rating": 4.5,
            "reviews": 61,
            "sample_distance_km": 3.6,
            "delivery": 1,
            "bio": "Fresh food and daily grocery essentials from a local shop.",
            "factor": 1.03,
        },
        {
            "id": "dha-market-pantry",
            "name": "DHA Market Pantry",
            "owner": "Zainab",
            "area": "DHA Phase 3",
            "rating": 4.7,
            "reviews": 104,
            "sample_distance_km": 3.9,
            "delivery": 1,
            "bio": "A neighborhood pantry for produce, staples, and dairy.",
            "factor": 0.98,
        },
        {
            "id": "iqbal-town-grocery-stop",
            "name": "Iqbal Town Grocery Stop",
            "owner": "Waqas",
            "area": "Allama Iqbal Town",
            "rating": 4.1,
            "reviews": 28,
            "sample_distance_km": 4.2,
            "delivery": 0,
            "bio": "Everyday grocery items and household cooking essentials.",
            "factor": 1.07,
        },
        {
            "id": "valencia-green-mart",
            "name": "Valencia Green Mart",
            "owner": "Sana",
            "area": "Valencia Town",
            "rating": 4.8,
            "reviews": 131,
            "sample_distance_km": 4.4,
            "delivery": 1,
            "bio": "Fresh produce and daily necessities for nearby families.",
            "factor": 0.94,
        },
        {
            "id": "gulshan-ravi-produce",
            "name": "Gulshan Ravi Produce Shop",
            "owner": "Imran",
            "area": "Gulshan-e-Ravi",
            "rating": 4.4,
            "reviews": 53,
            "sample_distance_km": 5.1,
            "delivery": 0,
            "bio": "Seasonal produce and pantry basics for everyday meals.",
            "factor": 1.02,
        },
        {
            "id": "sabzazar-family-grocers",
            "name": "Sabzazar Family Grocers",
            "owner": "Nimra",
            "area": "Sabzazar",
            "rating": 4.6,
            "reviews": 76,
            "sample_distance_km": 5.4,
            "delivery": 1,
            "bio": "A local shop for groceries, fresh produce, and staples.",
            "factor": 0.97,
        },
        {
            "id": "cantt-daily-basket",
            "name": "Cantt Daily Basket",
            "owner": "Omar",
            "area": "Lahore Cantt",
            "rating": 4.3,
            "reviews": 41,
            "sample_distance_km": 5.8,
            "delivery": 1,
            "bio": "Convenient groceries and home delivery for daily needs.",
            "factor": 1.04,
        },
        {
            "id": "garden-town-provisions",
            "name": "Garden Town Provisions",
            "owner": "Amina",
            "area": "Garden Town",
            "rating": 4.7,
            "reviews": 98,
            "sample_distance_km": 6.2,
            "delivery": 0,
            "bio": "Produce, pantry goods, and household grocery essentials.",
            "factor": 0.95,
        },
        {
            "id": "johar-fresh-pantry",
            "name": "Johar Fresh Pantry",
            "owner": "Tariq",
            "area": "Johar Town Phase 2",
            "rating": 4.5,
            "reviews": 67,
            "sample_distance_km": 6.6,
            "delivery": 1,
            "bio": "Fresh groceries and daily staples for neighborhood kitchens.",
            "factor": 1.01,
        },
        {
            "id": "raiwind-road-market",
            "name": "Raiwind Road Market",
            "owner": "Mariam",
            "area": "Raiwind Road",
            "rating": 4.2,
            "reviews": 32,
            "sample_distance_km": 7.1,
            "delivery": 0,
            "bio": "A local grocery selection covering produce and packaged goods.",
            "factor": 1.05,
        },
        {
            "id": "eden-grocery-house",
            "name": "Eden Grocery House",
            "owner": "Kashif",
            "area": "Eden Avenue",
            "rating": 4.6,
            "reviews": 82,
            "sample_distance_km": 7.6,
            "delivery": 1,
            "bio": "Everyday essentials and fresh groceries with easy delivery.",
            "factor": 0.96,
        },
        {
            "id": "barkat-market-fresh",
            "name": "Barkat Market Fresh",
            "owner": "Rabia",
            "area": "Barkat Market",
            "rating": 4.8,
            "reviews": 156,
            "sample_distance_km": 8.0,
            "delivery": 1,
            "bio": "Fresh produce, dairy, and pantry essentials for local homes.",
            "factor": 0.99,
        },
        {
            "id": "bahria-town-basket",
            "name": "Bahria Town Basket",
            "owner": "Furqan",
            "area": "Bahria Town",
            "rating": 4.5,
            "reviews": 73,
            "sample_distance_km": 8.4,
            "delivery": 1,
            "bio": "A neighborhood grocery with a broad range of daily staples.",
            "factor": 1.03,
        },
        {
            "id": "paragon-grocery-point",
            "name": "Paragon Grocery Point",
            "owner": "Sadia",
            "area": "Paragon City",
            "rating": 4.4,
            "reviews": 59,
            "sample_distance_km": 9.1,
            "delivery": 0,
            "bio": "Groceries and fresh produce for everyday neighborhood shopping.",
            "factor": 0.98,
        },
        {
            "id": "bedian-road-kiryana",
            "name": "Bedian Road Kiryana",
            "owner": "Javed",
            "area": "Bedian Road",
            "rating": 4.1,
            "reviews": 24,
            "sample_distance_km": 9.7,
            "delivery": 0,
            "bio": "A local source for grains, produce, and kitchen essentials.",
            "factor": 1.06,
        },
        {
            "id": "eme-neighborhood-mart",
            "name": "EME Neighborhood Mart",
            "owner": "Mahnoor",
            "area": "EME Society",
            "rating": 4.7,
            "reviews": 109,
            "sample_distance_km": 10.3,
            "delivery": 1,
            "bio": "Daily grocery delivery with produce and pantry essentials.",
            "factor": 0.94,
        },
    ]
)

KNOWN_PRICES = {
    "tomato": (115, 120, 125, 118),
    "potato": (78, 80, 82, 76),
    "onion": (100, 95, 105, 98),
    "sugar": (150, 148, 155, 153),
    "basmati-rice": (315, 320, 325, 318),
    "milk": (225, 220, 215, 230),
    "eggs": (360, 355, 370, 350),
}


def photo_sources() -> dict[str, dict]:
    sources = json.loads((HERE / "photo-sources.json").read_text(encoding="utf-8"))
    return {source["assetPath"]: source for source in sources}


def seed_database() -> None:
    sources = photo_sources()
    if DATABASE.exists():
        DATABASE.unlink()

    connection = sqlite3.connect(DATABASE)
    try:
        connection.execute("PRAGMA foreign_keys = ON")
        connection.executescript((HERE / "schema.sql").read_text(encoding="utf-8"))
        connection.executemany(
            "INSERT INTO catalog_meta(key, value) VALUES (?, ?)",
            [
                ("rate_date", "2026-12-23"),
                ("rate_source", "Illustrative hackathon demo values; not official DC rates"),
                ("image_license", "Unsplash License; per-photo credits and source links are in photo-sources.json"),
            ],
        )

        product_rows = []
        for product_id, name, name_ur, category, unit, dc_rate in PRODUCTS:
            asset_path = f"assets/products/{product_id}.jpg"
            if not (APP / asset_path).is_file():
                raise FileNotFoundError(f"Missing photo asset: {APP / asset_path}")
            source = sources[asset_path]
            product_rows.append(
                (
                    product_id, name, name_ur, category, unit, dc_rate, asset_path,
                    f"{source['photographer']} / Unsplash", source["sourcePage"],
                )
            )
        connection.executemany(
            """INSERT INTO products
               (id, name, name_ur, category, unit, sample_dc_rate, image_path,
                image_credit, image_source)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            product_rows,
        )

        vendor_rows = []
        for vendor_index, vendor in enumerate(VENDORS):
            profile_path = f"assets/vendors/{vendor['id']}-profile.jpg"
            banner_path = f"assets/vendors/{vendor['id']}-banner.jpg"
            for asset_path in (profile_path, banner_path):
                if not (APP / asset_path).is_file():
                    raise FileNotFoundError(f"Missing photo asset: {APP / asset_path}")
            profile_source = sources[profile_path]
            banner_source = sources[banner_path]
            vendor_rows.append(
                (
                    vendor["id"], vendor["name"], vendor["owner"], vendor["area"],
                    vendor["rating"], vendor["reviews"], vendor["sample_distance_km"],
                    vendor["delivery"], vendor["bio"],
                    profile_path, f"{profile_source['photographer']} / Unsplash",
                    profile_source["sourcePage"], banner_path,
                    f"{banner_source['photographer']} / Unsplash", banner_source["sourcePage"],
                    "03XX-XXX-XXXX (placeholder only; not a real number)",
                )
            )
        connection.executemany(
            """INSERT INTO vendors
               (id, name, owner, area, rating, review_count, sample_distance_km,
                offers_delivery, bio, profile_image_path, profile_credit, profile_source, banner_image_path,
                banner_credit, banner_source, demo_phone)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            vendor_rows,
        )

        vendor_prices = []
        for vendor_index, vendor in enumerate(VENDORS):
            for product_index, product in enumerate(PRODUCTS):
                # Stable stock gaps give shops varied product selections across searches.
                if (vendor_index * 7 + product_index * 11) % 23 < 4:
                    continue

                product_id, _, _, _, _, dc_rate = product
                known = KNOWN_PRICES.get(product_id)
                if known and vendor_index < len(known):
                    price = known[vendor_index]
                else:
                    base_price = sum(known) / len(known) if known else dc_rate
                    price = max(1, round(base_price * vendor["factor"]))
                vendor_prices.append((vendor["id"], product_id, price))
        connection.executemany(
            "INSERT INTO vendor_products(vendor_id, product_id, price) VALUES (?, ?, ?)",
            vendor_prices,
        )
        connection.commit()
    finally:
        connection.close()


def main() -> None:
    seed_database()
    print(f"Seeded {len(PRODUCTS)} products and {len(VENDORS)} vendors in {DATABASE}")


if __name__ == "__main__":
    main()
