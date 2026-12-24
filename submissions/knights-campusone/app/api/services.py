"""Service-specific permissions. Writes share the existing campus row lock and revision."""

import re
from datetime import datetime, timedelta, timezone
from . import access, university as uni
from .campus import require, text, num, STUDENTS, MENTORS

PKT = timezone(timedelta(hours=5))
ACTIVE = ("Requested", "Accepted")
LEARNERS = STUDENTS | MENTORS
DEFAULT = "Green Café"


def now():
    return datetime.now(PKT).strftime("%Y-%m-%dT%H:%M")


def checked_slot(v):
    val = text(v, 16)
    date = datetime.strptime(val, "%Y-%m-%dT%H:%M")
    require(
        date.strftime("%Y-%m-%dT%H:%M") == val
        and date.minute in (0, 30)
        and val > now(),
        "Choose a future time on the hour or half hour (Pakistan time).",
        422,
    )
    return val


def prepare(db, cid, d, s):
    # The old menu is retained in place. The original manager keeps its default listing.
    vendors = s.setdefault("vendors", [])
    names = list(dict.fromkeys([x["cafe"] for x in d["food"]]))
    for name in names:
        if not any(v["name"] == name for v in vendors):
            vendors.append(
                dict(
                    name=name,
                    owner=0,
                    location="",
                    hours="",
                    status="Approved"
                    if name != DEFAULT or d["adminCafe"]
                    else "Paused",
                    reviews={},
                )
            )
    if (
        not s.get("legacyAssigned")
        and any(v["name"] == DEFAULT and not v["owner"] for v in vendors)
        and any(x["cafe"] == DEFAULT for x in d["food"])
    ):
        first = db.execute(
            "SELECT min(id) AS id FROM members WHERE campus_id=%s AND role='cafe' AND NOT EXISTS (SELECT 1 FROM mailboxes b WHERE b.member_id=members.id AND b.email LIKE 'cafe@roles.%%.test')",
            (cid,),
        ).fetchone()["id"]
        if first:
            next(v for v in vendors if v["name"] == DEFAULT)["owner"] = first
            s["legacyAssigned"] = True
    for k in ("guides", "jobs", "reports", "scores", "graduates"):
        s.setdefault(k, {} if k in ("guides", "scores", "graduates") else [])
    return s


def require_independent_rating(s, uid, item):
    require(
        not any(x["owner"] == uid and x["name"] == item["cafe"] for x in s["vendors"]),
        "You cannot rate your own menu.",
    )


def allowed_food(d, s, u):
    if u["role"] not in STUDENTS | {"cafe"}:
        return []
    names = {
        v["name"]
        for v in s["vendors"]
        if (v["owner"] == u["id"] if u["role"] == "cafe" else v["status"] == "Approved")
    }
    return [
        x
        for x in d["food"]
        if x["cafe"] in names and (u["role"] == "cafe" or not x.get("archived"))
    ]


def media(db, u, fid):
    require("food" not in uni.profile(db, u["campus_id"])["disabled"])
    row = db.execute(
        "SELECT body,services FROM campus_data WHERE id=%s", (u["campus_id"],)
    ).fetchone()
    s = prepare(db, u["campus_id"], row["body"], row["services"])
    require(
        any(a.get("photo") == fid for a in allowed_food(row["body"], s, u)),
        "Photo unavailable",
        404,
    )
    return bytes(
        db.execute(
            "SELECT image FROM campus_media WHERE id=%s AND campus_id=%s AND kind='dish'",
            (fid, u["campus_id"]),
        ).fetchone()["image"]
    )


def directory(db, u):
    return {
        a["id"]: a
        for a in db.execute(
            """SELECT id,display_name AS name,role FROM members
        WHERE enabled AND campus_id=%s AND role IN ('cafe','student','senior','alumni','applicant')
        AND NOT EXISTS(SELECT 1 FROM network_blocks WHERE (actor=%s AND target=members.id) OR (target=%s AND actor=members.id))""",
            (u["campus_id"], u["id"], u["id"]),
        )
    }


def busy(d, slot, participants, skip=None):
    return any(
        b is not skip
        and b["slot"] == slot
        and b["status"] in ACTIVE
        and participants.intersection((b["by"], b["to"]))
        for b in d["bookings"]
    )


def feedback_summary(d, mid):
    done = [b for b in d["bookings"] if b["to"] == mid and b["status"] == "Completed"]
    stars = [b["stars"] for b in done if b.get("stars")]
    return dict(
        completed=len(done), rating=round(sum(stars) / len(stars), 1) if stars else None
    )


def project(db, u, d, s, result, disabled):
    r, uid = u["role"], u["id"]
    me = str(uid)
    admin = r == "admin"
    extra = dict(
        vendors=[], managers=[], guides=[], jobs=[], reports=[], scores=[], graduates=[]
    )
    members = directory(db, u)
    if "food" not in disabled:
        if admin:
            extra["managers"] = db.execute(
                """SELECT id,display_name AS name FROM members WHERE campus_id=%s AND enabled AND
            (role='cafe' OR EXISTS (SELECT 1 FROM access_requests ar WHERE ar.member_id=members.id AND ar.role='cafe' AND ar.status='Approved')) ORDER BY name""",
                (u["campus_id"],),
            ).fetchall()
        for v in s["vendors"]:
            if not (
                admin
                or (r == "cafe" and v["owner"] == uid)
                or (r in STUDENTS and v["status"] == "Approved")
            ):
                continue
            out = {k: v[k] for k in ("name", "hours", "location", "status")}
            if admin:
                out["owner"] = v["owner"]
            out["managed"] = v["owner"] == uid
            out["reviews"] = [
                dict(**review, mine=author == me)
                for author, review in v["reviews"].items()
            ]
            extra["vendors"].append(out)
        result["food"] = []
        today = now()[:10]
        for item in allowed_food(d, s, u):
            value = item.copy()
            value["special"] = bool(
                item.get("special") and item.get("updated", "")[:10] == today
            )
            value["favorite"] = uid in value.pop("favorites", [])
            if r != "cafe":
                value.pop("history", None)
            ratings = value.pop("ratings")
            value["ratings"] = {me: ratings[me]} if me in ratings else {}
            value["count"] = len(ratings)
            value["rating"] = (
                round(sum(ratings.values()) / len(ratings), 1) if ratings else 0
            )
            result["food"].append(value)
    for topic in result["topics"]:
        topic["saved"] = uid in topic.pop("savedBy", [])
        topic["following"] = uid in topic.pop("followers", [])
        for answer in topic["answers"]:
            votes = answer.pop("votes", [])
            answer.update(voted=uid in votes, total=len(votes))
    if "explore" not in disabled and r in LEARNERS | {"applicant"}:
        extra["scores"] = s["scores"].get(me, [])
    if "help" in disabled:
        return extra
    if admin:
        extra["reports"] = s["reports"]
    for key, request in s["graduates"].items():
        if (admin or key == me) and int(key) in members:
            extra["graduates"].append(
                dict(**request, id=int(key), name=members[int(key)]["name"])
            )
    if not admin and r not in LEARNERS:
        return extra
    for key, g in s["guides"].items():
        mid = int(key)
        if mid not in members or members[mid]["role"] not in LEARNERS:
            continue
        if not (admin or uid == mid or g["status"] == "Approved"):
            continue
        slots = [
            t
            for t in g["slots"]
            if t > now() and (mid == uid or admin or not busy(d, t, {mid, uid}))
        ]
        extra["guides"].append(
            {**g, **members[mid], "slots": slots, **feedback_summary(d, mid)}
        )
    for j in s["jobs"]:
        if j["by"] not in members or members[j["by"]]["role"] != "alumni":
            continue
        if (
            admin
            or j["by"] == uid
            or (j["status"] == "Approved" and j["due"] >= now()[:10])
        ):
            extra["jobs"].append(dict(**j, name=members[j["by"]]["name"]))
    return extra


def menu_write(db, u, d, s, v, item):
    uid = u["id"]
    name = item["cafe"] if item else v.get("cafe", DEFAULT)
    require(
        any(
            x["owner"] == uid and x["name"] == name and x["status"] == "Approved"
            for x in s["vendors"]
        )
    )
    title = text(v["name"], 90)
    serving = text(v.get("serving", "Standard"), 50)
    require(
        not any(
            a is not item
            and a["cafe"] == name
            and a["name"].casefold() == title.casefold()
            and a.get("serving", "Standard").casefold() == serving.casefold()
            and not a.get("archived")
            for a in d["food"]
        ),
        "That serving already exists.",
        409,
    )
    if item is None:
        item = dict(cafe=name, ratings={})
        d["food"].append(item)
    price = num(v["price"], 1)
    if item.get("price") != price:
        history = item.setdefault("history", [])
        if not history and item.get("price"):
            history.append(dict(price=item["price"], at="Earlier menu"))
        history.append(dict(price=price, at=now()))
    if v.get("upload"):
        item["photo"] = uni.save_image(db, u["campus_id"], "dish", v["upload"])
    elif v.get("removePhoto") is True:
        item.pop("photo", None)
    item.update(
        name=title,
        price=price,
        serving=serving,
        category=text(v.get("category", "Drink" if v["drink"] else "Meal"), 40),
        drink=v["drink"] is True,
        available=v["available"] is True,
        special=v.get("special") is True,
        updated=now(),
    )


def handle(db, u, d, s, v, disabled, notify, audience):
    uid, r = u["id"], u["role"]
    me = str(uid)
    op = text(v["op"], 35)
    area = op.split(".")[0]
    require(area in {"food", "ask", "help", "explore"} and area not in disabled)
    members = directory(db, u)

    def send(who, page, msg="You have a CampusOne update"):
        notify(list(set(who) - {uid}), msg, page)

    def pick(arr, key="index"):
        return arr[num(v[key], 0, len(arr) - 1)]

    def vendor():
        chosen = next((x for x in s["vendors"] if x["name"] == v["cafe"]), None)
        require(chosen)
        return chosen

    def decision():
        require(r == "admin" and v["status"] in ("Approved", "Paused", "Declined"))
        return v["status"]

    if op == "food.apply":
        require(r == "cafe")
        name = text(v["name"], 70)
        require(
            all(x["name"].casefold() != name.casefold() for x in s["vendors"]),
            "This café is already registered. Ask the administrator to assign it.",
            409,
        )
        s["vendors"].append(
            dict(
                owner=uid,
                name=name,
                hours=text(v["hours"], 100),
                location=text(v["location"], 110),
                status="Pending",
                reviews={},
            )
        )
        send(audience({"admin"}), "admin", "Café application received")
    elif op == "food.manage":
        a = vendor()
        status = decision()
        owner = num(v["owner"], 0, 2147483647)
        require(not owner or access.has_role(db, owner, u["campus_id"], "cafe"))
        a.update(owner=owner, status=status)
        if a["name"] == DEFAULT:
            d["adminCafe"] = status == "Approved"
        if owner:
            send([owner], "food", "Café access updated")
    elif op == "food.profile":
        a = vendor()
        require(r == "cafe" and a["owner"] == uid)
        a.update(hours=text(v["hours"], 100), location=text(v["location"], 110))
        if a["status"] == "Declined":
            a["status"] = "Pending"
            send(audience({"admin"}), "admin", "Revised café application")
    elif op == "food.review":
        a = vendor()
        require(r in STUDENTS and a["status"] == "Approved")
        if v.get("remove") is True:
            a["reviews"].pop(me, None)
        else:
            require(a["owner"] != uid, "You cannot review your own café.")
            a["reviews"][me] = dict(
                stars=num(v["stars"], 1, 5), body=text(v["body"], 400), at=now()
            )
    elif op in ("food.item", "food.favorite", "food.rate", "food.archive"):
        options = allowed_food(d, s, u)
        item = None if v.get("index") == -1 else pick(options)
        if op == "food.item":
            require(r == "cafe")
            menu_write(db, u, d, s, v, item)
        elif op == "food.archive":
            require(
                r == "cafe"
                and item
                and any(
                    x["name"] == item["cafe"] and x["status"] == "Approved"
                    for x in s["vendors"]
                )
            )
            item["archived"] = not item.get("archived", False)
        else:
            require(r in STUDENTS and item)
            if op == "food.rate":
                require_independent_rating(s, uid, item)
                item["ratings"][me] = num(v["stars"], 1, 5)
            else:
                fav = item.setdefault("favorites", [])
                if uid in fav:
                    fav.remove(uid)
                else:
                    fav.append(uid)
    elif area == "ask":
        require(r in LEARNERS | {"applicant"})
        if op == "ask.new":
            d["topics"].insert(
                0,
                dict(
                    by=uid,
                    q=text(v["q"]),
                    program=text(v["program"], 80),
                    answers=[],
                    hidden=False,
                    flag=False,
                ),
            )
            send(audience(MENTORS), "ask", "New admissions question")
        else:
            q = pick([a for a in d["topics"] if not a["hidden"]])
            if op in ("ask.save", "ask.follow", "ask.vote"):
                target = pick(q["answers"], "answer") if op == "ask.vote" else q
                if op == "ask.vote":
                    require(target["by"] != uid)
                group = target.setdefault(
                    {
                        "ask.save": "savedBy",
                        "ask.follow": "followers",
                        "ask.vote": "votes",
                    }[op],
                    [],
                )
                if uid in group:
                    group.remove(uid)
                else:
                    group.append(uid)
            elif op == "ask.accept":
                ans = pick(q["answers"], "answer")
                require(q["by"] == uid and ans["by"] != uid)
                q["accepted"] = (
                    None if q.get("accepted") == v["answer"] else v["answer"]
                )
                if q["accepted"] is not None:
                    send([ans["by"]], "ask", "Your answer was accepted")
            elif op == "ask.reply":
                require(r in LEARNERS)
                q["answers"].append(dict(by=uid, text=text(v["body"], 700)))
                send(
                    [q["by"], *q.get("followers", [])],
                    "ask",
                    "A question you follow has a new answer",
                )
            else:
                require(False)
    elif op == "explore.score":
        require(r in LEARNERS | {"applicant"})
        values = s["scores"].setdefault(me, [])
        if v.get("remove") is True:
            values.remove(pick(values))
        else:
            scores, weights = v["marks"], v["weights"]
            require(
                isinstance(scores, list)
                and isinstance(weights, list)
                and len(scores) == len(weights) == 3
                and all(
                    type(n) in (int, float) and 0 <= n <= 100 for n in scores + weights
                )
                and abs(sum(weights) - 100) < 0.0001
                and 0 < weights[2]
                and len(values) < 20,
                "Check weights and the 20 scenario limit.",
                422,
            )
            values.insert(
                0,
                dict(
                    label=text(v["label"], 90),
                    marks=scores,
                    weights=weights,
                    target=num(v["target"], 0, 100),
                ),
            )
    elif op == "help.graduate":
        require(r in {"applicant", "student", "senior"})
        s["graduates"][me] = dict(
            degree=text(v["degree"], 90),
            year=num(v["year"], 1950, int(now()[:4])),
            status="Pending",
        )
        send(audience({"admin"}), "admin", "Graduate verification requested")
    elif op == "help.verify":
        target = num(v["id"], 1, 2147483647)
        status = decision()
        require(
            target in members
            and members[target]["role"] in ("applicant", "student", "senior")
            and status != "Paused"
            and s["graduates"][str(target)]["status"] == "Pending"
        )
        s["graduates"][str(target)]["status"] = status
        if status == "Approved":
            require(
                db.execute(
                    "UPDATE members SET role='alumni' WHERE campus_id=%s AND id=%s AND enabled AND role IN ('applicant','student','senior')",
                    (u["campus_id"], target),
                ).rowcount
            )
            db.execute("DELETE FROM sessions WHERE member_id=%s", (target,))
        send([target], "explore", "Your graduate application was reviewed")
    elif op == "help.guide":
        require(r in LEARNERS)
        old = s["guides"].get(me, {})
        s["guides"][me] = dict(
            background=text(v["background"], 70),
            expertise=text(v["expertise"], 140),
            languages=text(v["languages"], 70),
            mode=text(v["mode"], 70),
            bio=text(v["bio"], 400),
            slots=old.get("slots", []),
            status="Pending",
        )
        send(audience({"admin"}), "admin", "Mentor application received")
    elif op == "help.approve":
        g = s["guides"][str(num(v["id"], 1, 2147483647))]
        g["status"] = decision()
        send([v["id"]], "help", "Your mentor profile was reviewed")
    elif op == "help.slot":
        g = s["guides"][me]
        require(r in LEARNERS and g["status"] == "Approved")
        g["slots"] = [t for t in g["slots"] if t > now()]
        slot = checked_slot(v["slot"])
        if slot in g["slots"]:
            require(not busy(d, slot, {uid}), "Cancel the booking first.", 409)
            g["slots"].remove(slot)
        else:
            require(len(g["slots"]) < 30, "Publish at most 30 slots at a time.", 422)
            g["slots"] = sorted(g["slots"] + [slot])
    elif op in ("help.request", "help.move"):
        booking = (
            pick([b for b in d["bookings"] if uid in (b["by"], b["to"])])
            if op == "help.move"
            else None
        )
        if booking:
            require(uid == booking["by"] and booking["status"] in ACTIVE)
            mid = booking["to"]
        else:
            mid = num(v["id"], 1, 2147483647)
        require(
            r in STUDENTS
            and mid != uid
            and members.get(mid, {}).get("role") in LEARNERS
        )
        guide = s["guides"][str(mid)]
        slot = checked_slot(v["slot"])
        require(
            guide["status"] == "Approved"
            and slot in guide["slots"]
            and not busy(d, slot, {mid, uid}, booking),
            "This time is no longer available.",
            409,
        )
        if booking is None:
            booking = dict(by=uid, to=mid, goal=text(v["goal"], 200))
            d["bookings"].append(booking)
        booking.update(slot=slot, status="Requested", mode=guide["mode"])
        send([mid], "help")
    elif op in ("help.session", "help.feedback", "help.report"):
        b = pick([b for b in d["bookings"] if uid in (b["by"], b["to"])])
        require(r in LEARNERS)
        if op == "help.feedback":
            require(uid == b["by"] and b["status"] == "Completed")
            b["stars"] = num(v["stars"], 1, 5)
        elif op == "help.report":
            require(
                not any(
                    x["index"] == d["bookings"].index(b) and x["by"] == uid
                    for x in s["reports"]
                ),
                "Already reported.",
                409,
            )
            s["reports"].append(
                dict(
                    index=d["bookings"].index(b),
                    by=uid,
                    other=b["by"] if uid == b["to"] else b["to"],
                    reason=text(v["reason"], 160),
                    closed=False,
                )
            )
            send(audience({"admin"}), "admin", "A mentoring report needs review")
        else:
            status = v["status"]
            require(
                b["status"] in ACTIVE
                and (
                    status == "Cancelled"
                    or (
                        uid == b["to"]
                        and (b["status"], status)
                        in [
                            ("Requested", "Accepted"),
                            ("Requested", "Declined"),
                            ("Accepted", "Completed"),
                        ]
                    )
                )
            )
            if status == "Accepted":
                require(
                    members.get(b["by"])
                    and s["guides"].get(me, {}).get("status", "Approved") == "Approved"
                )
            b["status"] = status
            send([b["by"], b["to"]], "help")
    elif op == "help.resolve":
        require(r == "admin")
        pick(s["reports"])["closed"] = True
    elif op == "help.job":
        require(r == "alumni")
        due = datetime.strptime(text(v["due"], 10), "%Y-%m-%d").date().isoformat()
        url = text(v["url"], 300)
        require(
            due >= now()[:10]
            and re.fullmatch(r"https://[a-zA-Z0-9.-]+(?::[0-9]+)?(?:/[^\s\\]*)?", url),
            "Enter a current deadline and an HTTPS link.",
            422,
        )
        s["jobs"].insert(
            0,
            dict(
                id=len(s["jobs"]) + 1,
                by=uid,
                title=text(v["title"], 100),
                body=text(v["body"], 400),
                due=due,
                url=url,
                status="Pending",
            ),
        )
        send(audience({"admin"}), "admin", "Alumni opportunity awaiting review")
    elif op == "help.publish":
        job = next((x for x in s["jobs"] if x["id"] == v["id"]), None)
        require(job)
        job["status"] = decision()
        send([job["by"]], "help", "Your opportunity was reviewed")
    else:
        require(False)
