"""Local operator command. Only the database operator can grant admin."""

import sys
from .main import init, connect, normalize, audit, invalidate


def bootstrap(email):
    init()
    with connect() as db:
        row = db.execute(
            "SELECT member_id FROM mailboxes WHERE is_primary AND email=%s",
            (normalize(email),),
        ).fetchone()
        if not row:
            raise SystemExit("Register and verify that account first.")
        uid = row["member_id"]
        db.execute("UPDATE members SET role='admin',enabled=true WHERE id=%s", (uid,))
        db.execute("DELETE FROM access_requests WHERE member_id=%s", (uid,))
        invalidate(db, uid)
        audit(db, None, "operator_granted_admin", uid)
    print("Administrator activated. Sign in again.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python -m api.admin your-verified-login-email")
    bootstrap(sys.argv[1])
