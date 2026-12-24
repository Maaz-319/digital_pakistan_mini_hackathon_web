"""Public university profiles and private per-account application tracking."""

from functools import lru_cache
from pathlib import Path
from datetime import date
from typing import Literal
import json, re
from fastapi import HTTPException
from pydantic import BaseModel, Field, ConfigDict
from psycopg.types.json import Jsonb

CATALOG = {
    a["code"]: a
    for a in json.loads(
        Path(__file__).with_name("directory.json").read_text(encoding="utf8")
    )
}


@lru_cache(maxsize=350)
def review_root(code):
    # A website is only a routing hint. It cannot authorize a student.
    entry = CATALOG.get(code)
    if not entry:
        return ""
    host = entry["site"].lower().split("/")[0]
    if (
        host.endswith(".gov.pk")
        or sum(x["site"].lower().split("/")[0] == host for x in CATALOG.values()) != 1
    ):
        return ""
    return host


def setup(db, real, initial, rooms):
    db.execute("""ALTER TABLE campuses ADD COLUMN IF NOT EXISTS directory_code text;
    CREATE UNIQUE INDEX IF NOT EXISTS campus_code ON campuses(directory_code);
    CREATE TABLE IF NOT EXISTS application_plans(
      member_id integer REFERENCES members ON DELETE CASCADE, code text NOT NULL,
      stage text NOT NULL, due date, memo text NOT NULL, tasks int[] NOT NULL, revision integer DEFAULT 1 NOT NULL,
      PRIMARY KEY(member_id,code));
    CREATE TABLE IF NOT EXISTS directory_migrations(tag text PRIMARY KEY);""")
    db.execute(
        "UPDATE campuses SET directory_code='pucit' WHERE id=1 AND directory_code is null"
    )
    if not real:
        db.execute(
            """update campuses set directory_code='pk237',theme=case when revision=1 then 'indigo' else theme end
         where id=2 and directory_code is null and exists(select 1 from campus_domains where campus_id=2 and domain='students.uet.test')"""
        )
    present = {
        v["directory_code"] for v in db.execute("select directory_code from campuses")
    }
    rows = [
        (
            a["name"],
            a["city"],
            rooms,
            ("indigo", "forest", "terracotta", "plum")[n % 4],
            k,
        )
        for n, (k, a) in enumerate(CATALOG.items())
        if k not in present
    ]
    if rows:
        with db.cursor() as cur:
            cur.executemany(
                "insert into campuses (name,city,rooms,theme,directory_code) values (%s,%s,%s,%s,%s) on conflict do nothing",
                rows,
            )
    if not real:
        batch = []
        for row in db.execute(
            "select id,directory_code from campuses where directory_code is not null"
        ):
            code = row["directory_code"]
            if code not in CATALOG:
                continue
            if row["id"] > 2:
                batch.append(("students." + code + ".test", row["id"]))
            if CATALOG[code].get("student"):
                batch.append((CATALOG[code]["student"], row["id"]))
        with db.cursor() as cur:
            cur.executemany(
                "insert into campus_domains(domain,campus_id) values (%s,%s) on conflict do nothing",
                batch,
            )
    seed = initial()
    seed["food"] = []
    seed["universities"] = []
    db.execute(
        """insert into campus_data(id,body) select c.id,%s::jsonb from campuses c
                left join campus_data d on c.id=d.id where d.id is null on conflict do nothing""",
        (Jsonb(seed),),
    )
    if db.execute(
        "insert into directory_migrations values('bookmarks-v1') on conflict do nothing returning tag"
    ).fetchone():
        for row in db.execute(
            "select id,body->'universities' as legacy from campus_data"
        ):
            for idx, uni in enumerate((row["legacy"] or [])[:2]):
                for uid in uni.get("saved", []):
                    db.execute(
                        """insert into application_plans(member_id, code,stage,memo,tasks)
                    select id,%s,'Saved','',ARRAY[]::int[] from members where id=%s and campus_id=%s on conflict do nothing""",
                        (["pk277", "pk237"][idx], uid, row["id"]),
                    )


class Plan(BaseModel):
    model_config = ConfigDict(extra="forbid")
    code: str = Field(max_length=30)
    stage: Literal["Saved", "Preparing", "Applied", "Offered", "Enrolled", "Closed"]
    tasks: list[int] = Field(max_length=5)
    memo: str = Field(max_length=500)
    due: date | None = None
    revision: int = Field(ge=0, le=2147483646)
    remove: bool = False


def access(db, u):
    row = db.execute(
        "select disabled from campuses where id=%s", (u["campus_id"],)
    ).fetchone()
    if (
        u["role"] not in ("applicant", "student", "senior", "alumni")
        or "explore" in row["disabled"]
    ):
        raise HTTPException(403, "Explore is unavailable for this account.")


def plans(db, u):
    access(db, u)
    return db.execute(
        "select code,stage,due,memo,tasks,revision from application_plans where member_id=%s order by due nulls last,code",
        (u["id"],),
    ).fetchall()


def save(db, u, b):
    access(db, u)
    if b.code not in CATALOG or not set(b.tasks) <= set(range(5)) or "\x00" in b.memo:
        raise HTTPException(422, "Check university and checklist.")
    args = [u["id"], b.code, b.stage, b.due, b.memo.strip(), sorted(set(b.tasks))]
    if b.remove:
        q = db.execute(
            "delete from application_plans where member_id=%s and code=%s and revision=%s",
            (*args[:2], b.revision),
        )
    elif b.revision == 0:
        q = db.execute(
            "insert into application_plans(member_id,code,stage,due,memo,tasks) values(%s,%s,%s,%s,%s,%s) on conflict do nothing",
            args,
        )
    else:
        q = db.execute(
            "update application_plans set stage=%s,due=%s,memo=%s,tasks=%s,revision=revision+1 where member_id=%s and code=%s and revision=%s",
            (*args[2:], *args[:2], b.revision),
        )
    if not q.rowcount:
        raise HTTPException(409, "This plan changed. Refresh before editing.")
    return plans(db, u)


def status(db, cid):
    row = db.execute(
        """select current_database() as name,split_part(current_setting('server_version'),'.',1) as engine,
       now() as checked, version, jsonb_array_length(body->'issues') as reports,
       jsonb_array_length(body->'events') as events,
       (select count(*) from campus_media where campus_id=%s) as photos
       from campus_data where id=%s""",
        (cid, cid),
    ).fetchone()
    row["roles"] = db.execute(
        "select role,count(*) as total,count(*) filter(where enabled) as enabled from members where campus_id=%s group by role order by role",
        (cid,),
    ).fetchall()
    row["domains"] = [
        a["domain"]
        for a in db.execute(
            "select domain from campus_domains where campus_id=%s order by domain",
            (cid,),
        )
    ]
    return row
