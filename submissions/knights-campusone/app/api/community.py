"""Community records use the campus transaction and existing workspace revision."""

from .campus import STUDENTS, HOSTS, day, num, text, require
from .services import now


def available(db, cid, uid, roles):
    return bool(
        db.execute(
            "SELECT 1 FROM members WHERE id=%s AND campus_id=%s AND enabled AND role=ANY(%s)",
            (uid, cid, list(roles)),
        ).fetchone()
    )


def prepare(d):
    for g in d["groups"]:
        g.setdefault("lead", next(iter(g["members"]), 0))
        g.setdefault("requests", [])
        g.setdefault("posts", [])
        g.setdefault("tasks", [])
        g.setdefault("approval", False)
        g.setdefault("closed", False)
    for a in d["loans"]:
        a.setdefault("queue", [])
        a.setdefault("paused", False)
    for e in d["events"]:
        e.setdefault("wait", [])
        e.setdefault("pledges", [])


def project(d, s, result, extra, u, disabled):
    i, r = u["id"], u["role"]
    admin = r == "admin"
    ids = set()
    extra.update(disputes=[], reviews=[], muted=s.get("muted", {}).get(str(i), []))
    for g in result["groups"]:
        manager = admin or g["lead"] == i
        member = i in g["members"]
        g.update(
            manager=manager,
            joined=member,
            size=len(g["members"]),
            pending=i in g["requests"],
        )
        if not manager:
            g["requests"] = []
        if not member and not manager:
            g.update(posts=[], tasks=[], members=[])
        ids.update([g["lead"], *g["members"], *g["requests"]])
        ids.update(p["by"] for p in g["posts"])
        ids.update(t["owner"] for t in g["tasks"])
    for a in result["loans"]:
        party = i in (a["owner"], a["user"])
        queue = a.pop("queue")
        a.update(
            waiting=len(queue),
            after=a["due"],
            position=next((j + 1 for j, x in enumerate(queue) if x["id"] == i), 0),
        )
        if not party:
            a.update(user=-1, due="")
            a.pop("decision", None)
            if a.get("dispute"):
                a["dispute"] = "Under review"
    for e in result["events"]:
        wait = e.pop("wait")
        e.update(
            waiting=len(wait),
            position=wait.index(i) + 1 if i in wait else 0,
            pledged=i in e.pop("pledges"),
            count=len(e["joins"]),
            present=len(e["attended"]),
        )
        if not admin and e.get("host") != i:
            for k in ("joins", "attended"):
                e[k] = [i] if i in e[k] else []
    if admin and "loans" not in disabled:
        extra["disputes"] = [
            dict(
                index=j,
                name=a["name"],
                reason=a["dispute"],
                due=a["due"],
                state=a["state"],
            )
            for j, a in enumerate(d["loans"])
            if a.get("dispute")
        ]
    if "ask" not in disabled:
        for j, t in enumerate(d["topics"]):
            if (admin and (t["flag"] or t["hidden"])) or (t["hidden"] and t["by"] == i):
                extra["reviews"].append(
                    dict(
                        index=j,
                        q=t["q"],
                        hidden=t["hidden"],
                        reason=t.get("reason", ""),
                        appeal=t.get("appeal", ""),
                        final=t.get("final", False),
                        answers=[x["text"] for x in t["answers"]] if admin else [],
                    )
                )
    if admin:
        extra["decisions"] = s.get("decisions", [])[:30]
        extra["activity"] = (
            dict(
                loans=sum(a["state"] >= 2 for a in d["loans"]),
                returned=sum(a.get("returns", 0) for a in d["loans"]),
            )
            if "loans" not in disabled
            else {}
        )
    return ids


def group(u, groups, g, v, notify):
    uid, r = u["id"], u["role"]
    require(r in HOSTS | STUDENTS)
    if g is None:
        kind = text(v["kind"])
        require(kind == "Study circle" or (kind == "Society" and r in HOSTS))
        title = text(v["name"], 80)
        require(
            not any(x["name"].casefold() == title.casefold() for x in groups),
            "This group already exists.",
            409,
        )
        groups.append(
            dict(
                name=title,
                kind=kind,
                where=text(v["where"]),
                about=text(v.get("about", kind), 280),
                lead=uid,
                approval=v.get("approval") is True,
                members=[uid],
                closed=False,
                requests=[],
                tasks=[],
                posts=[],
            )
        )
        return
    m, q = g["members"], g["requests"]
    manager = r == "admin" or uid == g["lead"]
    op = v.get("action", "join")

    def note(who, msg):
        notify([a for a in who if a != uid], g["name"] + " · " + msg, "groups")

    if op == "close":
        require(manager)
        g["closed"] = not g["closed"]
        note(m, "Archived" if g["closed"] else "Reopened")
        return
    require(not g["closed"] or op == "leave", "This group is archived.", 409)
    if op == "join":
        require(uid not in m + q)
        if not g["lead"]:
            g["lead"] = uid
        if g["approval"] and uid != g["lead"]:
            q.append(uid)
            note([g["lead"]], "Membership requested")
        else:
            m.append(uid)
            note([g["lead"]], "New member")
    elif op == "leave":
        require(
            uid in m + q and uid != g["lead"],
            "Transfer leadership before leaving.",
            409,
        )
        (m if uid in m else q).remove(uid)
        for t in g["tasks"]:
            if t["owner"] == uid and not t["done"]:
                t["owner"] = 0
    elif op in ("accept", "decline", "transfer"):
        require(manager)
        other = num(v["user"], 1, 2147483647)
        if op == "transfer":
            require(other in m and other != g["lead"])
            g["lead"] = other
            note(m, "Leadership transferred")
        else:
            require(other in q)
            q.remove(other)
            if op == "accept":
                m.append(other)
            note([other], "Request approved" if op == "accept" else "Request declined")
    elif op == "policy":
        require(manager)
        g["approval"] = not g["approval"]
        if not g["approval"]:
            note(q, "Membership approved")
            m.extend(q)
            q.clear()
    else:
        require(manager or uid in m)
        if op == "post":
            g["posts"].insert(0, dict(by=uid, at=now(), body=text(v["body"], 500)))
            note(m, "New group update")
        elif op == "remove":
            pos = num(v["pos"], 0, len(g["posts"]) - 1)
            require(manager or g["posts"][pos]["by"] == uid)
            g["posts"].pop(pos)
        elif op == "task":
            deadline = day(v["due"])
            require(deadline >= now()[:10], "Choose today or later.", 422)
            g["tasks"].append(
                dict(title=text(v["title"], 120), due=deadline, owner=0, done=False)
            )
            note(m, "New task available")
        elif op in ("claim", "release", "finish"):
            task = g["tasks"][num(v["pos"], 0, len(g["tasks"]) - 1)]
            require(not task["done"])
            if op == "claim":
                require(not task["owner"] and uid in m)
                task["owner"] = uid
            else:
                require(task["owner"] and (task["owner"] == uid or manager))
                if op == "release":
                    task["owner"] = 0
                else:
                    task["done"] = True
                    note(m, "Task completed · " + task["title"])
        else:
            require(False)


def loan(db, u, items, a, v, notify, audience):
    uid = u["id"]
    if a is None:
        items.append(
            dict(
                name=text(v["name"], 100),
                owner=uid,
                due="",
                user=-1,
                state=0,
                category=text(v.get("category", "Other"), 35),
                pickup=text(v.get("pickup", "Arrange on campus"), 120),
                queue=[],
                paused=False,
            )
        )
        return
    op = v["action"]
    owner, other, state, q = a["owner"], a["user"], a["state"], a["queue"]

    def note(who, msg):
        notify(who, a["name"] + " · " + msg, "loans")

    require(not a.get("dispute"), "Awaiting an administrator decision.", 409)
    if op == "dispute":
        require(state in (2, 3) and uid in (owner, other))
        a["dispute"] = text(v["reason"], 300)
        notify(audience({"admin"}), "Loan dispute for review", "admin")
        note([owner, other], "Under review")
    elif op == "pause":
        require(uid == owner and not state and not q)
        a["paused"] = not a["paused"]
    elif op == "withdraw":
        require(any(x["id"] == uid for x in q))
        q[:] = [x for x in q if x["id"] != uid]
    elif op == "request":
        require(
            not a["paused"]
            and uid not in (owner, other)
            and not any(x["id"] == uid for x in q)
        )
        due = day(v["due"])
        require(
            due >= now()[:10] and (not state or due > a["due"]),
            "Choose a return date after the current loan.",
            422,
        )
        if state:
            q.append(dict(id=uid, due=due))
            note([uid], "Added to the reservation queue")
        else:
            a.update(user=uid, state=1, due=due)
            note([owner], "New borrowing request")
    elif op == "approve":
        require(state == 1 and uid == owner)
        require(
            a["due"] >= now()[:10], "The return date passed. Decline this request.", 409
        )
        a["state"] = 2
        note([other], "Loan approved")
    elif op == "return":
        require(state == 2 and uid == other)
        a["state"] = 3
        note([owner], "Please verify the return")
    elif op in ("cancel", "confirm"):
        require(
            (op == "cancel" and state == 1 and uid in (owner, other))
            or (op == "confirm" and state == 3 and uid == owner)
        )
        if op == "confirm":
            a["returns"] = a.get("returns", 0) + 1
        note([owner, other], "Returned" if op == "confirm" else "Request closed")
        a.update(state=0, user=-1, due="")
        a.pop("decision", None)
        while q:
            x = q.pop(0)
            if x["due"] >= now()[:10] and available(
                db, u["campus_id"], x["id"], STUDENTS
            ):
                a.update(state=1, user=x["id"], due=x["due"])
                note([owner, x["id"]], "Next reservation ready for approval")
                break
            note([x["id"]], "Reservation expired")
    else:
        require(False)


def handle(u, d, s, v, disabled, notify, audience):
    uid, r = u["id"], u["role"]
    op = v["op"]
    if op == "notices.mute":
        page = text(v["page"], 25)
        require(page in {"groups", "events", "food", "ask"})
        muted = s.setdefault("muted", {}).setdefault(str(uid), [])
        if page in muted:
            muted.remove(page)
        else:
            muted.append(page)
        return
    if op == "notices.read":
        notes = [x for x in d["notes"] if uid in x["who"] and x["page"] not in disabled]
        a = notes[num(v["index"], 0, len(notes) - 1)]
        if uid not in a["seen"]:
            a["seen"].append(uid)
        return
    area = "loans" if op == "review.loan" else "ask"
    require(area not in disabled)
    arr = d["loans"] if area == "loans" else d["topics"]
    a = arr[num(v["index"], 0, len(arr) - 1)]
    reason = text(v["reason"], 300)
    if op == "review.appeal":
        require(
            uid == a["by"]
            and a["hidden"]
            and not a.get("appeal")
            and not a.get("final")
        )
        a["appeal"] = reason
        notify(audience({"admin"}), "Discussion appeal received", "admin")
        return
    require(r == "admin")
    if op == "review.loan":
        require(a.get("dispute") and v["decision"] in ("Resume loan", "Verify return"))
        a["state"] = 2 if v["decision"] == "Resume loan" else 3
        a["decision"] = reason
        a.pop("dispute")
        notify([a["owner"], a["user"]], "Dispute reviewed · " + a["name"], "loans")
    elif op == "review.topic":
        require((a["hidden"] or a["flag"]) and v["decision"] in ("Visible", "Hidden"))
        a.update(
            flag=False,
            hidden=v["decision"] == "Hidden",
            reason=reason,
            final=bool(a.get("appeal")),
        )
        a.pop("appeal", None)
        notify([a["by"]], "Your discussion was reviewed · " + v["decision"], "ask")
    else:
        require(False)
    s.setdefault("decisions", []).insert(
        0,
        dict(
            at=now(),
            kind=area,
            by=u["name"],
            subject=a.get("name") or a.get("q"),
            decision=v["decision"],
            reason=reason,
        ),
    )


def event_change(db, u, arr, a, v, notify):
    uid, r = u["id"], u["role"]
    owner = r == "admin" or (r == "organizer" and uid == a.get("host"))
    op = v["action"]
    require(not a.get("cancelled") and not a["done"])
    wait, joined = a["wait"], a["joins"]
    if op == "cancel":
        require(owner)
        a["cancelled"] = text(v["reason"], 160)
        notify(
            joined + wait + [a["host"]],
            "Cancelled · " + a["name"] + " · " + a["cancelled"],
            "events",
        )
        wait.clear()
        return
    require(a["approved"])
    if op == "pledge":
        require(
            r in STUDENTS
            and uid in joined
            and uid not in a["pledges"]
            and a["bags"] < a["need"]
        )
        a["bags"] += 1
        a["pledges"].append(uid)
        return
    require(op == "register" and r in STUDENTS and uid not in a["attended"])

    def free(person):
        return not any(
            person in x["joins"]
            and not x["done"]
            and not x.get("cancelled")
            and x["day"] == a["day"]
            and x["time"] == a["time"]
            for x in arr
        )

    if uid in wait:
        wait.remove(uid)
        status = "Left waitlist"
    elif uid in joined:
        joined.remove(uid)
        if uid in a["pledges"]:
            a["pledges"].remove(uid)
            a["bags"] -= 1
        status = "Registration cancelled"
        while wait:
            person = wait.pop(0)
            if free(person) and available(db, u["campus_id"], person, STUDENTS):
                joined.append(person)
                notify([person], "You have a seat · " + a["name"], "events")
                break
            notify(
                [person], "Waitlist closed due to a conflict · " + a["name"], "events"
            )
    else:
        require(free(uid), "You already have an event at this time.", 409)
        if len(joined) >= a["cap"]:
            wait.append(uid)
            status = "Waitlisted"
        else:
            joined.append(uid)
            status = "Registered"
    notify([uid], status + " · " + a["name"], "events")
