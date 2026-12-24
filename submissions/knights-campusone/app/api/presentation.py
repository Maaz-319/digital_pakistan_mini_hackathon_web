"""Optional presentation records for the private local PUCIT workspace only."""

from datetime import datetime, timedelta
from fastapi import HTTPException
import secrets
from . import main, role_check, campus, services, humraah


def add_listeners(db, credentials, cid, users):
    """Create sample volunteers once. Never approve an existing application."""
    for alias, role, name in [
        ("peer", "student", "Mahnoor Ali"),
        ("teacher", "applicant", "Kamran Saeed"),
    ]:
        address = alias + "@roles.pucit.test"
        if db.execute("SELECT 1 FROM mailboxes WHERE email=%s", (address,)).fetchone():
            raise SystemExit("A listener address is already in use. No changes saved.")
        secret = secrets.token_urlsafe(15)
        uid = db.execute(
            "INSERT INTO members(display_name,password_hash,role,campus_id) VALUES(%s,%s,%s,%s) RETURNING id",
            (name, main.password(secret), role, cid),
        ).fetchone()["id"]
        db.execute(
            "INSERT INTO mailboxes VALUES(%s,%s,true,%s,now())",
            (address, uid, role == "student"),
        )
        users[alias] = dict(id=uid, role=role, name=name, campus_id=cid)
        main.audit(db, None, "local_role_created", uid)
        credentials.append((role, address, secret))
    for alias, intro in [
        (
            "peer",
            "I can listen if you are missing home or finding it hard to make friends.",
        ),
        (
            "senior",
            "I remember my first semester. We can talk about exam pressure or finding your place on campus.",
        ),
        (
            "teacher",
            "I can listen when coursework feels overwhelming and help you plan a conversation with your department.",
        ),
        (
            "alumni",
            "We can talk about confidence, interviews or feeling uncertain about life after graduation.",
        ),
    ]:
        person = users[alias]
        if db.execute(
            "select 1 from hum_listeners where member=%s", (person["id"],)
        ).fetchone():
            continue
        humraah.act(
            db,
            person,
            humraah.Action(op="apply", intro=intro, languages="Urdu, English"),
        )
        humraah.act(
            db,
            users["admin"],
            humraah.Action(op="approve", id=person["id"], revision=1),
        )
    db.execute(
        "UPDATE campus_data SET services=jsonb_set(services,'{presentation_listeners}','true'::jsonb) WHERE id=%s",
        (cid,),
    )
    main.audit(db, None, "local_listeners_created", users["admin"]["id"])


def prepare():
    if main.MODE != "mailpit" or main.ORIGIN != "http://127.0.0.1:8000":
        raise SystemExit("Use the local Mailpit installation only.")
    main.check()
    with main.connect() as db:
        credentials = role_check.ensure_accounts(db, "pucit", reuse=True)
        cid = db.execute(
            "SELECT id FROM campuses WHERE directory_code='pucit'"
        ).fetchone()["id"]
        record = db.execute(
            "SELECT body,services,version FROM campus_data WHERE id=%s FOR UPDATE",
            (cid,),
        ).fetchone()
        if record["services"].get("presentation_listeners"):
            raise SystemExit("Presentation records already exist. No changes made.")
        users = {}
        for role in role_check.ROLES:
            u = db.execute(
                """SELECT m.id, m.role, m.display_name AS name, m.campus_id
                FROM members m JOIN mailboxes b ON m.id=b.member_id
                WHERE b.email=%s AND b.is_primary AND m.enabled AND m.role=%s AND m.campus_id=%s
                AND EXISTS(SELECT 1 FROM audit WHERE target=m.id AND event='local_role_created')
                FOR UPDATE OF m""",
                (role + "@roles.pucit.test", role, cid),
            ).fetchone()
            if not u:
                raise SystemExit("A sample account has changed. No changes made.")
            users[role] = u
        if "help" in campus.uni.profile(db, cid)["disabled"]:
            raise SystemExit("HumRaah is disabled for this campus. No changes saved.")
        if record["services"].get("presentation_v1"):
            add_listeners(db, credentials, cid, users)
            return credentials
        if str(users["senior"]["id"]) in record["services"].get("guides", {}):
            raise SystemExit(
                "The sample mentor already has a profile. No changes made."
            )
        version = record["version"]

        def act(role, module, position=-1, **values):
            nonlocal version
            campus.execute(
                db,
                users[role],
                campus.Action(
                    version=version, module=module, index=position, value=values
                ),
            )
            version += 1

        def service(role, op, **values):
            act(role, "services", op=op, **values)

        today = datetime.now(services.PKT).date()

        def after(days):
            return (today + timedelta(days=days)).isoformat()

        # New reports are inserted first. Updates below apply only to that report.
        for title, place, kind, stage in [
            ("Loose backrest on the reading chair", "Library", "Furniture", 4),
            (
                "Monitor flickers when connected to the lab computer",
                "Lab 3",
                "Computer",
                2,
            ),
            ("Water cooler tap is leaking", "Cafeteria", "Water supply", 1),
            (
                "Projector image cuts out during lectures",
                "Lecture hall",
                "Projector",
                0,
            ),
        ]:
            act("student", "issues", title=title, place=place, kind=kind)
            if stage:
                act(
                    "admin",
                    "issues",
                    0,
                    stage=0,
                    command="assign",
                    to=users["facilities"]["id"],
                )
                act("facilities", "issues", 0, stage=1)
            if stage >= 2:
                act(
                    "facilities",
                    "issues",
                    0,
                    stage=2,
                    note="Tightened the backrest and checked the chair."
                    if stage == 4
                    else "Replaced the display cable and tested the monitor.",
                )
            if stage == 4:
                act("student", "issues", 0, stage=4)

        cafe = "Courtyard Kitchen"
        service(
            "cafe",
            "food.apply",
            name=cafe,
            location="Student centre",
            hours="Mon to Fri, 8 am to 4 pm",
        )
        service(
            "admin",
            "food.manage",
            cafe=cafe,
            owner=users["cafe"]["id"],
            status="Approved",
        )
        for name, price, drink in [
            ("Chicken tikka wrap", 250, False),
            ("Chana chaat", 140, False),
            ("Mint lemonade", 90, True),
        ]:
            service(
                "cafe",
                "food.item",
                index=-1,
                cafe=cafe,
                name=name,
                price=price,
                drink=drink,
                available=True,
                special=drink,
            )
        service(
            "student",
            "food.review",
            cafe=cafe,
            stars=4,
            body="The wrap is filling. The lunch queue moves quickly after 1 pm.",
        )
        act(
            "organizer",
            "groups",
            kind="Society",
            name="Campus Makers",
            where="Lab 3",
            about="Build and repair small projects together.",
        )
        act(
            "organizer",
            "events",
            name="Laptop care workshop",
            location="Lab 3",
            groupIndex=len(record["body"]["groups"]),
            day=after(7),
            time="14:00",
            cap=24,
            need=0,
        )
        act("admin", "events", len(record["body"]["events"]))
        act(
            "senior",
            "loans",
            name="Scientific calculator",
            category="Electronics",
            pickup="Library entrance",
        )
        service(
            "applicant",
            "ask.new",
            program="BS Computer Science",
            q="What should I practise before my first programming class?",
        )
        act(
            "alumni",
            "topics",
            0,
            answers=[
                dict(
                    text="Try writing a small program to total your weekly expenses. Practise reading input and checking your result."
                )
            ],
        )
        service(
            "senior",
            "help.guide",
            background="Final year computer science",
            expertise="Programming fundamentals and study planning",
            languages="English, Urdu",
            mode="On campus",
            bio="I help new students prepare for their first lab and plan weekly practice.",
        )
        service("admin", "help.approve", id=users["senior"]["id"], status="Approved")
        service("senior", "help.slot", slot=after(4) + "T15:00")
        db.execute(
            """UPDATE campus_data SET services=jsonb_set(services,'{presentation_v1}','true'::jsonb) WHERE id=%s""",
            (cid,),
        )
        add_listeners(db, credentials, cid, users)
        main.audit(db, None, "local_presentation_created", users["admin"]["id"])
    return credentials


if __name__ == "__main__":
    try:
        rows = prepare()
    except HTTPException as exc:
        raise SystemExit(f"No changes saved. {exc.detail}") from None
    print("Presentation ready. Open http://127.0.0.1:8000 and sign in.")
    print(
        "Only new passwords are printed. Existing logins are unchanged. Use Forgot password and Mailpit if needed."
    )
    for role, email, password in rows:
        print(f"{email.split('@')[0]:12} {email:38} {password}")
