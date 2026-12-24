"""Integration suite. Every run uses a new isolated schema inside the test database."""

import os, unittest, secrets, re, uuid
from unittest.mock import patch
from fastapi.testclient import TestClient
from fastapi import FastAPI
from . import main, admin
from psycopg import sql
from psycopg.conninfo import make_conninfo
from aiosmtpd.controller import Controller


class Integration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        original = os.environ.get("TEST_DATABASE_URL")
        if not original:
            raise RuntimeError(
                "Use TEST_DATABASE_URL pointing to a disposable PostgreSQL database."
            )
        cls.schema = "check_" + uuid.uuid4().hex
        cls.original = original
        main.DSN = original
        with main.connect() as db:
            db.execute(sql.SQL("CREATE SCHEMA {}").format(sql.Identifier(cls.schema)))
        main.DSN = make_conninfo(original, options="-c search_path=" + cls.schema)
        main.SECRET = secrets.token_bytes(32)
        main.ORIGIN = "http://127.0.0.1:8000"
        main.LOCAL = True
        main.SECURE = False
        main.DOMAINS = {"uni.example.test"}
        os.environ["MAILPIT_HOST"] = "127.0.0.1"
        main.MODE = "mailpit"
        cls.mail = {}

        class Inbox:
            async def handle_DATA(self, server, session, envelope):
                for email in envelope.rcpt_tos:
                    cls.mail[email] = re.search(rb"code is (\d{8})", envelope.content)[
                        1
                    ].decode()
                return "250 OK"

        cls.smtp = Controller(Inbox(), hostname="127.0.0.1", port=1025)
        cls.smtp.start()
        main.init()

    @classmethod
    def tearDownClass(cls):
        cls.smtp.stop()
        main.DSN = cls.original
        with main.connect() as db:
            db.execute(
                sql.SQL("DROP SCHEMA {} CASCADE").format(sql.Identifier(cls.schema))
            )

    def client(self):
        return TestClient(
            main.app,
            base_url=main.ORIGIN,
            headers={"origin": main.ORIGIN, "X-Campus": "1"},
        )

    def setUp(self):
        self.pw = secrets.token_urlsafe(18)
        with main.connect() as db:
            db.execute("TRUNCATE rate_limits")

    def start(self, c, email, purpose):
        data = dict(email=email, purpose=purpose)
        resp = c.post("/api/auth/start", json=data)
        self.assertEqual(resp.status_code, 200, resp.text)
        return dict(**data, code=self.mail[email], name="Test Member", password=self.pw)

    def register(self, role="applicant"):
        c = self.client()
        email = secrets.token_hex(5) + (
            "@uni.example.test" if role == "student" else "@personal.test"
        )
        data = self.start(c, email, role)
        resp = c.post("/api/auth/finish", json=data)
        self.assertEqual(resp.status_code, 200, resp.text)
        self.assertIn("HttpOnly", resp.headers["set-cookie"])
        return c, email

    def login(self, c, e):
        return c.post("/api/auth/login", json=dict(email=e, password=self.pw))

    def operator(self):
        c, e = self.register()
        admin.bootstrap(e)
        self.assertEqual(c.get("/api/me").status_code, 401)
        self.assertEqual(self.login(c, e).status_code, 200)
        return c

    def act(self, c, k, v, index=-1):
        m = c.get("/api/workspace").json()
        return c.post(
            "/api/workspace",
            json=dict(version=m["version"], module=k, index=index, value=v),
        )

    def test_student_access(self):
        c = self.client()
        self.assertEqual(c.get("/api/workspace").status_code, 401)
        for addr in [
            "me@uni.example.test.evil.test",
            "me@sub.uni.example.test",
            "me@other.edu.pk",
        ]:
            self.assertEqual(
                c.post(
                    "/api/auth/start", json=dict(email=addr, purpose="student")
                ).status_code,
                422,
            )
        self.assertEqual(
            c.post(
                "/api/auth/start", json=dict(email="me@a.test", purpose="admin")
            ).status_code,
            422,
        )
        c, e = self.register("student")
        self.assertEqual(c.get("/api/me").json()["role"], "student")
        self.assertEqual(c.get("/api/admin/users").status_code, 403)
        self.assertEqual(self.act(c, "adminCafe", {}).status_code, 403)
        self.assertEqual(c.put("/api/state", json={}).status_code in (404, 405), True)
        self.assertEqual(c.post("/api/auth/logout", json={}).status_code, 200)
        self.assertEqual(c.get("/api/me").status_code, 401)

    def test_applicant_upgrade(self):
        c, e = self.register()
        self.assertEqual(self.act(c, "issues", {}).status_code, 403)
        self.assertEqual(c.get("/api/workspace").json()["data"]["issues"], [])
        self.assertEqual(
            self.act(c, "topics", {"q": "Which programme?"}).status_code, 200
        )
        email = "new@uni.example.test"
        self.assertEqual(
            c.post("/api/auth/upgrade", json={"email": email}).status_code, 200
        )
        proof = dict(email=email, code=self.mail[email])
        alt, _ = self.register()
        self.assertEqual(
            alt.post("/api/auth/confirm-university", json=proof).status_code, 400
        )
        self.assertEqual(
            c.post("/api/auth/confirm-university", json=proof).status_code, 200
        )
        self.assertEqual(c.get("/api/me").json()["email"], e)
        self.assertEqual(c.get("/api/me").json()["role"], "student")
        self.assertEqual(
            self.act(
                c, "issues", dict(title="Projector", place="Lab 1", kind="Projector")
            ).status_code,
            200,
        )

    def test_reset_logout(self):
        c, e = self.register()
        c2 = self.client()
        self.assertEqual(self.login(c2, e).status_code, 200)
        data = self.start(c, e, "reset")
        data["password"] = secrets.token_urlsafe(18)
        self.assertEqual(c.post("/api/auth/finish", json=data).status_code, 200)
        self.assertEqual(c.post("/api/auth/finish", json=data).status_code, 400)
        self.assertEqual(c2.get("/api/me").status_code, 401)
        self.assertEqual(self.login(c2, e).status_code, 401)
        self.pw = data["password"]
        self.assertEqual(self.login(c2, e).status_code, 200)
        self.assertEqual(
            c2.post(
                "/api/auth/change",
                json=dict(current=self.pw, password=secrets.token_urlsafe(18)),
            ).status_code,
            200,
        )
        self.assertEqual(c2.get("/api/me").status_code, 401)

    def test_verification_and_csrf(self):
        c = self.client()
        email = "bad@personal.test"
        self.assertEqual(
            c.post(
                "/api/auth/start",
                json=dict(email=email, purpose="applicant"),
                headers={"origin": "https://bad.test"},
            ).status_code,
            403,
        )
        data = self.start(c, email, "applicant")
        for _ in range(5):
            wrong = "00000000" if data["code"] != "00000000" else "00000001"
            self.assertEqual(
                c.post("/api/auth/finish", json={**data, "code": wrong}).status_code,
                400,
            )
        self.assertEqual(c.post("/api/auth/finish", json=data).status_code, 400)
        data = self.start(c, email, "applicant")
        with main.connect() as db:
            db.execute(
                "UPDATE challenges SET expires=now()-interval '1 day' WHERE email=%s",
                (email,),
            )
        self.assertEqual(c.post("/api/auth/finish", json=data).status_code, 400)
        data = self.start(c, email, "applicant")
        self.assertEqual(c.post("/api/auth/finish", json=data).status_code, 200)
        self.assertEqual(c.post("/api/auth/finish", json=data).status_code, 400)

    def test_repair_and_admin(self):
        op = self.operator()
        s, _ = self.register("student")
        a, _ = self.register("student")
        staff, e = self.register()
        uid = staff.get("/api/me").json()["id"]
        path = f"/api/admin/users/{uid}"
        self.assertEqual(
            op.post(path, json=dict(role="senior", enabled=True)).status_code, 422
        )
        self.assertEqual(
            op.post(path, json=dict(role="facilities", enabled=True)).status_code, 200
        )
        self.assertEqual(staff.get("/api/me").status_code, 401)
        self.assertEqual(self.login(staff, e).status_code, 200)
        self.assertEqual(
            self.act(
                s, "issues", dict(title="New fault", place="Room 12", kind="Projector")
            ).status_code,
            200,
        )
        for client, stage, expected in [
            (a, 0, 200),
            (s, 1, 403),
            (staff, 1, 200),
            (staff, 2, 200),
            (staff, 4, 403),
            (a, 3, 200),
            (staff, 1, 200),
            (staff, 2, 200),
            (s, 4, 200),
        ]:
            res = self.act(client, "issues", dict(stage=stage, note="Test repair"), 0)
            self.assertEqual(res.status_code, expected, res.text)
        self.assertEqual(
            op.post(path, json=dict(role="facilities", enabled=False)).status_code, 200
        )
        self.assertEqual(self.login(staff, e).status_code, 401)
        self.assertTrue(op.get("/api/admin/audit").json())

    def test_domains_and_privacy(self):
        c, e = self.register("student")
        a, _ = self.register("student")
        self.assertEqual(
            self.act(
                c, "items", dict(name="Pen", where="Lab", day="2026-12-22", lost=False)
            ).status_code,
            200,
        )
        self.assertEqual(
            self.act(a, "items", dict(hint="Private marking"), 0).status_code, 200
        )
        other, _ = self.register("student")
        self.assertNotIn("Private marking", other.get("/api/workspace").text)
        self.assertIn("Private marking", c.get("/api/workspace").text)
        self.assertEqual(self.act(other, "items", dict(state=2), 0).status_code, 403)
        self.assertEqual(self.act(other, "events", {}).status_code, 403)
        self.assertEqual(self.act(other, "food", dict(price=1), 0).status_code, 422)
        self.assertEqual(
            self.act(
                c, "food", {"ratings": {str(c.get("/api/me").json()["id"]): 4}}, 0
            ).status_code,
            200,
        )

    def test_account_scope_and_session_expiry(self):
        c, e = self.register("student")
        self.assertEqual(
            c.post(
                "/api/auth/login",
                json={"email": e, "password": self.pw, "role": "admin"},
            ).status_code,
            422,
        )
        uid = c.get("/api/me").json()["id"]
        with main.connect() as db:
            row = db.execute(
                "select password_hash from members where id=%s", (uid,)
            ).fetchone()
            self.assertTrue(row["password_hash"].startswith("$argon2id$"))
            db.execute(
                "update sessions set last_used=now()-interval '61 minutes' where member_id=%s",
                (uid,),
            )
        self.assertEqual(c.get("/api/me").status_code, 401)
        self.assertEqual(self.login(c, e).status_code, 200)
        with main.connect() as db:
            db.execute(
                "update sessions set expires=now()-interval '1 minute' where member_id=%s",
                (uid,),
            )
        self.assertEqual(c.get("/api/workspace").status_code, 401)

    def test_resend_unique_and_limits(self):
        c = self.client()
        e = "refresh@personal.test"
        old = self.start(c, e, "applicant")
        latest = self.start(c, e, "applicant")
        if old["code"] != latest["code"]:
            self.assertEqual(c.post("/api/auth/finish", json=old).status_code, 400)
        self.assertEqual(c.post("/api/auth/finish", json=latest).status_code, 200)
        self.mail.pop(e)
        for _ in range(3):
            self.assertEqual(
                c.post(
                    "/api/auth/start", json=dict(email=e, purpose="applicant")
                ).status_code,
                200,
            )
        self.assertNotIn(e, self.mail)
        self.assertEqual(
            c.post(
                "/api/auth/start", json=dict(email=e, purpose="applicant")
            ).status_code,
            429,
        )

    def test_staff_events_and_mentoring(self):
        op = self.operator()

        def staff(role, original="applicant"):
            c, e = self.register(original)
            uid = c.get("/api/me").json()["id"]
            self.assertEqual(
                op.post(
                    f"/api/admin/users/{uid}", json=dict(role=role, enabled=True)
                ).status_code,
                200,
            )
            self.assertEqual(self.login(c, e).status_code, 200)
            return c, uid

        org, _ = staff("organizer")
        mentor, mid = staff("senior", "student")
        alumni, aid = staff("alumni")
        cafe, _ = staff("cafe")
        student, _ = self.register("student")
        self.assertEqual(
            self.act(
                cafe, "food", dict(name="Lunch", price=200, drink=False, available=True)
            ).status_code,
            200,
        )
        self.assertEqual(
            self.act(
                org,
                "events",
                dict(
                    name="Coding Circle",
                    location="Lab 1",
                    day="2027-01-01",
                    time="14:30",
                    cap=20,
                    need=0,
                ),
            ).status_code,
            200,
        )
        self.assertEqual(student.get("/api/workspace").json()["data"]["events"], [])
        self.assertEqual(self.act(op, "events", {"approved": True}, 0).status_code, 200)
        ev = student.get("/api/workspace").json()["data"]["events"][0]
        self.assertEqual(self.act(student, "events", ev, 0).status_code, 200)
        self.assertEqual(
            self.act(student, "bookings", dict(to=mid, slot="Monday 2 pm")).status_code,
            200,
        )
        self.assertEqual(alumni.get("/api/workspace").json()["data"]["bookings"], [])
        self.assertEqual(
            self.act(mentor, "bookings", {"status": "Accepted"}, 0).status_code, 200
        )
        self.assertEqual(self.act(alumni, "issues", {}).status_code, 403)
        self.assertEqual(
            self.act(
                student, "bookings", dict(to=aid, slot="Tuesday 1 pm")
            ).status_code,
            200,
        )
        self.assertEqual(
            self.act(alumni, "bookings", {"status": "Accepted"}, 0).status_code, 200
        )

    def test_workspace_conflict_and_registration_guard(self):
        c, _ = self.register("student")
        state = c.get("/api/workspace").json()
        update = {
            "version": state["version"],
            "module": "groups",
            "value": dict(name="New study circle", kind="Study circle", where="Lab 1"),
        }
        self.assertEqual(c.post("/api/workspace", json=update).status_code, 200)
        self.assertEqual(c.post("/api/workspace", json=update).status_code, 409)
        with (
            patch.object(main, "MODE", "smtp"),
            patch.object(main, "DOMAINS", {"students.example.org"}),
            patch.dict(
                os.environ,
                {"SMTP_HOST": "smtp.example.test", "SMTP_FROM": "admin@example.test"},
            ),
        ):
            with self.assertRaisesRegex(RuntimeError, "separate databases"):
                main.init()

    def test_web_bundle(self):
        c = self.client()
        r = c.get("/")
        self.assertEqual(r.status_code, 200)
        scripts = re.findall(r'<script[^>]*src="([^"]+)"', r.text)
        self.assertTrue(scripts)
        for src in scripts:
            self.assertEqual(c.get(src).status_code, 200)
        self.assertEqual(c.get("/.env").status_code, 404)
        self.assertEqual(c.get("/api/schema.sql").status_code, 404)

    def second(self, role="student"):
        c = self.client()
        email = secrets.token_hex(5) + (
            "@students.uet.test" if role == "student" else "@personal.test"
        )
        fields = dict(campus_id=2, email=email, purpose=role)
        r = c.post("/api/auth/start", json=fields)
        self.assertEqual(r.status_code, 200, r.text)
        r = c.post(
            "/api/auth/finish",
            json=dict(
                **fields, name="Second Member", code=self.mail[email], password=self.pw
            ),
        )
        self.assertEqual(r.status_code, 200, r.text)
        return c, email

    def test_z_registration_scope(self):
        c = self.client()
        self.assertEqual(
            c.post(
                "/api/auth/start",
                json=dict(campus_id=2, email="new@uni.example.test", purpose="student"),
            ).status_code,
            422,
        )
        data = self.start(c, "distinct@personal.test", "applicant")
        self.assertEqual(
            c.post("/api/auth/finish", json=dict(**data, campus_id=2)).status_code, 400
        )
        self.assertEqual(c.post("/api/auth/finish", json=data).status_code, 200)
        self.assertEqual(
            c.post(
                "/api/auth/upgrade", json=dict(email="other@students.uet.test")
            ).status_code,
            422,
        )
        old = self.operator()
        new, _ = self.second()
        uid = new.get("/api/me").json()["id"]
        self.assertNotIn(uid, [x["id"] for x in old.get("/api/admin/users").json()])
        self.assertEqual(
            old.post(
                f"/api/admin/users/{uid}", json=dict(enabled=False, role="student")
            ).status_code,
            403,
        )
        self.assertEqual(
            new.post(
                "/api/workspace",
                json=dict(version=0, campus_id=1, module="notes", value={}),
            ).status_code,
            422,
        )

    # Minimal JPEG marker fixture for the binary transport round trip.
    sample = "data:image/jpeg;base64,/9j/2Q=="

    def test_z_settings(self):
        op, mail = self.second("applicant")
        admin.bootstrap(mail)
        self.assertEqual(self.login(op, mail).status_code, 200)
        s, _ = self.second()
        other, _ = self.register("student")
        base = op.get("/api/workspace").json()["campus"]
        patch = {
            k: base[k]
            for k in ["revision", "theme", "headline", "notice", "rooms", "disabled"]
        }
        patch.update(
            disabled=["help", "food", "explore"],
            theme="plum",
            notice="New campus",
            photo=self.sample,
            rooms=base["rooms"] + ["Design lab"],
        )
        self.assertEqual(s.post("/api/admin/campus", json=patch).status_code, 403)
        r = op.post("/api/admin/campus", json=patch)
        self.assertEqual(r.status_code, 200, r.text)
        self.assertEqual(op.post("/api/admin/campus", json=patch).status_code, 409)
        page = s.get("/api/workspace").json()
        fid = page["campus"]["banner"]
        self.assertEqual(
            self.client().get(f"/api/campus/banner/2/{fid}").status_code, 200
        )
        self.assertEqual(
            self.client().get(f"/api/campus/banner/1/{fid}").status_code, 404
        )
        self.assertEqual(page["campus"]["rooms"][-1], "Design lab")
        self.assertEqual(page["data"]["universities"], [])
        self.assertEqual(
            self.act(
                s, "lessons", dict(key=str(page["account"]["id"]) + "apply0")
            ).status_code,
            403,
        )
        self.assertEqual(
            self.act(s, "bookings", dict(to=100, slot="Monday 2 pm")).status_code, 403
        )
        self.assertEqual(other.get("/api/workspace").json()["campus"]["notice"], "")
        patch.update(revision=page["campus"]["revision"], rooms=["Wrong room"])
        self.assertEqual(op.post("/api/admin/campus", json=patch).status_code, 422)

    def test_z_assignment_and_evidence(self):
        op = self.operator()
        staff = []
        for n in range(2):
            c, e = self.register()
            uid = c.get("/api/me").json()["id"]
            self.assertEqual(
                op.post(
                    f"/api/admin/users/{uid}",
                    json=dict(role="facilities", enabled=True),
                ).status_code,
                200,
            )
            self.assertEqual(self.login(c, e).status_code, 200)
            staff.append((c, uid))
        s, _ = self.register("student")
        foreign, _ = self.second()
        applicant, _ = self.register()
        value = dict(
            title="Leak at desk", place="Lab 3", kind="Plumbing", upload=self.sample
        )
        r = self.act(s, "issues", value)
        self.assertEqual(r.status_code, 200, r.text)
        pic = r.json()["data"]["issues"][0]["photos"][0]["id"]
        self.assertEqual(foreign.get("/api/workspace").json()["data"]["issues"], [])
        path = f"/api/evidence/{pic}"
        for c, status in [
            (op, 200),
            (s, 200),
            (applicant, 403),
            (foreign, 404),
            (self.client(), 401),
        ]:
            self.assertEqual(c.get(path).status_code, status)
        assign = dict(stage=0, command="assign", to=staff[0][1])
        self.assertEqual(self.act(s, "issues", assign, 0).status_code, 403)
        self.assertEqual(self.act(op, "issues", assign, 0).status_code, 200)
        self.assertEqual(
            self.act(staff[1][0], "issues", dict(stage=1), 0).status_code, 403
        )
        self.assertEqual(
            self.act(staff[0][0], "issues", dict(stage=1), 0).status_code, 200
        )
        repair = self.act(
            staff[0][0],
            "issues",
            dict(stage=2, note="Fixed tap", upload=self.sample),
            0,
        )
        self.assertEqual(len(repair.json()["data"]["issues"][0]["photos"]), 2)
        self.assertEqual(self.act(s, "issues", dict(stage=4), 0).status_code, 200)

    def test_z_volunteer_hours(self):
        admin1 = self.operator()
        first, _ = self.register("student")
        second, _ = self.register("student")
        uid = first.get("/api/me").json()["id"]
        r = self.act(
            admin1,
            "events",
            dict(
                name="Reading club",
                location="Library",
                day="2027-04-11",
                time="14:00",
                minutes=90,
                cap=10,
                need=0,
            ),
        )
        self.assertEqual(r.status_code, 200, r.text)
        for c in (first, second):
            events = c.get("/api/workspace").json()["data"]["events"]
            self.assertEqual(
                self.act(c, "events", events[-1], len(events) - 1).status_code, 200
            )
        events = admin1.get("/api/workspace").json()["data"]["events"]
        ev = events[-1]
        index = len(events) - 1
        self.assertEqual(
            self.act(admin1, "events", {**ev, "done": True}, index).status_code, 422
        )
        ev["attended"] = [uid]
        self.assertEqual(self.act(first, "events", ev, index).status_code, 403)
        self.assertEqual(self.act(admin1, "events", ev, index).status_code, 200)
        r = self.act(admin1, "events", {**ev, "done": True}, index)
        self.assertEqual(r.json()["data"]["events"][index]["credits"], {str(uid): 90})

        self.assertEqual(
            first.get("/api/workspace").json()["data"]["events"][index]["credits"],
            {str(uid): 90},
        )
        self.assertEqual(
            second.get("/api/workspace").json()["data"]["events"][index]["credits"], {}
        )

    def test_z_existing_database(self):
        from psycopg.types.json import Jsonb

        old = main.DSN
        schema = "v1_" + uuid.uuid4().hex
        with main.connect() as db:
            db.execute(sql.SQL("create schema {}").format(sql.Identifier(schema)))
        try:
            main.DSN = make_conninfo(self.original, options="-c search_path=" + schema)
            data = main.campus.initial()
            data["issues"].append(
                dict(id=154, title="Original report", followers=[100], stage=0)
            )
            with main.connect() as db:
                db.execute((main.ROOT / "api/schema.sql").read_text())
                db.execute(
                    "insert into members(display_name,password_hash,role) values ('Original',%s,'student')",
                    (main.PH.hash(self.pw),),
                )
                db.execute(
                    "insert into mailboxes(email,member_id,is_primary,university) values ('before@uni.example.test',100,true,true)"
                )
                db.execute(
                    "insert into campus_data(id,version,body) values(1,9,%s)",
                    (Jsonb(data),),
                )
            main.init()
            main.init()
            c = self.client()
            self.assertEqual(self.login(c, "before@uni.example.test").status_code, 200)
            workspace = c.get("/api/workspace").json()
            self.assertEqual(workspace["version"], 9)
            self.assertEqual(workspace["campus"]["id"], 1)
            self.assertEqual(workspace["data"]["issues"], data["issues"])
        finally:
            main.DSN = old
            with main.connect() as db:
                db.execute(
                    sql.SQL("drop schema {} cascade").format(sql.Identifier(schema))
                )

    def test_zz_directory_and_exact_domains(self):
        c = self.client()
        rows = c.get("/api/directory").json()
        self.assertEqual(len(rows), 286)
        lookup = {r["code"]: r for r in rows}
        self.assertEqual(lookup["pk237"]["student"], "student.uet.edu.pk")
        self.assertEqual(lookup["pucit"]["student"], "pucit.edu.pk")
        config = c.get("/api/config").json()
        self.assertEqual(len(config["campuses"]), 286)
        for row in config["campuses"]:
            self.assertTrue(any(x.endswith(".test") for x in row["domains"]))
            self.assertTrue(
                lookup[row["directory_code"]]["source"].startswith(
                    "https://www.hec.gov.pk/"
                )
            )
        for dom, cid, expected in [
            ("pucit.edu.pk", 1, 200),
            ("student.uet.edu.pk", 2, 200),
            ("student.uet.edu.pk", 1, 422),
            ("uet.edu.pk", 2, 422),
            ("pu.edu.pk", 1, 422),
        ]:
            response = c.post(
                "/api/auth/start",
                json=dict(email="demo@" + dom, purpose="student", campus_id=cid),
            )
            self.assertEqual(response.status_code, expected, response.text)

    def test_zz_plans_private_and_versioned(self):
        one, _ = self.register()
        another, _ = self.register()
        operator = self.operator()
        data = dict(
            code="pk114",
            stage="Preparing",
            memo="Scholarship file",
            tasks=[0, 1],
            due="2027-01-22",
            revision=0,
        )
        self.assertEqual(operator.get("/api/plans").status_code, 403)
        first = one.post("/api/plans", json=data)
        self.assertEqual(first.status_code, 200, first.text)
        self.assertEqual(another.get("/api/plans").json(), [])
        self.assertEqual(one.post("/api/plans", json=data).status_code, 409)
        self.assertEqual(
            another.post(
                "/api/plans", json=dict(data, revision=1, remove=True)
            ).status_code,
            409,
        )
        edit = one.post("/api/plans", json=dict(data, revision=1, stage="Applied"))
        self.assertEqual(edit.json()[0]["revision"], 2)
        self.assertEqual(
            one.post("/api/plans", json=dict(data, revision=2, remove=True)).json(), []
        )
        self.assertEqual(
            one.post("/api/plans", json=dict(data, code="unlisted")).status_code, 422
        )

    def test_zz_target_and_progress(self):
        op = self.operator()
        s, _ = self.register("student")
        staff, email = self.register()
        uid = staff.get("/api/me").json()["id"]
        self.assertEqual(
            op.post(
                f"/api/admin/users/{uid}", json=dict(role="facilities", enabled=True)
            ).status_code,
            200,
        )
        self.assertEqual(self.login(staff, email).status_code, 200)
        self.assertEqual(
            self.act(
                s,
                "issues",
                dict(place="Library", title="Damaged hinge", kind="Furniture"),
            ).status_code,
            200,
        )
        plan = dict(
            command="plan",
            stage=0,
            priority="Urgent",
            hours=2,
            summary="Maintenance visit today",
        )
        self.assertEqual(self.act(s, "issues", plan, 0).status_code, 403)
        self.assertEqual(
            self.act(op, "issues", dict(plan, hours=0), 0).status_code, 422
        )
        saved = self.act(op, "issues", plan, 0).json()["data"]["issues"][0]
        self.assertGreaterEqual(saved["due"] - saved["created"], 7200000)
        update = dict(command="update", stage=0, summary="Parts arrived")
        self.assertEqual(self.act(staff, "issues", update, 0).status_code, 403)
        self.assertEqual(
            self.act(
                op, "issues", dict(command="assign", to=uid, stage=0), 0
            ).status_code,
            200,
        )
        self.assertEqual(self.act(staff, "issues", update, 0).status_code, 200)
        self.assertIn(
            "Parts arrived", s.get("/api/workspace").json()["data"]["notes"][0]["text"]
        )

    def test_zz_storage_and_provisioning(self):
        from .domain import bind

        op = self.operator()
        self.assertEqual(self.client().get("/api/admin/storage").status_code, 401)
        student, _ = self.register("student")
        self.assertEqual(student.get("/api/admin/storage").status_code, 403)
        data = op.get("/api/admin/storage").json()
        self.assertNotIn("students.uet.test", data["domains"])
        self.assertNotIn("password", str(data))
        with main.connect() as db:
            with self.assertRaises(ValueError):
                bind(db, "pk144", "gmail.com")
            cid = bind(db, "pk144", "pilot.nust.edu.pk")
            self.assertTrue(main.uni.owns(db, cid, "x@pilot.nust.edu.pk"))
            self.assertFalse(main.uni.owns(db, 1, "x@pilot.nust.edu.pk"))
            db.rollback()

    def test_zz_step2_upgrade(self):
        from psycopg.types.json import Jsonb

        old = main.DSN
        scope = "step2_" + uuid.uuid4().hex
        with main.connect() as db:
            db.execute(sql.SQL("create schema {}").format(sql.Identifier(scope)))
        try:
            main.DSN = make_conninfo(self.original, options="-c search_path=" + scope)
            with patch.object(main.uni.directory, "setup", return_value=None):
                main.init()
                other, email = self.second()
                uid = other.get("/api/me").json()["id"]
                self.assertEqual(
                    self.act(other, "universities", {}, 1).status_code, 200
                )
                self.assertEqual(
                    self.act(
                        other,
                        "issues",
                        dict(title="Old UET ticket", place="Room 12", kind="Other"),
                    ).status_code,
                    200,
                )
                with main.connect() as db:
                    db.execute(
                        "update campuses set theme='plum',notice='Keep this notice',revision=2 where id=2"
                    )
                    self.assertEqual(
                        db.execute("select count(*) n from campuses").fetchone()["n"], 2
                    )
            main.init()
            main.init()
            self.assertEqual(self.login(other, email).status_code, 200)
            workspace = other.get("/api/workspace").json()
            self.assertEqual(workspace["account"]["id"], uid)
            self.assertEqual(workspace["campus"]["theme"], "plum")
            self.assertEqual(workspace["campus"]["notice"], "Keep this notice")
            self.assertEqual(workspace["data"]["issues"][0]["title"], "Old UET ticket")
            plans = other.get("/api/plans").json()
            self.assertEqual([p["code"] for p in plans], ["pk237"])
            self.assertEqual(
                other.post(
                    "/api/plans", json=dict(**plans[0], remove=True)
                ).status_code,
                200,
            )
            main.init()
            self.assertEqual(other.get("/api/plans").json(), [])
        finally:
            main.DSN = old
            with main.connect() as db:
                db.execute(
                    sql.SQL("drop schema {} cascade").format(sql.Identifier(scope))
                )

    def test_zz_smtp_no_automatic_student_grants(self):
        old = main.DSN
        scope = "smtp_" + uuid.uuid4().hex
        with main.connect() as db:
            db.execute(sql.SQL("create schema {}").format(sql.Identifier(scope)))
        try:
            main.DSN = make_conninfo(self.original, options="-c search_path=" + scope)
            with (
                patch.object(main, "MODE", "smtp"),
                patch.object(main, "DOMAINS", {"approved.example.org"}),
                patch.dict(
                    os.environ,
                    {
                        "SMTP_HOST": "smtp.example.org",
                        "SMTP_FROM": "sender@example.org",
                    },
                ),
            ):
                main.init()
                result = self.client().get("/api/config").json()["campuses"]
                self.assertEqual(len(result), 286)
                self.assertEqual(result[0]["domains"], ["approved.example.org"])
                self.assertTrue(all(not x["domains"] for x in result[1:]))
                self.assertTrue(
                    all(
                        not any(d.endswith(".test") for d in x["domains"])
                        for x in result
                    )
                )
                with main.connect() as db:
                    self.assertFalse(main.uni.owns(db, 1, "demo@pucit.edu.pk"))
        finally:
            main.DSN = old
            with main.connect() as db:
                db.execute(
                    sql.SQL("drop schema {} cascade").format(sql.Identifier(scope))
                )

    def test_profile_visibility_revision_and_portrait(self):
        student, email = self.register("student")
        other, _ = self.register("student")
        elsewhere, _ = self.second()
        guest, _ = self.register()
        self.assertEqual(guest.get("/api/network").status_code, 403)
        self.assertEqual(self.client().get("/api/network").status_code, 401)
        edit = "/api/network/profile"
        body = dict(
            name="Sam Imran",
            revision=0,
            listed=False,
            photo=self.sample,
            details=dict(
                headline="Research assistant",
                skills=["Python"],
                projects=[dict(title="Water monitor", url="https://example.org")],
            ),
        )
        saved = student.post(edit, json=body)
        self.assertEqual(saved.status_code, 200, saved.text)
        p = saved.json()
        self.assertEqual(p["revision"], 1)
        self.assertEqual(p["name"], body["name"])
        self.assertEqual(student.post(edit, json=body).status_code, 409)
        photo = f"/api/network/portrait/{p['id']}/{p['avatar']}"
        self.assertEqual(student.get(photo).status_code, 200)
        self.assertEqual(other.get(photo).status_code, 404)
        body.update(listed=True, revision=1, photo=None)
        bad = student.post(
            edit,
            json=dict(
                body,
                details=dict(links=[dict(title="Test", url="https://example.org:bad")]),
            ),
        )
        self.assertIn(bad.status_code, (400, 422))
        self.assertEqual(student.post(edit, json=body).status_code, 200)
        self.assertEqual(other.get(photo).status_code, 200)
        self.assertNotIn(email, other.get("/api/network").text)
        self.assertEqual(elsewhere.get(photo).status_code, 404)
        self.assertNotIn("Water monitor", elsewhere.get("/api/network").text)
        self.assertEqual(
            elsewhere.post(
                "/api/network/connection", json=dict(target=p["id"], action="request")
            ).status_code,
            404,
        )
        self.assertEqual(
            student.post(edit, json=dict(body, revision=2, photo="")).status_code, 200
        )
        self.assertEqual(other.get(photo).status_code, 404)

    def test_connections_chat_and_block(self):
        a, _ = self.register("student")
        b, _ = self.register("student")
        outsider, _ = self.register("student")
        aid = a.get("/api/workspace").json()["account"]["id"]
        bid = b.get("/api/workspace").json()["account"]["id"]

        def act(c, action, status=200):
            res = c.post(
                "/api/network/connection",
                json=dict(
                    action=action, target=bid if c is a else aid, note="Robotics team"
                ),
            )
            self.assertEqual(res.status_code, status, res.text)

        def stats(c):
            return c.get("/api/workspace").json()["network"]

        act(a, "request", 404)
        self.assertEqual(
            b.post(
                "/api/network/profile",
                json=dict(name="Peer Student", listed=True, revision=0, details={}),
            ).status_code,
            200,
        )
        act(a, "request")
        act(a, "withdraw")
        act(a, "request")
        act(b, "decline")
        act(a, "request")
        self.assertEqual(stats(b)["incoming"], 1)
        act(a, "request", 409)
        act(a, "accept", 403)
        chat = "/api/network/messages"
        msg = dict(target=bid, message="Library at 3?")
        self.assertEqual(a.post(chat, json=msg).status_code, 403)
        act(b, "accept")
        self.assertEqual(stats(a)["connected"], 1)
        sent = a.post(chat, json=msg).json()["items"][0]
        self.assertEqual(stats(b)["unread"], 1)
        self.assertEqual(
            b.get(f"{chat}/{aid}").json()["items"][0]["body"], msg["message"]
        )
        self.assertEqual(outsider.get(f"{chat}/{bid}").status_code, 403)
        b.post(chat, json=dict(target=aid, read_through=sent["id"]))
        self.assertEqual(stats(b)["unread"], 0)
        act(b, "block")
        self.assertEqual(a.get(f"{chat}/{bid}").status_code, 404)
        act(a, "request", 404)
        act(b, "unblock")
        act(a, "request")
        act(b, "accept")
        self.assertEqual(a.get(f"{chat}/{bid}").json()["items"], [])
        act(a, "disconnect")
        self.assertEqual(stats(b)["connected"], 0)
        self.assertEqual(a.post(chat, json=msg).status_code, 403)

    def test_other_session_revocation(self):
        a, email = self.register("student")
        b = self.client()
        self.assertEqual(self.login(b, email).status_code, 200)
        self.assertEqual(a.get("/api/auth/sessions").json()["total"], 2)
        self.assertEqual(a.post("/api/auth/end-others", json={}).status_code, 200)
        self.assertEqual(b.get("/api/me").status_code, 401)
        self.assertEqual(a.get("/api/me").status_code, 200)

    def test_photo_pack_and_attribution(self):
        c = self.client()
        credits = c.get("/campuses/credits.html")
        self.assertEqual(credits.status_code, 200)
        keys = set(re.findall(r'src="(pk\d+)\.webp"', credits.text))
        self.assertGreaterEqual(len(keys), 29)
        known = {item["code"] for item in c.get("/api/directory").json()}
        self.assertFalse(keys - known)
        for key in keys:
            asset = c.get(f"/campuses/{key}.webp")
            self.assertEqual(asset.content[8:12], b"WEBP")
            self.assertGreater(len(asset.content), 1000)

    def feed_member(self, name):
        c, _ = self.register("student")
        r = c.post(
            "/api/network/profile",
            json=dict(name=name, revision=0, listed=True, details={}),
        )
        self.assertEqual(r.status_code, 200, r.text)
        return c, r.json()["id"]

    def connect_pair(self, a, aid, b, bid):
        for c, t, action in [(a, bid, "request"), (b, aid, "accept")]:
            r = c.post("/api/network/connection", json=dict(target=t, action=action))
            self.assertEqual(r.status_code, 200, r.text)

    def post_id(self, c, scope="campus", topic="Project"):
        r = c.post(
            "/api/feed", json=dict(audience=scope, topic=topic, body="Rooftop gardens")
        )
        self.assertEqual(r.status_code, 200, r.text)
        return r.json()["id"]

    def activity(self, c, p, action, text="", status=200, comment=0):
        r = c.post(
            "/api/feed/action",
            json=dict(post=p, action=action, text=text, comment=comment),
        )
        self.assertEqual(r.status_code, status, r.text)

    def test_feed_permissions(self):
        a, aid = self.feed_member("Mina A")
        b, bid = self.feed_member("Peer B")
        guest, _ = self.register()
        other, _ = self.second()
        self.assertEqual(self.client().get("/api/feed").status_code, 401)
        self.assertEqual(guest.get("/api/feed").status_code, 403)
        p = self.post_id(a)
        self.activity(other, p, "comment", "test", 404)
        self.activity(b, p, "delete", status=403)
        self.assertEqual(other.get(f"/api/feed?post={p}").json()["items"], [])
        self.activity(b, p, "comment", "Grow basil")
        self.activity(b, p, "reaction", "Helpful")
        self.activity(b, p, "reaction", "Like")
        self.activity(b, p, "save", "yes")
        self.assertEqual(a.get("/api/workspace").json()["feed_unread"], 2)
        self.assertEqual(
            b.get("/api/feed?tab=saved").json()["items"][0]["reactions"], {"Like": 1}
        )
        self.assertEqual(
            b.post(
                "/api/network/connection", json=dict(target=aid, action="block")
            ).status_code,
            200,
        )
        self.assertEqual(b.get(f"/api/feed/comments/{p}").status_code, 404)
        self.assertEqual(a.get("/api/feed/alerts").json(), [])
        self.assertEqual(a.get(f"/api/feed?post={p}").json()["items"][0]["comments"], 0)
        self.assertEqual(b.get(f"/api/feed?post={p}").json()["items"], [])

    def test_private_feed_disconnect(self):
        a, aid = self.feed_member("Zoya A")
        b, bid = self.feed_member("Zara B")
        p = self.post_id(a, "connections")
        self.activity(b, p, "interest", "yes", 404)
        self.connect_pair(a, aid, b, bid)
        self.activity(b, p, "save", "yes")
        self.activity(b, p, "comment", "Ready")
        self.assertEqual(
            b.get(f"/api/feed/comments/{p}").json()["items"][0]["body"], "Ready"
        )
        self.assertEqual(
            b.post(
                "/api/network/connection", json=dict(target=aid, action="disconnect")
            ).status_code,
            200,
        )
        self.assertEqual(b.get(f"/api/feed?tab=saved&post={p}").json()["items"], [])
        self.assertEqual(b.get(f"/api/feed/comments/{p}").status_code, 404)

    def test_project_interest_and_alerts(self):
        a, aid = self.feed_member("Sam A")
        b, bid = self.feed_member("Arif B")
        stranger, sid = self.feed_member("Rana C")
        p = self.post_id(a)
        self.activity(b, p, "interest", "yes")
        path = f"/api/feed?post={p}"
        self.assertEqual(
            a.get(path).json()["items"][0]["partners"], [dict(id=bid, name="Arif B")]
        )
        self.assertEqual(stranger.get(path).json()["items"][0]["partners"], [])
        alerts = a.get("/api/feed/alerts").json()
        self.assertEqual(alerts[0]["kind"], "interest")
        a.post("/api/feed/read", json=dict(through=alerts[0]["id"]))
        self.assertEqual(a.get("/api/workspace").json()["feed_unread"], 0)
        self.activity(a, p, "close")
        self.activity(stranger, p, "interest", "yes", 409)
        self.activity(b, p, "interest", "")
        self.activity(a, p, "reopen")
        self.activity(b, p, "comment", "I can help")
        cid = a.get(f"/api/feed/comments/{p}").json()["items"][0]["id"]
        self.activity(stranger, p, "remove_comment", comment=cid, status=404)
        self.activity(a, p, "remove_comment", comment=cid)
        self.activity(a, p, "delete")
        self.assertEqual(b.get(path).json()["items"], [])
        self.assertEqual(a.get("/api/feed/alerts").json(), [])

    def test_hidden_profile_and_validation(self):
        a, aid = self.feed_member("Shan A")
        b, _ = self.register("student")
        p = self.post_id(a)
        body = dict(audience="campus", topic="Update", body="Text")
        self.assertEqual(b.post("/api/feed", json=body).status_code, 403)
        self.assertEqual(
            a.post("/api/feed", json=dict(body, body="  ")).status_code, 422
        )
        self.activity(b, p, "interest", "yes", 403)
        self.activity(b, p, "reaction", "Bad", 422)
        self.activity(b, p, "comment", " ", 422)
        a.post(
            "/api/network/profile",
            json=dict(name="Shan A", revision=1, listed=False, details={}),
        )
        self.assertEqual(b.get(f"/api/feed?post={p}").json()["items"], [])
        self.activity(b, p, "comment", "hi", 404)
        self.activity(a, p, "delete")

    def test_network_mutual_and_seen(self):
        a, aid = self.feed_member("Ali A")
        b, bid = self.feed_member("Sara B")
        c, cid = self.feed_member("Taha C")
        self.connect_pair(a, aid, b, bid)
        self.connect_pair(b, bid, c, cid)
        self.assertEqual(
            next(
                x["mutual"]
                for x in a.get("/api/network").json()["people"]
                if x["id"] == cid
            ),
            1,
        )
        path = "/api/network/messages"
        sent = a.post(path, json=dict(target=bid, message="Hi")).json()["items"][0]
        self.assertFalse(sent["seen"])
        b.post(path, json=dict(target=aid, read_through=sent["id"]))
        self.assertTrue(a.get(f"{path}/{bid}").json()["items"][0]["seen"])

    def test_dev_origin_is_local_and_opt_in(self):
        c = self.client()
        origin = {"origin": "http://127.0.0.1:3000"}
        path = "/api/auth/logout"
        self.assertEqual(c.post(path, headers=origin).status_code, 403)
        with patch.dict(os.environ, {"CAMPUS_LOCAL_DEV": "1"}):
            self.assertNotEqual(c.post(path, headers=origin).status_code, 403)
            self.assertEqual(
                c.post(path, headers={"origin": "https://example.org"}).status_code, 403
            )
            with patch.object(main, "MODE", "smtp"):
                self.assertEqual(c.post(path, headers=origin).status_code, 403)

    def test_feed_cursors(self):
        a, _ = self.feed_member("Sam Quinn")
        ids = [self.post_id(a, "connections", "Question") for _ in range(11)]
        first = a.get("/api/feed?tab=mine").json()
        self.assertTrue(first["more"])
        self.assertEqual([p["id"] for p in first["items"]], ids[:0:-1])
        last = a.get(f"/api/feed?tab=mine&before={ids[1]}").json()
        self.assertFalse(last["more"])
        self.assertEqual(last["items"][0]["id"], ids[0])
        self.assertEqual(a.get("/api/feed?before=-1").status_code, 422)

    def test_live_thread_permissions(self):
        from starlette.websockets import WebSocketDisconnect

        a, aid = self.feed_member("Jamal Khan")
        b, bid = self.feed_member("Maryam Khan")
        # Starlette otherwise uses ws://testserver and omits the 127.0.0.1 session cookie.
        path = main.ORIGIN.replace("http://", "ws://") + f"/api/network/live/{bid}"

        def denied(client, origin):
            with self.assertRaises(WebSocketDisconnect):
                with client.websocket_connect(path, headers={"origin": origin}):
                    self.fail("Unexpected websocket access")

        denied(a, main.ORIGIN)
        self.connect_pair(a, aid, b, bid)
        denied(a, "https://example.org")
        denied(self.client(), main.ORIGIN)
        with a.websocket_connect(path, headers={"origin": main.ORIGIN}):
            pass

    def service(self, c, op, code=200, **kw):
        res = self.act(c, "services", dict(op=op, **kw))
        self.assertEqual(res.status_code, code, res.text[:450])
        return res.json()

    def role_account(self, admin, role):
        client, email = self.register()
        uid = client.get("/api/me").json()["id"]
        change = admin.post(
            f"/api/admin/users/{uid}", json=dict(role=role, enabled=True)
        )
        self.assertEqual(change.status_code, 200)
        self.assertEqual(self.login(client, email).status_code, 200)
        return client, uid

    def test_vendor_workflow_and_reviews(self):
        op = self.operator()
        vendor, vid = self.role_account(op, "cafe")
        second, sid = self.role_account(op, "cafe")
        student, _ = self.register("student")
        other, _ = self.second()
        name = "Delta Kitchen"
        self.service(vendor, "food.apply", name=name, location="Hall 2", hours="9 to 5")
        menu = dict(
            index=-1,
            cafe=name,
            name="Noodle bowl",
            price=250,
            drink=False,
            available=True,
            upload=self.sample,
            serving="Small",
            special=True,
        )
        self.service(vendor, "food.item", 403, **menu)
        self.service(
            second, "food.manage", 403, cafe=name, owner=sid, status="Approved"
        )
        self.service(op, "food.manage", cafe=name, owner=vid, status="Approved")
        self.service(second, "food.item", 403, **menu)
        self.service(vendor, "food.item", **menu)
        self.service(vendor, "food.item", 409, **menu)
        snap = student.get("/api/workspace").json()
        index = next(i for i, x in enumerate(snap["data"]["food"]) if x["cafe"] == name)
        self.assertTrue(snap["data"]["food"][index]["special"])
        with patch("api.services.now", return_value="2100-01-01T00:00"):
            later = student.get("/api/workspace").json()
            self.assertFalse(later["data"]["food"][index]["special"])
        photo = snap["data"]["food"][index]["photo"]
        self.assertEqual(student.get(f"/api/food/photo/{photo}").status_code, 200)
        self.assertEqual(other.get(f"/api/food/photo/{photo}").status_code, 404)
        self.service(student, "food.favorite", index=index)
        self.service(student, "food.rate", index=index, stars=4)
        self.service(student, "food.review", cafe=name, stars=5, body="Fresh meal")
        self.service(student, "food.review", cafe=name, stars=4, body="Edited")
        snap = vendor.get("/api/workspace").json()
        item = next(i for i, x in enumerate(snap["data"]["food"]) if x["cafe"] == name)
        self.assertEqual(snap["data"]["food"][item]["ratings"], {})
        self.assertFalse(snap["data"]["food"][item]["favorite"])
        self.assertEqual(
            len(
                next(v for v in snap["services"]["vendors"] if v["name"] == name)[
                    "reviews"
                ]
            ),
            1,
        )
        changed = self.service(
            vendor, "food.item", **dict(menu, index=item, price=225, upload="")
        )
        self.assertEqual(
            [n["price"] for n in changed["data"]["food"][item]["history"]], [250, 225]
        )
        self.service(op, "food.manage", cafe=name, owner=vid, status="Paused")
        self.assertNotIn(name, student.get("/api/workspace").text)
        self.assertEqual(student.get(f"/api/food/photo/{photo}").status_code, 404)
        self.service(vendor, "food.item", 403, **menu)

    def test_mentor_slots_feedback_and_privacy(self):
        op = self.operator()
        mentor, mid = self.feed_member("Peer mentor")
        student, sid = self.feed_member("Mentee")
        stranger, _ = self.feed_member("Observer")
        other, _ = self.second()
        args = dict(
            expertise="Programming",
            languages="Urdu",
            background="ICS",
            mode="Online",
            bio="Python tutor",
        )
        self.service(mentor, "help.guide", **args)
        slot = "2099-01-01T11:30"
        self.service(mentor, "help.slot", 403, slot=slot)
        self.service(op, "help.approve", id=mid, status="Approved")
        self.service(mentor, "help.slot", 422, slot="2099-01-01T11:20")
        self.service(mentor, "help.slot", slot=slot)
        self.assertNotIn("Python tutor", other.get("/api/workspace").text)
        self.service(
            student,
            "help.request",
            id=mid,
            slot=slot,
            goal="Private recursion practice",
        )
        self.service(stranger, "help.request", 409, id=mid, slot=slot, goal="Test")
        self.service(mentor, "help.slot", 409, slot=slot)
        self.service(student, "help.session", 403, index=0, status="Accepted")
        self.service(mentor, "help.session", index=0, status="Accepted")
        self.service(mentor, "help.slot", slot="2099-01-03T10:00")
        moved = self.service(student, "help.move", index=0, slot="2099-01-03T10:00")
        self.assertEqual(moved["data"]["bookings"][0]["status"], "Requested")
        self.service(mentor, "help.session", index=0, status="Accepted")
        self.service(mentor, "help.session", index=0, status="Completed")
        self.service(student, "help.feedback", index=0, stars=5)
        self.service(student, "help.report", index=0, reason="Private complaint")
        for c in (stranger, other, op):
            self.assertNotIn("Private recursion practice", c.get("/api/workspace").text)
        self.assertNotIn("Private complaint", mentor.get("/api/workspace").text)
        self.assertIn("Private complaint", op.get("/api/workspace").text)
        self.service(op, "help.resolve", index=0)

    def test_guidance_and_score_privacy(self):
        a, _ = self.register()
        b, bid = self.feed_member("Guide")
        self.service(a, "ask.new", program="BSCS", q="Which programming language?")
        self.service(b, "ask.reply", index=0, body="Check the department outline")
        self.service(b, "ask.accept", 403, index=0, answer=0)
        self.service(a, "ask.vote", index=0, answer=0)
        self.service(a, "ask.accept", index=0, answer=0)
        self.service(a, "ask.follow", index=0)
        self.service(a, "ask.save", index=0)
        q = b.get("/api/workspace").json()["data"]["topics"][0]
        self.assertEqual(q["answers"][0]["total"], 1)
        self.assertEqual(q["accepted"], 0)
        self.assertFalse(q["saved"] or q["following"])
        scenario = dict(
            label="Private calculation",
            marks=[90, 85, 71],
            weights=[20, 30, 50],
            target=80,
        )
        self.service(a, "explore.score", **scenario)
        self.service(a, "explore.score", 422, **dict(scenario, weights=[20, 20, 10]))
        self.assertNotIn(scenario["label"], b.get("/api/workspace").text)

    def test_alumni_review_and_publication(self):
        op = self.operator()
        c, email = self.register()
        uid = c.get("/api/me").json()["id"]
        student, _ = self.register("student")
        self.service(c, "help.graduate", degree="CS", year=2020)
        self.service(c, "help.verify", 403, id=uid, status="Approved")
        self.service(op, "help.verify", id=uid, status="Approved")
        self.assertEqual(c.get("/api/me").status_code, 401)
        self.assertEqual(self.login(c, email).status_code, 200)
        body = dict(
            title="Internship role",
            body="Summer role",
            url="https://example.org/jobs",
            due="2099-12-01",
        )
        self.service(c, "help.job", 422, **dict(body, url="http://example.org"))
        job = self.service(c, "help.job", **body)["services"]["jobs"][0]
        self.assertNotIn("Internship role", student.get("/api/workspace").text)
        self.service(op, "help.publish", id=job["id"], status="Approved")
        self.assertIn("Internship role", student.get("/api/workspace").text)

    def move(self, c, key, idx=-1, expected=200, **v):
        res = self.act(c, key, v, idx)
        self.assertEqual(res.status_code, expected, res.text[:220])
        return res.json()

    def isolate_workspace(self):
        # Preserve the shared suite's campus fixture, including legacy event order.
        with main.connect() as db:
            row = db.execute(
                "SELECT version,body::text,services::text FROM campus_data WHERE id=1"
            ).fetchone()

        def restore():
            with main.connect() as db:
                db.execute(
                    "UPDATE campus_data SET version=%s,body=%s::jsonb,services=%s::jsonb WHERE id=1",
                    (row["version"], row["body"], row["services"]),
                )

        self.addCleanup(restore)

    def test_community_group(self):
        self.isolate_workspace()
        lead, lid = self.feed_member("Lead Student")
        other, oid = self.feed_member("Study Partner")
        outside, _ = self.register("student")
        v = dict(
            kind="Study circle", name="Thursday graph lab", where="Lab 1", approval=True
        )
        self.move(lead, "groups", expected=403, **dict(v, kind="Society"))
        idx = len(self.move(lead, "groups", **v)["data"]["groups"]) - 1
        self.move(other, "groups", idx, action="join")
        self.move(other, "groups", idx, 403, action="post", body="Too early")
        self.move(lead, "groups", idx, action="accept", user=oid)
        self.move(other, "groups", idx, action="post", body="Member-only proof")
        self.assertNotIn("Member-only proof", outside.get("/api/workspace").text)
        self.move(
            lead, "groups", idx, action="task", title="Read notes", due="2099-10-01"
        )
        self.move(other, "groups", idx, action="claim", pos=0)
        self.move(lead, "groups", idx, 403, action="claim", pos=0)
        self.move(other, "groups", idx, action="finish", pos=0)
        self.move(lead, "groups", idx, action="transfer", user=oid)
        self.move(lead, "groups", idx, 403, action="close")
        self.move(other, "groups", idx, action="close")
        self.move(lead, "groups", idx, 409, action="post", body="Closed")
        self.move(other, "groups", idx, action="close")
        self.move(lead, "groups", idx, action="leave")

    def test_community_loan(self):
        self.isolate_workspace()
        op = self.operator()
        a, aid = self.feed_member("Lender Fellow")
        b, bid = self.feed_member("First Borrower")
        c, cid = self.feed_member("Next Borrower")
        idx = len(self.move(a, "loans", name="Lab kit")["data"]["loans"]) - 1
        self.move(b, "loans", idx, action="request", due="2099-02-01")
        self.move(c, "loans", idx, 403, action="approve")
        self.move(a, "loans", idx, action="approve")
        queue = self.move(c, "loans", idx, action="request", due="2099-02-02")["data"][
            "loans"
        ][idx]
        self.assertEqual((queue["position"], queue["user"]), (1, -1))
        self.move(b, "loans", idx, action="dispute", reason="Private dispute note")
        self.assertNotIn("Private dispute note", c.get("/api/workspace").text)
        self.move(b, "loans", idx, 409, action="return")
        decision = dict(index=idx, decision="Resume loan", reason="Ready for handover")
        self.service(a, "review.loan", 403, **decision)
        self.service(op, "review.loan", **decision)
        self.move(b, "loans", idx, action="return")
        changed = self.move(a, "loans", idx, action="confirm")["data"]["loans"][idx]
        self.assertEqual(
            (changed["state"], changed["user"], changed["returns"]), (1, cid, 1)
        )

    def test_community_waitlist(self):
        self.isolate_workspace()
        admin = self.operator()
        a, aid = self.feed_member("Volunteer One")
        b, bid = self.feed_member("Volunteer Two")
        c, cid = self.feed_member("Volunteer Three")
        idx = (
            len(
                self.move(
                    admin,
                    "events",
                    name="Repair meetup",
                    location="Room 12",
                    day="2099-09-13",
                    time="12:00",
                    cap=2,
                    need=1,
                )["data"]["events"]
            )
            - 1
        )
        for client in (a, b, c):
            data = self.move(client, "events", idx, action="register")["data"][
                "events"
            ][idx]
        self.assertEqual((data["position"], data["count"], data["joins"]), (1, 2, []))
        self.move(c, "events", idx, 403, action="pledge")
        self.move(a, "events", idx, action="pledge")
        self.move(a, "events", idx, 403, action="pledge")
        self.move(a, "events", idx, action="register")
        data = c.get("/api/workspace").json()["data"]["events"][idx]
        self.assertEqual((data["position"], data["joins"], data["bags"]), (0, [cid], 0))
        self.move(b, "events", idx, 403, action="cancel", reason="No venue")
        self.move(admin, "events", idx, action="cancel", reason="No venue")
        self.move(c, "events", idx, 403, action="register")

    def test_community_appeal_and_notices(self):
        self.isolate_workspace()
        admin = self.operator()
        a, _ = self.register("applicant")
        b, _ = self.register("student")
        self.service(a, "ask.new", q="Which lab is open?", program="Physics")
        self.move(b, "topics", 0, flag=True)
        self.service(
            admin,
            "review.topic",
            index=0,
            decision="Hidden",
            reason="Clarification needed",
        )
        self.assertNotIn("Which lab is open?", b.get("/api/workspace").text)
        self.service(b, "review.appeal", 403, index=0, reason="Not mine")
        self.service(a, "review.appeal", index=0, reason="Need orientation")
        self.service(
            admin, "review.topic", index=0, decision="Visible", reason="Restored"
        )
        self.assertIn("Which lab is open?", b.get("/api/workspace").text)
        self.assertTrue(
            self.service(a, "notices.read", index=0)["data"]["notes"][0]["seen"]
        )
        self.service(b, "notices.mute", 403, page="reports")
        self.assertEqual(
            self.service(b, "notices.mute", page="groups")["services"]["muted"],
            ["groups"],
        )
        self.assertEqual(
            self.service(b, "notices.mute", page="groups")["services"]["muted"], []
        )

    def test_club_event_publication(self):
        self.isolate_workspace()
        admin = self.operator()
        organizer, _ = self.role_account(admin, "organizer")
        other, _ = self.role_account(admin, "organizer")
        student, _ = self.register("student")
        data = self.move(
            organizer, "groups", kind="Society", name="Civic League", where="Library"
        )
        pos = len(data["data"]["groups"]) - 1
        self.move(student, "groups", pos, action="join")
        args = dict(
            name="Reuse workshop",
            groupIndex=pos,
            day="2099-09-13",
            time="12:00",
            need=0,
            cap=5,
            location="Library",
        )
        self.move(other, "events", expected=403, **args)
        self.move(organizer, "events", **args)
        self.assertNotIn("Reuse workshop", student.get("/api/workspace").text)
        events = admin.get("/api/workspace").json()["data"]["events"]
        self.move(admin, "events", len(events) - 1, approved=True)
        snap = student.get("/api/workspace").json()["data"]
        self.assertEqual(snap["events"][-1]["club"], "Civic League")
        self.assertIn("Reuse workshop", snap["notes"][0]["text"])

    def workspace_decision(self, op, uid, role, status):
        rows = op.get("/api/admin/access").json()
        row = next(r for r in rows if r["member_id"] == uid and r["role"] == role)
        data = dict(member_id=uid, role=role, status=status, updated=row["updated"])
        response = op.post("/api/admin/access", json=data)
        self.assertEqual(response.status_code, 200, response.text)
        return data

    def test_workspace_grants(self):
        self.isolate_workspace()
        op = self.operator()
        student, uid = self.feed_member("Club Leader")
        outsider, _ = self.second()

        def switch(role, expected=200):
            res = student.post("/api/auth/workspace", json=dict(role=role))
            self.assertEqual(res.status_code, expected, res.text)

        switch("admin", 403)
        switch("cafe", 403)
        self.assertEqual(
            student.post(
                "/api/auth/request-access", json=dict(role="admin", reason="No")
            ).status_code,
            422,
        )
        for role in ("cafe", "organizer", "facilities"):
            args = dict(role=role, reason="Campus role request")
            self.assertEqual(
                student.post("/api/auth/request-access", json=args).status_code, 200
            )
            self.assertEqual(
                student.post("/api/auth/request-access", json=args).status_code, 409
            )
            switch(role, 403)
            self.assertEqual(outsider.get("/api/admin/access").status_code, 403)
            saved = self.workspace_decision(op, uid, role, "Approved")
            self.assertEqual(op.post("/api/admin/access", json=saved).status_code, 409)
            switch(role)
            data = student.get("/api/workspace").json()
            self.assertEqual(
                (data["account"]["primary_role"], data["account"]["role"]),
                ("student", role),
            )
            self.assertEqual(student.get("/api/admin/users").status_code, 403)
            if role == "cafe":
                self.service(
                    student,
                    "food.apply",
                    name="Garden kiosk",
                    location="Library",
                    hours="9 to 3",
                )
                self.service(
                    op, "food.manage", cafe="Garden kiosk", owner=uid, status="Approved"
                )
                self.service(
                    student,
                    "food.item",
                    index=-1,
                    cafe="Garden kiosk",
                    name="Tea",
                    price=100,
                    drink=True,
                    available=True,
                )
            elif role == "organizer":
                self.move(
                    student,
                    "groups",
                    kind="Society",
                    name="Cultural Society",
                    where="Hall",
                )
            else:
                self.assertIn(
                    uid, [m["id"] for m in op.get("/api/workspace").json()["staff"]]
                )
            switch("student")
            if role == "cafe":
                menu = student.get("/api/workspace").json()["data"]["food"]
                pos = next(
                    i for i, item in enumerate(menu) if item["cafe"] == "Garden kiosk"
                )
                self.service(student, "food.rate", 403, index=pos, stars=5)
                self.service(
                    student,
                    "food.review",
                    403,
                    cafe="Garden kiosk",
                    stars=5,
                    body="Great",
                )
            self.assertEqual(student.get("/api/me").json()["role"], "student")
        switch("cafe")
        self.workspace_decision(op, uid, "cafe", "Revoked")
        self.assertEqual(student.get("/api/me").status_code, 401)

    def test_workspace_manual_review(self):
        op = self.operator()
        other, _ = self.second()
        student = self.client()
        address = secrets.token_hex(6) + "@dept.pucit.edu.pk"
        for invalid in (
            "bad@gmail.com",
            "wrong@pucit.edu.pk.evil.org",
            "x@notpucit.edu.pk",
            "x@student.uet.edu.pk",
        ):
            self.assertEqual(
                student.post(
                    "/api/auth/start",
                    json=dict(email=invalid, purpose="membership", campus_id=1),
                ).status_code,
                422,
            )
        fields = self.start(student, address, "membership")
        result = student.post("/api/auth/finish", json=fields)
        self.assertEqual(result.status_code, 200, result.text)
        acct = student.get("/api/me").json()
        self.assertEqual(acct["role"], "applicant")
        self.assertIsNone(acct["university"])
        self.assertEqual(self.act(student, "issues", {}).status_code, 403)
        self.workspace_decision(op, acct["id"], "student", "Approved")
        self.assertEqual(student.get("/api/me").status_code, 401)
        self.assertEqual(self.login(student, address).status_code, 200)
        self.assertEqual(student.get("/api/me").json()["university"], address)
        with main.connect() as db:
            self.assertFalse(main.uni.owns(db, 1, address))

    def test_workspace_other_campus_and_review(self):
        op = self.operator()
        user, address = self.register()
        uid = user.get("/api/me").json()["id"]
        candidate = secrets.token_hex(6) + "@learn.pucit.edu.pk"
        self.assertEqual(
            user.post("/api/auth/upgrade", json=dict(email=candidate)).status_code, 200
        )
        proof = dict(email=candidate, code=self.mail[candidate])
        self.assertTrue(
            user.post("/api/auth/confirm-university", json=proof).json()["pending"]
        )
        self.assertEqual(user.get("/api/me").json()["role"], "applicant")
        self.workspace_decision(op, uid, "student", "Approved")
        self.assertEqual(self.login(user, address).status_code, 200)
        self.assertEqual(user.get("/api/me").json()["university"], candidate)
        second, email = self.second()
        self.assertEqual(
            second.post(
                "/api/auth/request-access",
                json=dict(role="facilities", reason="Campus repair team"),
            ).status_code,
            200,
        )
        peer = second.get("/api/me").json()["id"]
        self.assertFalse(
            any(x["member_id"] == peer for x in op.get("/api/admin/access").json())
        )
        self.assertEqual(
            op.post(
                "/api/admin/access",
                json=dict(
                    member_id=peer, role="facilities", status="Approved", updated="x"
                ),
            ).status_code,
            403,
        )

    def test_humraah_private_conversations(self):
        op = self.operator()
        a, _ = self.register("student")
        b, _ = self.register("student")
        t, _ = self.register()
        c, _ = self.second()
        tid = t.get("/api/me").json()["id"]

        def change(client, cmd, status=200, **kw):
            res = client.post("/api/humraah", json=dict(op=cmd, **kw))
            self.assertEqual(res.status_code, status, res.text)

        change(t, "apply", languages="Urdu", intro="Available to listen")
        change(a, "request", 403, id=tid)
        change(t, "approve", 403, id=tid, revision=1)
        change(op, "approve", id=tid, revision=1)
        self.assertIn(
            tid,
            [
                p["id"]
                for p in a.get("/api/humraah").json()["profiles"]
                if p["kind"] == "Teacher"
            ],
        )
        change(c, "request", 403, id=tid)
        change(a, "request", id=tid)
        change(a, "request", 409, id=tid)
        row = t.get("/api/humraah").json()["chats"][0]
        cid = row["id"]
        self.assertNotIn("email", row)
        self.assertEqual(t.get("/api/workspace").json()["support_unread"], 1)
        change(a, "send", 403, id=cid, text="Wait")
        change(b, "accept", 403, id=cid)
        change(a, "accept", 403, id=cid)
        change(t, "accept", id=cid)
        marker = "Please help me adjust to classes."
        change(a, "send", id=cid, text=marker)
        path = f"/api/humraah/{cid}"
        self.assertEqual(t.get(path).json()[0]["body"], marker)
        for client in [op, b, c]:
            self.assertEqual(client.get(path).status_code, 403)
            change(client, "send", 403, id=cid, text="No")
            self.assertNotIn(marker, client.get("/api/workspace").text)
        change(t, "send", id=cid, text="What part has been hardest?")
        change(a, "seen", id=cid, revision=a.get(path).json()[-1]["id"])
        self.assertEqual(a.get("/api/workspace").json()["support_unread"], 0)
        change(a, "block", id=cid)
        change(a, "request", 403, id=tid)
        self.assertEqual(t.get(path).status_code, 403)
        with main.connect() as db:
            self.assertFalse(
                db.execute(
                    "SELECT 1 FROM hum_messages WHERE chat=%s", (cid,)
                ).fetchone()
            )

    def test_humraah_peer_pause(self):
        op = self.operator()
        a, _ = self.register("student")
        b, _ = self.register("student")
        uid = b.get("/api/me").json()["id"]
        route = "/api/humraah"
        self.assertEqual(
            b.post(
                route,
                json=dict(op="apply", intro="First semester", languages="English"),
            ).status_code,
            200,
        )
        self.assertEqual(
            op.post(route, json=dict(op="approve", id=uid, revision=1)).status_code, 200
        )
        self.assertEqual(
            a.post(route, json=dict(op="request", id=uid)).status_code, 200
        )
        self.assertEqual(b.post(route, json=dict(op="pause")).status_code, 200)
        self.assertFalse(a.get(route).json()["chats"])
        self.assertEqual(
            a.post(route, json=dict(op="request", id=uid)).status_code, 403
        )
