"""Opt-in, campus-scoped listener profiles and participant-only conversations."""

from typing import Literal
from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field
from . import university

KINDS = {
    "student": ["Peer"],
    "senior": ["Senior"],
    "alumni": ["Alumni"],
    "applicant": ["Teacher"],
}


def setup(db):
    db.execute("""
    CREATE TABLE IF NOT EXISTS hum_listeners(
      member integer PRIMARY KEY REFERENCES members ON DELETE CASCADE,
      kind text NOT NULL, intro text NOT NULL, languages text NOT NULL,
      status text NOT NULL DEFAULT 'Pending', revision int NOT NULL DEFAULT 1,
      reviewer int REFERENCES members);
    CREATE TABLE IF NOT EXISTS hum_chats(
      id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      student int REFERENCES members ON DELETE CASCADE NOT NULL,
      listener int REFERENCES hum_listeners ON DELETE CASCADE NOT NULL,
      accepted boolean NOT NULL DEFAULT false, updated timestamptz NOT NULL DEFAULT now(),
      attention int REFERENCES members, CHECK(student<>listener));
    CREATE UNIQUE INDEX IF NOT EXISTS hum_pair ON hum_chats(least(student,listener),greatest(student,listener));
    CREATE TABLE IF NOT EXISTS hum_messages(
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      chat int NOT NULL REFERENCES hum_chats ON DELETE CASCADE,
      author int NOT NULL REFERENCES members, body text NOT NULL, sent timestamptz NOT NULL DEFAULT now());
    CREATE INDEX IF NOT EXISTS hum_history ON hum_messages(chat,id);
    CREATE TABLE IF NOT EXISTS hum_blocks(
      actor int REFERENCES members ON DELETE CASCADE, target int REFERENCES members ON DELETE CASCADE,
      PRIMARY KEY(actor,target));
    CREATE OR REPLACE FUNCTION hum_reset_access() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      DELETE FROM hum_chats WHERE student=NEW.id OR listener=NEW.id;
      DELETE FROM hum_listeners WHERE member=NEW.id;
      RETURN NEW;
    END $$;
    CREATE OR REPLACE TRIGGER hum_access_change AFTER UPDATE OF role,enabled ON members
      FOR EACH ROW WHEN (OLD.role IS DISTINCT FROM NEW.role OR NOT NEW.enabled)
      EXECUTE FUNCTION hum_reset_access();
    """)


class Action(BaseModel):
    model_config = ConfigDict(extra="forbid")
    op: Literal[
        "apply",
        "pause",
        "approve",
        "decline",
        "request",
        "accept",
        "close",
        "block",
        "send",
        "seen",
    ]
    id: int = Field(default=0, ge=0, le=2147483647)
    revision: int = Field(default=0, ge=0, le=2147483647)
    intro: str = Field(default="", max_length=180)
    languages: str = Field(default="", max_length=65)
    text: str = Field(default="", max_length=1000)


def require(
    ok,
    detail="This option is unavailable. Refresh HumRaah to check for changes.",
    code=403,
):
    if not ok:
        raise HTTPException(code, detail)


def clean(value):
    require(
        value.strip() and "\0" not in value, "Enter some text before continuing.", 422
    )
    return value.strip()


def check(db, u):
    require(
        u["role"] in (*KINDS, "admin")
        and "help" not in university.profile(db, u["campus_id"])["disabled"]
    )


def params(u):
    return {"i": u["id"], "campus": u["campus_id"], "kinds": list(KINDS)}


# A social block also prevents support contact. A support block only affects HumRaah.
def unblocked(other):
    return " AND ".join(
        f"""NOT EXISTS(SELECT 1 FROM {table} z WHERE
      (z.actor=%(i)s AND z.target={other}) OR (z.target=%(i)s AND z.actor={other}))"""
        for table in ("network_blocks", "hum_blocks")
    )


VALID = """((p.kind='Peer' AND m.role='student') OR (p.kind='Senior' AND m.role='senior')
OR (p.kind='Alumni' AND m.role='alumni') OR (p.kind='Teacher' AND m.role='applicant'))"""
PEOPLE = (
    """SELECT p.member AS id,m.display_name AS name,p.kind,p.intro,p.languages,p.status,p.revision
FROM hum_listeners p JOIN members m ON m.id=p.member
WHERE m.enabled AND m.campus_id=%(campus)s AND """
    + VALID
)
CHATS = (
    """ FROM hum_chats c JOIN hum_listeners p ON p.member=c.listener
JOIN members m ON m.id=c.listener JOIN members s ON s.id=c.student
WHERE %(i)s IN (c.student,c.listener) AND s.enabled AND m.enabled AND s.campus_id=%(campus)s
AND m.campus_id=%(campus)s AND s.role IN ('student','senior','alumni') AND p.status='Approved'
AND """
    + VALID
    + " AND "
    + unblocked("(CASE WHEN c.student=%(i)s THEN c.listener ELSE c.student END)")
)


def count(db, u):
    if u["role"] not in KINDS:
        return 0
    return db.execute(
        "SELECT count(*) AS n" + CHATS + " AND c.attention=%(i)s", params(u)
    ).fetchone()["n"]


def overview(db, u):
    check(db, u)
    args = params(u)
    if u["role"] == "admin":
        return dict(
            profiles=db.execute(
                PEOPLE + " ORDER BY (p.status='Pending') DESC,p.member", args
            ).fetchall()
        )
    mine = db.execute(PEOPLE + " AND p.member=%(i)s", args).fetchone()
    profiles = (
        []
        if u["role"] == "applicant"
        else db.execute(
            PEOPLE
            + """ AND p.member<>%(i)s AND p.status='Approved' AND """
            + unblocked("p.member")
            + " ORDER BY p.kind,m.display_name",
            args,
        ).fetchall()
    )
    chats = db.execute(
        """SELECT c.id,c.student=%(i)s AS outgoing,c.accepted,c.attention=%(i)s AS unread,
        CASE WHEN c.student=%(i)s THEN m.display_name ELSE s.display_name END AS name,
        CASE WHEN c.student=%(i)s THEN c.listener ELSE c.student END AS other,p.kind"""
        + CHATS
        + " ORDER BY c.updated DESC",
        args,
    ).fetchall()
    return dict(mine=mine, kind=KINDS[u["role"]][0], profiles=profiles, chats=chats)


def thread(db, u, cid, write=False):
    row = db.execute(
        "SELECT c.*"
        + CHATS
        + " AND c.id=%(chat)s"
        + (" FOR UPDATE OF c" if write else ""),
        dict(**params(u), chat=cid),
    ).fetchone()
    require(row)
    return row


def history(db, u, cid):
    check(db, u)
    row = thread(db, u, cid)
    require(row["accepted"])
    return db.execute(
        "SELECT id,author=%s AS mine,body,sent FROM hum_messages WHERE chat=%s ORDER BY id DESC LIMIT 100",
        (u["id"], cid),
    ).fetchall()[::-1]


def act(db, u, b):
    check(db, u)
    i = u["id"]
    args = dict(**params(u), target=b.id)
    if u["role"] == "admin":
        require(b.op in ("approve", "decline", "pause") and i != b.id)
        target = db.execute(
            PEOPLE + " AND p.member=%(target)s FOR UPDATE OF p", args
        ).fetchone()
        require(
            target
            and target["revision"] == b.revision
            and target["status"] == ("Approved" if b.op == "pause" else "Pending")
        )
        status = {"approve": "Approved", "decline": "Declined", "pause": "Paused"}[b.op]
        db.execute(
            "UPDATE hum_listeners SET status=%s,reviewer=%s,revision=revision+1 WHERE member=%s",
            (status, i, b.id),
        )
        if status != "Approved":
            db.execute("DELETE FROM hum_chats WHERE listener=%s", (b.id,))
        return
    if b.op == "apply":
        changed = db.execute(
            """INSERT INTO hum_listeners(member,kind,intro,languages) VALUES(%s,%s,%s,%s)
         ON CONFLICT(member) DO UPDATE SET kind=excluded.kind,intro=excluded.intro,languages=excluded.languages,
         status='Pending',reviewer=NULL,revision=hum_listeners.revision+1 WHERE hum_listeners.status IN ('Paused','Declined')""",
            (i, KINDS[u["role"]][0], clean(b.intro), clean(b.languages)),
        ).rowcount
        require(changed)
        return
    if b.op == "pause":
        require(
            db.execute(
                "UPDATE hum_listeners SET status='Paused',revision=revision+1 WHERE member=%s AND status IN ('Pending','Approved')",
                (i,),
            ).rowcount
        )
        db.execute("DELETE FROM hum_chats WHERE listener=%s", (i,))
        return
    if b.op == "request":
        require(i != b.id and u["role"] != "applicant")
        row = db.execute(
            PEOPLE
            + " AND p.member=%(target)s AND p.status='Approved' AND "
            + unblocked("p.member")
            + " FOR SHARE OF p",
            args,
        ).fetchone()
        require(row)
        require(
            db.execute(
                """INSERT INTO hum_chats(student,listener,attention) VALUES(%s,%s,%s) ON CONFLICT DO NOTHING""",
                (i, b.id, b.id),
            ).rowcount,
            "A request or chat already exists.",
            409,
        )
        return
    c = thread(db, u, b.id, True)
    other = c["listener"] if c["student"] == i else c["student"]
    if b.op in ("block", "close"):
        if b.op == "block":
            db.execute(
                "INSERT INTO hum_blocks VALUES(%s,%s) ON CONFLICT DO NOTHING",
                (i, other),
            )
        db.execute("DELETE FROM hum_chats WHERE id=%s", (b.id,))
    elif b.op == "accept":
        require(c["listener"] == i and not c["accepted"])
        db.execute(
            "UPDATE hum_chats SET accepted=true,attention=%s,updated=now() WHERE id=%s",
            (other, b.id),
        )
    elif b.op == "send":
        require(c["accepted"])
        db.execute(
            "INSERT INTO hum_messages(chat,author,body) VALUES(%s,%s,%s)",
            (b.id, i, clean(b.text)),
        )
        db.execute(
            "UPDATE hum_chats SET attention=%s,updated=now() WHERE id=%s", (other, b.id)
        )
    elif b.op == "seen":
        require(c["accepted"])
        db.execute(
            "UPDATE hum_chats SET attention=NULL WHERE id=%s AND attention=%s AND coalesce((SELECT max(id) FROM hum_messages WHERE chat=%s),0)=%s",
            (b.id, i, b.id, b.revision),
        )
    else:
        require(False)
