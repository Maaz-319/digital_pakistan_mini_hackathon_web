"""Campus-scoped profiles, mutually approved connections and message threads."""

from typing import Literal, Annotated
from urllib.parse import urlsplit
from fastapi import HTTPException
from pydantic import BaseModel, Field, ConfigDict, StringConstraints, field_validator
from psycopg.types.json import Jsonb
from . import university as uni

ROLES = ("student", "senior", "alumni")


def setup(db):
    db.execute("""
    CREATE TABLE IF NOT EXISTS student_profiles(
      member_id int PRIMARY KEY REFERENCES members ON DELETE CASCADE,
      details jsonb NOT NULL DEFAULT '{}', avatar int REFERENCES campus_media,
      listed boolean NOT NULL DEFAULT false, revision int NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS connections(
      low_id int REFERENCES members ON DELETE CASCADE,
      high_id int REFERENCES members ON DELETE CASCADE,
      sender int NOT NULL, note text NOT NULL DEFAULT '', accepted boolean NOT NULL DEFAULT false,
      sent_at timestamptz NOT NULL DEFAULT now(), accepted_at timestamptz,
      PRIMARY KEY(low_id,high_id),CHECK(low_id<high_id AND sender IN (low_id,high_id)));
    CREATE INDEX IF NOT EXISTS contact_high ON connections(high_id);
    CREATE TABLE IF NOT EXISTS network_blocks(
      actor int REFERENCES members ON DELETE CASCADE, target int REFERENCES members ON DELETE CASCADE,
      PRIMARY KEY(actor,target), CHECK(actor<>target));
    CREATE TABLE IF NOT EXISTS direct_messages(
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, low_id int NOT NULL, high_id int NOT NULL,
      sender int NOT NULL, body text NOT NULL, sent_at timestamptz NOT NULL DEFAULT now(), seen boolean NOT NULL DEFAULT false,
      FOREIGN KEY (low_id,high_id) REFERENCES connections ON DELETE CASCADE,
      CHECK(sender IN (low_id,high_id)));
    CREATE INDEX IF NOT EXISTS thread_messages ON direct_messages(low_id,high_id,id);
    CREATE INDEX IF NOT EXISTS unread_recipient ON direct_messages(high_id,low_id) WHERE NOT seen;
    """)


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    @field_validator("*", mode="after")
    @classmethod
    def safe(cls, v):
        if isinstance(v, str) and "\x00" in v:
            raise ValueError("Invalid text")
        return v


class Record(Input):
    title: str = Field(min_length=1, max_length=95)
    detail: str = Field(default="", max_length=420)
    url: str = Field(default="", max_length=300)

    @field_validator("url")
    @classmethod
    def link(cls, v):
        if v:
            parsed = urlsplit(v)
            _ = parsed.port  # Reject invalid ports before persisting a profile link.
            if (
                parsed.scheme != "https"
                or not parsed.hostname
                or parsed.username is not None
                or "\\" in v
                or any(c.isspace() for c in v)
            ):
                raise ValueError("Use an HTTPS address.")
        return v


Tag = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, min_length=1, max_length=38, pattern=r"^[^\x00\r\n]+$"
    ),
]


class Details(Input):
    headline: str = Field(default="", max_length=120)
    program: str = Field(default="", max_length=85)
    batch: str = Field(default="", max_length=35)
    city: str = Field(default="", max_length=55)
    about: str = Field(default="", max_length=1200)
    skills: list[Tag] = Field(default_factory=list, max_length=18)
    interests: list[Tag] = Field(default_factory=list, max_length=12)
    seeking: Literal[
        "",
        "Project partners",
        "Study partners",
        "Mentoring",
        "Internships",
        "Offering guidance",
    ] = ""
    education: list[Record] = Field(default_factory=list, max_length=6)
    projects: list[Record] = Field(default_factory=list, max_length=8)
    experience: list[Record] = Field(default_factory=list, max_length=8)
    achievements: list[Record] = Field(default_factory=list, max_length=8)
    links: list[Record] = Field(default_factory=list, max_length=6)


class Edit(Input):
    revision: int = Field(ge=0)
    name: str = Field(min_length=2, max_length=60)
    details: Details
    listed: bool
    photo: str | None = None


class Action(Input):
    target: int = Field(gt=0, le=2147483647)
    action: Literal[
        "request", "accept", "decline", "withdraw", "disconnect", "block", "unblock"
    ]
    note: str = Field(default="", max_length=240)


class Chat(Input):
    target: int = Field(gt=0, le=2147483647)
    message: str = Field(default="", max_length=1200)
    read_through: int = Field(default=0, ge=0, le=9223372036854775807)


def require(ok, code=403, message="This action is unavailable."):
    if not ok:
        raise HTTPException(code, message)


def check(u):
    require(u["role"] in ROLES)


def brief(db, u):
    if u["role"] not in ROLES:
        return None
    return db.execute(
        """SELECT (select avatar from student_profiles where member_id=%(me)s) avatar,
      coalesce((select listed from student_profiles where member_id=%(me)s),false) listed,
      (select revision from student_profiles where member_id=%(me)s) revision,
      count(*) filter(where c.accepted) as connected,
      count(*) filter(where not c.accepted and c.sender<>%(me)s) as incoming,
      coalesce(sum(unread.n),0)::integer as unread
      FROM connections c join members other on other.id=case when c.low_id=%(me)s then c.high_id else c.low_id end
      left join lateral (select count(*) n from direct_messages d where d.low_id=c.low_id and d.high_id=c.high_id and d.sender<>%(me)s and not seen) unread on true
      where %(me)s in (c.low_id,c.high_id) and other.campus_id=%(cid)s and other.enabled and other.role=ANY(%(roles)s)
    """,
        dict(me=u["id"], cid=u["campus_id"], roles=list(ROLES)),
    ).fetchone()


def cards(db, u, only=None):
    check(u)
    return db.execute(
        """SELECT m.id,m.display_name as name,m.role,p.avatar,coalesce(p.details,'{}') details,
      (SELECT count(*) FROM connections mine
       JOIN connections theirs ON theirs.accepted AND m.id IN (theirs.low_id,theirs.high_id)
         AND theirs.low_id+theirs.high_id-m.id=mine.low_id+mine.high_id-%(me)s
       JOIN members middle ON middle.id=mine.low_id+mine.high_id-%(me)s
       JOIN student_profiles mp ON mp.member_id=middle.id AND mp.listed
       WHERE mine.accepted AND %(me)s IN (mine.low_id,mine.high_id)
       AND middle.campus_id=%(cid)s AND middle.enabled AND middle.role=ANY(%(roles)s)
       AND m.id<>%(me)s) AS mutual,
      CASE WHEN m.id=%(me)s THEN coalesce(p.revision,0) END AS revision,
      CASE WHEN m.id=%(me)s THEN coalesce(p.listed,false) END AS listed,
      CASE WHEN m.id=%(me)s THEN 'me' WHEN c.accepted THEN 'connected'
      WHEN c.sender=%(me)s THEN 'sent' WHEN c.sender IS NOT NULL THEN 'received' ELSE 'discover' END AS state,
      CASE WHEN NOT c.accepted THEN c.note END AS note,c.sent_at,c.accepted_at,
      (select count(*) from direct_messages d where d.low_id=c.low_id and d.high_id=c.high_id and not seen and sender<>%(me)s) unread,
      (select sent_at from direct_messages d where d.low_id=c.low_id and d.high_id=c.high_id order by id desc limit 1) last_message
      FROM members m left join student_profiles p on m.id=p.member_id
      left join connections c on c.low_id=least(m.id,%(me)s) and c.high_id=greatest(m.id,%(me)s)
      where m.campus_id=%(cid)s and m.enabled and m.role=ANY(%(roles)s)
      and (%(only)s::integer is null or m.id=%(only)s)
      and (m.id=%(me)s OR c.sender IS NOT NULL OR p.listed)
      and not exists (select 1 from network_blocks b where (b.actor=%(me)s and b.target=m.id) or (b.target=%(me)s and b.actor=m.id))
      ORDER BY m.display_name,m.id""",
        dict(me=u["id"], cid=u["campus_id"], roles=list(ROLES), only=only),
    ).fetchall()


def overview(db, u):
    data = cards(db, u)
    blocked = db.execute(
        """select m.id,m.display_name as name from network_blocks b join members m on b.target=m.id
       where b.actor=%s and m.campus_id=%s order by m.display_name""",
        (u["id"], u["campus_id"]),
    ).fetchall()
    return dict(people=data, blocked=blocked)


def edit(db, u, b):
    check(u)
    uid = u["id"]
    db.execute(
        "INSERT INTO student_profiles(member_id) values (%s) ON CONFLICT DO NOTHING",
        (uid,),
    )
    old = db.execute(
        "SELECT * FROM student_profiles where member_id=%s FOR UPDATE", (uid,)
    ).fetchone()
    require(
        b.revision == old["revision"],
        409,
        "Your profile changed in another tab. Reload to edit the latest version.",
    )
    media = old["avatar"]
    if b.photo is not None:
        media = (
            uni.save_image(db, u["campus_id"], "portrait", b.photo) if b.photo else None
        )
    db.execute(
        "UPDATE student_profiles set avatar=%s,details=%s,listed=%s,revision=revision+1 where member_id=%s",
        (media, Jsonb(b.details.model_dump()), b.listed, uid),
    )
    if old["avatar"] and old["avatar"] != media:
        db.execute(
            "delete from campus_media where id=%s and kind='portrait' and campus_id=%s",
            (old["avatar"], u["campus_id"]),
        )
    if b.name != u["name"]:
        db.execute("update members set display_name=%s where id=%s", (b.name, uid))
    return cards(db, u, uid)[0]


def portrait(db, u, mid, media):
    visible = cards(db, u, mid)
    require(visible and visible[0]["avatar"] == media, 404)
    row = db.execute(
        "select image from campus_media where id=%s and campus_id=%s and kind='portrait'",
        (media, u["campus_id"]),
    ).fetchone()
    require(row, 404)
    return bytes(row["image"])


def pair(db, u, target, write=True):
    check(u)
    me = u["id"]
    require(me != target and 0 < target <= 2147483647, 422)
    ids = tuple(sorted((me, target)))
    if write:
        db.execute("SELECT pg_advisory_xact_lock(%s::int,%s::int)", ids)
    member = db.execute(
        """SELECT m.id,p.listed FROM members m LEFT JOIN student_profiles p ON p.member_id=m.id
         WHERE m.id=%s AND m.enabled AND m.campus_id=%s AND m.role=ANY(%s)""",
        (target, u["campus_id"], list(ROLES)),
    ).fetchone()
    require(member, 404)
    require(
        not db.execute(
            "SELECT 1 FROM network_blocks WHERE (actor=%s and target=%s) OR (actor=%s and target=%s)",
            (me, target, target, me),
        ).fetchone(),
        404,
    )
    link = db.execute(
        "select * from connections where low_id=%s and high_id=%s", ids
    ).fetchone()
    require(member["listed"] or link, 404)
    return ids, link


def act(db, u, b):
    check(u)
    me, t, action = u["id"], b.target, b.action
    if action == "unblock":
        require(
            db.execute(
                "delete from network_blocks where actor=%s and target=%s", (me, t)
            ).rowcount,
            404,
        )
        return
    ids, c = pair(db, u, t)
    if action == "request":
        require(not c, 409, "This request has already changed. Refresh your network.")
        db.execute(
            "insert into connections(low_id,high_id,sender,note) values(%s,%s,%s,%s)",
            (*ids, me, b.note),
        )
        return
    if action == "block":
        db.execute("insert into network_blocks values (%s,%s)", (me, t))
    else:
        require(c, 409, "This request is no longer active.")
        if action == "accept":
            require(not c["accepted"] and c["sender"] == t)
            db.execute(
                "update connections set accepted=true,accepted_at=now(),note='' where low_id=%s and high_id=%s",
                ids,
            )
            return
        require(
            (c["accepted"] and action == "disconnect")
            or (
                not c["accepted"]
                and (
                    (action == "decline" and c["sender"] == t)
                    or (action == "withdraw" and c["sender"] == me)
                )
            )
        )
    db.execute("delete from connections where low_id=%s and high_id=%s", ids)


def messages(db, u, target, b=None, before=0):
    ids, link = pair(db, u, target, b is not None)
    require(link and link["accepted"])
    if b:
        if b.read_through:
            db.execute(
                "update direct_messages set seen=true where low_id=%s and high_id=%s and sender=%s and id<=%s and not seen",
                (*ids, target, b.read_through),
            )
        if b.message:
            db.execute(
                "insert into direct_messages(low_id,high_id,sender,body) values (%s,%s,%s,%s)",
                (*ids, u["id"], b.message),
            )
    rows = db.execute(
        """select id,body,sender,sent_at,seen from direct_messages where low_id=%s and high_id=%s and id<%s order by id desc limit 51""",
        (*ids, before or 9223372036854775807),
    ).fetchall()
    return dict(items=rows[:50][::-1], older=len(rows) > 50)
