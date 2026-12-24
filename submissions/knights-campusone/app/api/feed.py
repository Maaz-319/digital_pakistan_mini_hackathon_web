"""Step 5. Campus-scoped posts and activity. All reads use the viewer's current permissions."""

from typing import Literal

from pydantic import Field

from .network import Input, ROLES, check, require


def setup(db):
    db.execute("""
    CREATE TABLE IF NOT EXISTS feed_posts(
        id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        campus_id int NOT NULL REFERENCES campuses,
        author int NOT NULL REFERENCES members ON DELETE CASCADE,
        audience text NOT NULL CHECK (audience IN ('campus','connections')),
        topic text NOT NULL CHECK (topic IN ('Update','Question','Project')),
        body text NOT NULL, closed boolean NOT NULL DEFAULT false,
        created_at timestamptz NOT NULL DEFAULT now());
    CREATE INDEX IF NOT EXISTS feed_campus ON feed_posts(campus_id,id DESC);
    CREATE INDEX IF NOT EXISTS feed_owner ON feed_posts(author,id DESC);
    CREATE TABLE IF NOT EXISTS feed_activity(
        id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        post int NOT NULL REFERENCES feed_posts ON DELETE CASCADE,
        actor int NOT NULL REFERENCES members ON DELETE CASCADE,
        kind text NOT NULL CHECK (kind IN ('comment','reaction','interest','save')),
        body text NOT NULL DEFAULT '', seen boolean NOT NULL DEFAULT false,
        created_at timestamptz NOT NULL DEFAULT now());
    CREATE UNIQUE INDEX IF NOT EXISTS feed_choices ON feed_activity(post,actor,kind)
        WHERE kind <> 'comment';
    CREATE INDEX IF NOT EXISTS feed_by_post ON feed_activity(post,id DESC);
    CREATE INDEX IF NOT EXISTS feed_saved ON feed_activity(actor,post) WHERE kind='save';
    """)


class NewPost(Input):
    topic: Literal["Update", "Question", "Project"]
    audience: Literal["connections", "campus"]
    body: str = Field(min_length=1, max_length=2400)


class Action(Input):
    post: int = Field(gt=0, le=2147483647)
    action: Literal[
        "comment",
        "remove_comment",
        "reaction",
        "save",
        "interest",
        "close",
        "reopen",
        "delete",
    ]
    text: str = Field(default="", max_length=800)
    comment: int = Field(default=0, ge=0, le=2147483647)


class Read(Input):
    through: int = Field(gt=0, le=2147483647)


def params(u, **values):
    check(u)
    return dict(me=u["id"], campus=u["campus_id"], roles=list(ROLES), **values)


# A hidden profile's campus posts disappear for everyone else. A private post
# always requires an accepted connection, even if the viewer saved it earlier.
SCOPE = """
FROM feed_posts p
JOIN members m ON m.id=p.author
LEFT JOIN student_profiles s ON s.member_id=p.author
LEFT JOIN connections c ON c.low_id=least(p.author,%(me)s)
                       AND c.high_id=greatest(p.author,%(me)s)
WHERE p.campus_id=%(campus)s AND m.campus_id=p.campus_id
AND m.enabled AND m.role=ANY(%(roles)s)
AND (p.author=%(me)s OR (p.audience='campus' AND s.listed)
     OR (p.audience='connections' AND c.accepted))
AND NOT EXISTS (SELECT 1 FROM network_blocks b
 WHERE (b.actor=%(me)s AND b.target=p.author) OR (b.target=%(me)s AND b.actor=p.author))
"""
ACTORS = """
FROM feed_activity a JOIN members x ON x.id=a.actor
JOIN feed_posts p ON p.id=a.post
WHERE x.campus_id=%(campus)s AND x.enabled AND x.role=ANY(%(roles)s)
AND p.campus_id=%(campus)s
AND NOT EXISTS (SELECT 1 FROM network_blocks b
 WHERE (b.actor=a.actor AND b.target IN (%(me)s,p.author))
    OR (b.target=a.actor AND b.actor IN (%(me)s,p.author)))
AND (a.actor=p.author OR
    (p.audience='campus' AND EXISTS(SELECT 1 FROM student_profiles sp WHERE sp.member_id=p.author AND sp.listed))
    OR (p.audience='connections' AND EXISTS(SELECT 1 FROM connections l
        WHERE l.low_id=least(a.actor,p.author) AND l.high_id=greatest(a.actor,p.author) AND l.accepted)))
"""


def accessible(db, u, post, lock=False):
    row = db.execute(
        "SELECT p.* "
        + SCOPE
        + " AND p.id=%(post)s"
        + (" FOR UPDATE OF p" if lock else ""),
        params(u, post=post),
    ).fetchone()
    require(row, 404, "This post is no longer available.")
    return row


def publish(db, u, b):
    check(u)
    if b.audience == "campus":
        require(
            db.execute(
                "SELECT 1 FROM student_profiles WHERE member_id=%s AND listed",
                (u["id"],),
            ).fetchone(),
            403,
            "Enable campus discovery in My profile or share with connections.",
        )
    return db.execute(
        """INSERT INTO feed_posts(campus_id,author,audience,topic,body)
                      VALUES(%s,%s,%s,%s,%s) RETURNING id""",
        (u["campus_id"], u["id"], b.audience, b.topic, b.body),
    ).fetchone()


def listing(db, u, tab, before, post):
    filters = {
        "all": "",
        "network": " AND (c.accepted OR p.author=%(me)s)",
        "projects": " AND p.topic='Project'",
        "mine": " AND p.author=%(me)s",
        "saved": """ AND EXISTS(SELECT 1 FROM feed_activity a WHERE a.post=p.id
                                  AND a.actor=%(me)s AND a.kind='save')""",
    }
    require(
        tab in filters and 0 <= before <= 2147483647 and 0 <= post <= 2147483647, 422
    )
    args = params(u, before=before, post=post)
    rows = db.execute(
        """SELECT p.*,m.display_name AS name,s.avatar,coalesce(c.accepted,false) connected
        """
        + SCOPE
        + filters[tab]
        + """
        AND (%(before)s=0 OR p.id<%(before)s) AND (%(post)s=0 OR p.id=%(post)s)
        ORDER BY p.id DESC LIMIT 11""",
        args,
    ).fetchall()
    posts = {
        r["id"]: dict(
            **r,
            comments=0,
            reactions={},
            reaction="",
            saved=False,
            interested=False,
            partners=[],
        )
        for r in rows[:10]
    }
    if posts:
        args["ids"] = list(posts)
        activity = db.execute(
            """SELECT a.post,a.kind,a.body,a.actor,x.display_name AS name
           """
            + ACTORS
            + """ AND a.post=ANY(%(ids)s)
           AND (a.kind IN ('comment','reaction') OR a.actor=%(me)s
                OR (a.kind='interest' AND p.author=%(me)s)) ORDER BY a.id""",
            args,
        )
        for a in activity:
            item = posts[a["post"]]
            mine = a["actor"] == u["id"]
            if a["kind"] == "comment":
                item["comments"] += 1
            elif a["kind"] == "reaction":
                totals = item["reactions"]
                totals[a["body"]] = totals.get(a["body"], 0) + 1
                if mine:
                    item["reaction"] = a["body"]
            elif a["kind"] == "save":
                item["saved"] = True
            elif mine:
                item["interested"] = True
            elif item["author"] == u["id"]:
                item["partners"].append(dict(name=a["name"], id=a["actor"]))
    return dict(items=list(posts.values()), more=len(rows) > 10)


def comments(db, u, post, before):
    require(0 < post <= 2147483647 and 0 <= before <= 2147483647, 422)
    accessible(db, u, post)
    rows = db.execute(
        """SELECT a.id,a.actor,x.display_name AS name,a.body,a.created_at
        """
        + ACTORS
        + """ AND a.post=%(post)s AND a.kind='comment'
        AND (%(before)s=0 OR a.id<%(before)s) ORDER BY a.id DESC LIMIT 21""",
        params(u, post=post, before=before),
    ).fetchall()
    return dict(items=rows[:20][::-1], more=len(rows) > 20)


def change(db, u, b):
    me, post, op = u["id"], b.post, b.action
    row = accessible(db, u, post, True)
    owner = row["author"] == me
    if op in ("close", "reopen", "delete"):
        require(owner)
        if op == "delete":
            db.execute("DELETE FROM feed_posts WHERE id=%s", (post,))
        else:
            require(row["topic"] == "Project", 422)
            db.execute(
                "UPDATE feed_posts SET closed=%s WHERE id=%s", (op == "close", post)
            )
    elif op == "remove_comment":
        require(
            db.execute(
                """DELETE FROM feed_activity WHERE id=%s AND kind='comment'
            AND post=%s AND (actor=%s OR %s)""",
                (b.comment, post, me, owner),
            ).rowcount,
            404,
        )
    elif op == "comment":
        require(b.text, 422, "Write a comment first.")
        db.execute(
            "INSERT INTO feed_activity(post,actor,kind,body) VALUES(%s,%s,'comment',%s)",
            (post, me, b.text),
        )
    else:
        if op == "reaction":
            require(b.text in ("", "Like", "Celebrate", "Helpful"), 422)
        else:
            require(b.text in ("", "yes"), 422)
        if op == "interest":
            require(row["topic"] == "Project" and not owner, 422)
            if b.text:
                require(not row["closed"], 409, "This project has closed applications.")
                require(
                    db.execute(
                        """SELECT 1 FROM student_profiles WHERE member_id=%s AND listed
                    UNION ALL SELECT 1 FROM connections WHERE low_id=%s AND high_id=%s AND accepted""",
                        (me, min(me, row["author"]), max(me, row["author"])),
                    ).fetchone(),
                    403,
                    "Connect to the author or enable campus discovery before volunteering.",
                )
        db.execute(
            "DELETE FROM feed_activity WHERE post=%s AND actor=%s AND kind=%s",
            (post, me, op),
        )
        if b.text:
            db.execute(
                "INSERT INTO feed_activity(post,actor,kind,body) VALUES(%s,%s,%s,%s)",
                (post, me, op, b.text),
            )
    return {"ok": True}


ALERTS = ACTORS + " AND p.author=%(me)s AND a.actor<>%(me)s AND a.kind<>'save' "


def unread(db, u):
    return db.execute(
        "SELECT count(*) AS total " + ALERTS + " AND NOT a.seen", params(u)
    ).fetchone()["total"]


def notifications(db, u):
    return db.execute(
        """SELECT a.id,a.post,x.display_name AS name,a.kind,a.created_at,a.seen,
        left(p.body,70) AS preview """
        + ALERTS
        + " ORDER BY a.id DESC LIMIT 30",
        params(u),
    ).fetchall()


def mark(db, u, b):
    db.execute(
        """UPDATE feed_activity SET seen=true WHERE id IN (SELECT a.id """
        + ALERTS
        + " AND a.id<=%(through)s AND NOT a.seen)",
        params(u, through=b.through),
    )
    return {"ok": True}
