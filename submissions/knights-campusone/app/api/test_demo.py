"""Check the local judge setup on an isolated PostgreSQL schema."""

import os
import secrets
import unittest
import uuid
from unittest.mock import patch

from fastapi.testclient import TestClient
from psycopg import sql
from psycopg.conninfo import make_conninfo

from . import demo, main, presentation, role_check


class JudgeSetup(unittest.TestCase):
    def test_local_only(self):
        for mode, origin in (
            ("smtp", "http://127.0.0.1:8000"),
            ("mailpit", "https://campus.example.test"),
        ):
            with (
                patch.multiple(main, MODE=mode, ORIGIN=origin),
                patch.object(main, "connect") as connection,
            ):
                with self.assertRaises(SystemExit):
                    demo.create()
                for func in (presentation.prepare, role_check.create):
                    with self.assertRaises(SystemExit):
                        func()
                connection.assert_not_called()

    def test_fresh_demo(self):
        self.run_setup("judge")

    def test_presentation(self):
        self.run_setup("presentation")

    def test_existing_role_logins(self):
        self.run_setup("existing")

    def run_setup(self, kind):
        url = os.environ["TEST_DATABASE_URL"]
        schema = "judge_" + uuid.uuid4().hex
        with patch.object(main, "DSN", url), main.connect() as db:
            db.execute(sql.SQL("CREATE SCHEMA {}").format(sql.Identifier(schema)))
        try:
            with patch.multiple(
                main,
                DSN=make_conninfo(url, options="-c search_path=" + schema),
                ORIGIN="http://127.0.0.1:8000",
                LOCAL=True,
                SECURE=False,
                SECRET=secrets.token_bytes(32),
                MODE="mailpit",
                DOMAINS={"students.example.test"},
            ):
                main.init()
                if kind == "judge":
                    accounts = demo.create()
                    self.assertEqual(len(accounts), 4)
                    with self.assertRaisesRegex(SystemExit, "already exist"):
                        demo.create()
                else:
                    if kind == "existing":
                        accounts = role_check.create()
                        accounts += presentation.prepare()
                    else:
                        accounts = presentation.prepare()
                    self.assertEqual(len(accounts), 10)
                    with main.connect() as db:
                        self.assertEqual(
                            db.execute(
                                "SELECT count(*) AS n FROM hum_listeners WHERE status='Approved'"
                            ).fetchone()["n"],
                            4,
                        )
                    with self.assertRaisesRegex(SystemExit, "already exist"):
                        presentation.prepare()
                    with main.connect() as db:
                        row = db.execute(
                            "select body,services from campus_data where id=1"
                        ).fetchone()
                        self.assertEqual(
                            [r["stage"] for r in row["body"]["issues"]], [0, 1, 2, 4]
                        )
                        self.assertEqual(len(row["body"]["events"]), 1)
                        self.assertTrue(row["body"]["events"][0]["approved"])
                        self.assertEqual(
                            len(
                                [
                                    x
                                    for x in row["body"]["food"]
                                    if x["cafe"] == "Courtyard Kitchen"
                                ]
                            ),
                            3,
                        )
                        self.assertEqual(len(row["body"]["topics"][0]["answers"]), 1)
                        self.assertEqual(len(row["services"]["guides"]), 1)
                self.assertEqual(len({p for _, _, p in accounts}), len(accounts))
                for role, email, password in accounts:
                    c = TestClient(
                        main.app,
                        base_url=main.ORIGIN,
                        headers={"origin": main.ORIGIN, "X-Campus": "1"},
                    )
                    r = c.post(
                        "/api/auth/login", json=dict(email=email, password=password)
                    )
                    self.assertEqual(r.status_code, 200)
                    self.assertEqual(c.get("/api/me").json()["role"], role)
        finally:
            with patch.object(main, "DSN", url), main.connect() as db:
                db.execute(
                    sql.SQL("DROP SCHEMA {} CASCADE").format(sql.Identifier(schema))
                )
