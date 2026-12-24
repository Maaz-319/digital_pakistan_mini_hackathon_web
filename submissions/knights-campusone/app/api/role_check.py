"""Operator-only, opt-in local test identities. Never grants privileges to existing users."""

import secrets
import sys
from . import main

ROLES = {
    "student": "Areeba Malik",
    "applicant": "Hamza Tariq",
    "senior": "Zoya Shah",
    "alumni": "Omar Hassan",
    "organizer": "Hira Ahmed",
    "facilities": "Bilal Farooq",
    "cafe": "Sana Riaz",
    "admin": "Ayesha Khan",
}


def create(code="pucit"):
    if main.MODE != "mailpit" or main.ORIGIN != "http://127.0.0.1:8000":
        raise SystemExit("Available only in local Mailpit mode.")
    main.check()
    with main.connect() as db:
        return ensure_accounts(db, code)


def ensure_accounts(db, code, reuse=False):
    rows = []
    if db.execute("SELECT real_delivery FROM deployment_policy WHERE id=1").fetchone()[
        "real_delivery"
    ]:
        raise SystemExit("Real delivery database. No changes made.")
    campus = db.execute(
        "SELECT id FROM campuses WHERE directory_code=%s FOR UPDATE", (code,)
    ).fetchone()
    if not campus:
        raise SystemExit("Unknown campus code.")
    cid = campus["id"]
    db.execute("""CREATE TABLE IF NOT EXISTS local_role_sets(
      campus_id int primary key references campuses, created timestamptz default now())""")
    if not db.execute(
        "INSERT INTO local_role_sets(campus_id) VALUES(%s) ON CONFLICT DO NOTHING",
        (cid,),
    ).rowcount:
        if reuse:
            return []
        raise SystemExit(
            "This campus already has role accounts. Use Forgot password with the addresses listed in README.md. No accounts were changed."
        )
    for role, label in ROLES.items():
        email = f"{role}@roles.{code}.test"
        if db.execute("SELECT 1 FROM mailboxes WHERE email=%s", (email,)).fetchone():
            raise SystemExit("A role address is already taken. No changes made.")
        password = secrets.token_urlsafe(15)
        uid = db.execute(
            "INSERT INTO members(display_name,password_hash,campus_id,role) VALUES(%s,%s,%s,%s) returning id",
            (label, main.password(password), cid, role),
        ).fetchone()["id"]
        db.execute(
            "INSERT INTO mailboxes VALUES(%s,%s,true,%s,now())",
            (email, uid, role in ("student", "senior")),
        )
        main.audit(db, None, "local_role_created", uid)
        rows.append((role, email, password))
    return rows


if __name__ == "__main__":
    rows = create(sys.argv[1].strip().lower() if len(sys.argv) > 1 else "pucit")
    print(
        "Local logins only. Keep the passwords private. Existing accounts have not changed."
    )
    for role, email, password in rows:
        print(f"{role:12} {email:38} {password}")
