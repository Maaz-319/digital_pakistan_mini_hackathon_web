"""Create fictional accounts only on a fresh local Mailpit installation."""

import secrets

from . import main

ACCOUNTS = (
    ("student", "Demo Student", "student"),
    ("neighbour", "Demo Neighbour", "student"),
    ("repairs", "Demo Repairs", "facilities"),
    ("office", "Demo Office", "admin"),
)


def create():
    if main.MODE != "mailpit" or main.ORIGIN != "http://127.0.0.1:8000":
        raise SystemExit("Use the local Mailpit demo at http://127.0.0.1:8000 only.")
    main.check()
    credentials = []
    with main.connect() as db:
        policy = db.execute(
            "SELECT real_delivery FROM deployment_policy WHERE id=1"
        ).fetchone()
        if not policy or policy["real_delivery"]:
            raise SystemExit("Start a separate local demo database first.")
        db.execute("LOCK TABLE members IN SHARE ROW EXCLUSIVE MODE")
        if db.execute("SELECT 1 FROM members LIMIT 1").fetchone():
            raise SystemExit("Accounts already exist. No accounts were added or changed.")
        for alias, name, role in ACCOUNTS:
            email = alias + "@students.example.test"
            password = secrets.token_urlsafe(15)
            uid = db.execute(
                "INSERT INTO members(display_name,password_hash,role,campus_id) "
                "VALUES (%s,%s,%s,1) RETURNING id",
                (name, main.password(password), role),
            ).fetchone()["id"]
            db.execute(
                "INSERT INTO mailboxes(email,member_id,is_primary,university) "
                "VALUES (%s,%s,true,%s)",
                (email, uid, role == "student"),
            )
            main.audit(db, None, "local_demo_created", uid)
            credentials.append((role, email, password))
    return credentials


if __name__ == "__main__":
    accounts = create()
    print("Local demo only. Keep these temporary logins private.")
    for role, email, password in accounts:
        print(f"{role:12} {email:35} {password}")
