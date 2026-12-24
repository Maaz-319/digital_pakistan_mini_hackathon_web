"""Campus-scoped access requests. A session has only one active workspace."""

from typing import Literal
from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field

STAFF = {"cafe", "organizer", "facilities"}


def setup(db):
    db.execute("""
    ALTER TABLE sessions ADD COLUMN IF NOT EXISTS workspace_role text;
    CREATE TABLE IF NOT EXISTS access_requests(
      member_id integer NOT NULL REFERENCES members ON DELETE CASCADE,
      role text NOT NULL CHECK(role IN ('cafe','organizer','facilities','student')),
      student_email text,reason text NOT NULL,
      status text NOT NULL CHECK(status IN ('Pending','Approved','Declined','Revoked')),
      reviewed_by integer REFERENCES members, updated timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY(member_id,role));
    """)


class Request(BaseModel):
    model_config = ConfigDict(extra="forbid")
    role: Literal["cafe", "facilities", "organizer"]
    reason: str = Field(min_length=3, max_length=240)


class Switch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    role: str = Field(max_length=24)


class Decision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    member_id: int = Field(ge=1, le=2147483647)
    role: Literal["cafe", "facilities", "organizer", "student"]
    status: Literal["Approved", "Declined", "Revoked"]
    updated: str = Field(max_length=50)


def submit(db, uid, role, reason):
    if len(reason.strip()) < 3 or "\0" in reason:
        raise HTTPException(422, "Add a brief explanation for the campus office.")
    row = db.execute(
        """INSERT INTO access_requests(member_id,role,reason,status)
       VALUES(%s,%s,%s,'Pending') ON CONFLICT(member_id,role) DO UPDATE
       SET status='Pending',student_email=NULL,reason=excluded.reason,updated=now(),reviewed_by=NULL
       WHERE access_requests.status IN ('Declined','Revoked') RETURNING member_id""",
        (uid, role, reason.strip()),
    ).fetchone()
    if not row:
        raise HTTPException(409, "This request is already pending or approved.")


def mine(db, uid):
    return db.execute(
        "SELECT role,status FROM access_requests WHERE member_id=%s ORDER BY role",
        (uid,),
    ).fetchall()


def queue(db, cid):
    return db.execute(
        """SELECT a.member_id,a.role,a.status,a.reason,a.updated,m.display_name AS name,COALESCE(a.student_email,b.email) AS email
        FROM access_requests a JOIN members m ON m.id=a.member_id
        JOIN mailboxes b ON b.member_id=m.id AND b.is_primary
        WHERE m.enabled AND m.campus_id=%s AND m.role<>'admin'
        AND (a.status='Pending' OR (a.status='Approved' AND a.role<>'student'))
        ORDER BY (a.status='Pending') DESC,a.updated DESC""",
        (cid,),
    ).fetchall()


def decide(db, u, b):
    from .main import audit, invalidate

    if u["id"] == b.member_id:
        raise HTTPException(403, "Another administrator must review your request.")
    target = db.execute(
        """SELECT id,role FROM members WHERE id=%s AND enabled AND campus_id=%s
          AND role<>'admin' FOR UPDATE""",
        (b.member_id, u["campus_id"]),
    ).fetchone()
    if not target:
        raise HTTPException(403, "Unavailable account.")
    entry = db.execute(
        "SELECT * FROM access_requests WHERE member_id=%s AND role=%s FOR UPDATE",
        (b.member_id, b.role),
    ).fetchone()
    if not entry or entry["updated"].isoformat().replace(
        "+00:00", "Z"
    ) != b.updated.replace("+00:00", "Z"):
        raise HTTPException(409, "Request changed. Refresh the list.")
    if b.status == "Revoked":
        if b.role == "student" or entry["status"] != "Approved":
            raise HTTPException(409, "This assignment is no longer active.")
    elif entry["status"] != "Pending":
        raise HTTPException(409, "Request already reviewed.")
    if b.role == "student" and b.status == "Approved":
        if target["role"] != "applicant":
            raise HTTPException(409, "Student status changed.")
        if not db.execute(
            "UPDATE mailboxes SET university=true WHERE member_id=%s AND (CASE WHEN %s::text IS NULL THEN is_primary ELSE email=%s END)",
            (b.member_id, entry["student_email"], entry["student_email"]),
        ).rowcount:
            raise HTTPException(409, "Mailbox changed. Request verification again.")
        db.execute("UPDATE members SET role='student' WHERE id=%s", (b.member_id,))
        invalidate(db, b.member_id)
    db.execute(
        "UPDATE access_requests SET status=%s,updated=now(),reviewed_by=%s WHERE member_id=%s AND role=%s",
        (b.status, u["id"], b.member_id, b.role),
    )
    if b.status == "Revoked":
        db.execute(
            "DELETE FROM sessions WHERE member_id=%s AND workspace_role=%s",
            (b.member_id, b.role),
        )
    audit(db, u["id"], "workspace_" + b.role + "_" + b.status.lower(), b.member_id)
    return {"ok": True}


def activate(db, u, role, token):
    if role != u["primary_role"] and (
        role not in STAFF
        or not any(
            a["role"] == role and a["status"] == "Approved" for a in mine(db, u["id"])
        )
    ):
        raise HTTPException(403, "This workspace has not been assigned to you.")
    db.execute(
        "UPDATE sessions SET workspace_role=%s WHERE digest=%s AND member_id=%s",
        (None if role == u["primary_role"] else role, token, u["id"]),
    )
    return {"ok": True}


def has_role(db, uid, cid, role):
    return bool(
        db.execute(
            """SELECT 1 FROM members m WHERE m.id=%s AND m.campus_id=%s AND m.enabled AND
        (m.role=%s OR EXISTS (SELECT 1 FROM access_requests a WHERE a.member_id=m.id AND a.role=%s AND a.status='Approved'))""",
            (uid, cid, role, role),
        ).fetchone()
    )
