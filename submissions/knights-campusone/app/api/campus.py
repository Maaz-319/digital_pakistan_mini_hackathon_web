"""Project each user's workspace and apply one authorized operation per transaction."""

import json, re, time
from pathlib import Path
from datetime import date, datetime, timezone
from . import university as uni, network, feed
from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field
from psycopg.types.json import Jsonb

STUDENTS = {"student", "senior"}
STAFF = {"admin", "facilities"}
HOSTS = {"admin", "organizer"}
MENTORS = {"senior", "alumni"}
LABEL = {
    "student": "Student",
    "applicant": "Applicant",
    "admin": "Campus admin",
    "senior": "Senior mentor",
    "alumni": "Alumni",
    "facilities": "Facilities",
    "organizer": "Organizer",
    "cafe": "Café manager",
}
PERMISSIONS = {
    "issues": STUDENTS | STAFF,
    "items": STUDENTS,
    "loans": STUDENTS,
    "food": STUDENTS | {"cafe"},
    "adminCafe": {"admin"},
    "events": STUDENTS | HOSTS,
    "groups": STUDENTS | HOSTS,
    "topics": STUDENTS | {"applicant", "alumni", "admin"},
    "bookings": STUDENTS | MENTORS,
    "lessons": STUDENTS | {"applicant", "alumni"},
    "universities": STUDENTS | {"applicant", "alumni"},
    "notes": set(LABEL),
}


def initial():
    d = json.loads(Path(__file__).with_name("seed.json").read_text(encoding="utf8"))
    return d


class Action(BaseModel):
    model_config = ConfigDict(extra="forbid")
    version: int = Field(ge=0)
    module: str
    index: int = -1
    value: dict


def require(ok, detail="This action is unavailable for your account.", status=403):
    if not ok:
        raise HTTPException(status, detail)


def text(v, n=180):
    require(
        isinstance(v, str) and 0 < len(v.strip()) <= n and "\x00" not in v,
        "Check the text fields.",
        422,
    )
    return v.strip()


def num(v, low=0, high=100000):
    require(type(v) == int and low <= v <= high, "Check the numeric fields.", 422)
    return v


def day(v):
    try:
        return date.fromisoformat(v).isoformat()
    except (TypeError, ValueError):
        raise HTTPException(422, "Invalid date")


def visible(k, a, r, i):
    if k == "bookings":
        return i in (a["by"], a["to"])
    if k == "topics":
        return r == "admin" or not a["hidden"]
    if k == "events":
        return a["approved"] or r == "admin" or a.get("host") == i
    if k == "food" and r == "cafe":
        return a["cafe"] == "Green Café"
    if k == "notes":
        return i in a["who"]
    return True


def view(db, u):
    from . import services, community, humraah

    cid = u["campus_id"]
    scope = uni.profile(db, cid)
    disabled = set(scope["disabled"])
    row = db.execute(
        "SELECT version,services,body FROM campus_data WHERE id=%s", (cid,)
    ).fetchone()
    data = row["body"]
    community.prepare(data)
    r = u["role"]
    i = u["id"]
    result = {}
    for k, arr in data.items():
        if k == "adminCafe":
            result[k] = arr if r in ("admin", "cafe", "student", "senior") else False
        elif k == "lessons":
            result[k] = {
                a: v
                for a, v in arr.items()
                if re.fullmatch(str(i) + r"(learn|apply)\d+", a)
                and ("help" if "learn" in a else "explore") not in disabled
            }
        else:
            result[k] = (
                [a for a in arr if visible(k, a, r, i)]
                if r in PERMISSIONS[k] and uni.PAGES.get(k) not in disabled
                else []
            )
    result["notes"] = [n for n in result["notes"] if n["page"] not in disabled]
    if "food" in disabled:
        result["adminCafe"] = False
    for event in result["events"]:
        if r != "admin" and event.get("host") != i:
            credits = event.get("credits", {})
            event["credits"] = {str(i): credits[str(i)]} if str(i) in credits else {}
    for a in result["items"]:
        if i not in (a["owner"], a["claim"]):
            a["hint"] = ""
    for a in result["universities"]:
        a["saved"] = [i] if i in a["saved"] else []
    for a in result["notes"]:
        a["who"] = [i]
        a["seen"] = [i] if i in a["seen"] else []
    if not result["adminCafe"] and r != "cafe":
        result["food"] = [a for a in result["food"] if a["cafe"] != "Green Café"]
    ext = services.prepare(db, cid, data, row["services"])
    features = services.project(db, u, data, ext, result, disabled)
    ids = {i} | community.project(data, ext, result, features, u, disabled)
    for a in result["topics"]:
        ids.update([a["by"], *[x["by"] for x in a["answers"]]])
    for k in ("items", "loans", "events", "bookings"):
        for a in result[k]:
            ids.update(a.get("joins", []))
            ids.update(a.get(col, -1) for col in ("owner", "user", "claim", "by", "to"))
    directory = db.execute(
        "SELECT id,display_name,role FROM members WHERE campus_id=%s AND (id=ANY(%s) OR (enabled AND role IN ('senior','alumni') AND %s))",
        (cid, list(ids), r in STUDENTS and "help" not in disabled),
    ).fetchall()
    people = {
        x["id"]: [
            x["display_name"],
            LABEL[x["role"]],
            "".join(w[0] for w in x["display_name"].split()[:2]).upper(),
        ]
        for x in directory
    }
    people[i][1] = LABEL[r]
    staff = (
        db.execute(
            "select id,display_name as name from members where campus_id=%s and enabled and (role='facilities' or exists(select 1 from access_requests ar where ar.member_id=members.id and ar.status='Approved' and ar.role='facilities')) order by display_name",
            (cid,),
        ).fetchall()
        if r == "admin"
        else []
    )
    return dict(
        support_unread=humraah.count(db, u) if "help" not in disabled else 0,
        version=row["version"],
        services=features,
        data=result,
        people=people,
        account=u,
        campus=scope,
        staff=staff,
        network=network.brief(db, u),
        feed_unread=feed.unread(db, u) if u["role"] in network.ROLES else 0,
    )


def toggle(lst, i):
    if i in lst:
        lst.remove(i)
    else:
        lst.append(i)


def execute(db, u, b):
    i = u["id"]
    r = u["role"]
    k = b.module
    v = b.value
    name = u["name"]
    cid = u["campus_id"]
    from . import services, community

    require(k == "services" or r in PERMISSIONS.get(k, set()))
    row = db.execute(
        "SELECT version,services,body FROM campus_data WHERE id=%s FOR UPDATE", (cid,)
    ).fetchone()
    require(row["version"] == b.version, "Another change was saved. Please retry.", 409)
    scope = uni.profile(db, cid)
    require(
        uni.PAGES.get(k) not in scope["disabled"],
        "This campus has paused this feature.",
    )
    d = row["body"]
    ext = services.prepare(db, cid, d, row["services"])
    community.prepare(d)
    arr = d.get(k)
    new = b.index == -1
    a = None
    if not new:
        require(isinstance(arr, list) and b.index >= 0)
        choices = [
            x
            for x in arr
            if visible(k, x, r, i)
            and not (
                k == "food"
                and not d["adminCafe"]
                and x["cafe"] == "Green Café"
                and r != "cafe"
            )
        ]
        if k == "food":
            choices = services.allowed_food(d, ext, u)
        require(b.index < len(choices), "Refresh the page and retry.", 409)
        a = choices[b.index]

    def audience(roles):
        return [
            x["id"]
            for x in db.execute(
                "SELECT id FROM members WHERE campus_id=%s AND enabled AND (role=ANY(%s) OR EXISTS (SELECT 1 FROM access_requests ar WHERE ar.member_id=members.id AND ar.status='Approved' AND ar.role=ANY(%s)))",
                (cid, list(roles), list(roles)),
            )
        ]

    def notify(users, msg, page):
        recipients = sorted(
            j
            for j in set(users) - {-1, 0}
            if page not in ext.get("muted", {}).get(str(j), [])
        )
        if recipients:
            d["notes"].insert(
                0, dict(who=recipients, text=msg, page=page, seen=[], at=services.now())
            )

    def put(obj, first=False):
        require(new)
        if first:
            arr.insert(0, obj)
        else:
            arr.append(obj)

    try:
        if k == "services":
            require(new)
            if text(v["op"], 35).split(".")[0] in ("notices", "review"):
                community.handle(u, d, ext, v, scope["disabled"], notify, audience)
            else:
                services.handle(db, u, d, ext, v, scope["disabled"], notify, audience)
        elif k == "notes":
            for x in arr:
                if i in x["who"] and i not in x["seen"]:
                    x["seen"].append(i)
        elif k == "lessons":
            key = text(v["key"], 40)
            require(re.fullmatch(str(i) + r"(apply|learn)[0-9]", key))
            require(("help" if "learn" in key else "explore") not in scope["disabled"])
            arr[key] = not arr.get(key, False)
        elif k == "universities":
            toggle(a["saved"], i)
        elif k == "adminCafe":
            default = next(
                (x for x in ext["vendors"] if x["name"] == services.DEFAULT), None
            )
            require(default)
            d[k] = not arr
            default["status"] = "Approved" if d[k] else "Paused"
            notify(audience({"cafe"}), "Menu access updated", "food")
        elif k == "issues":
            now = int(time.time() * 1000)
            if new:
                require(r in STUDENTS)
                ident = 1 + max([x["id"] for x in arr] + [147])
                title = text(v["title"], 150)
                place = text(v["place"], 50)
                kind = text(v["kind"], 50)
                photos = []
                if v.get("upload"):
                    photos.append(
                        dict(
                            id=uni.save_image(db, cid, "evidence", v["upload"]),
                            caption="Reported by " + name,
                        )
                    )
                require(
                    not any(
                        x["place"] == place
                        and x["kind"] == kind
                        and x["title"].casefold() == title.casefold()
                        and x["stage"] != 4
                        for x in arr
                    ),
                    "Join the existing report.",
                    409,
                )
                put(
                    dict(
                        id=ident,
                        title=title,
                        place=place,
                        kind=kind,
                        followers=[i],
                        photos=photos,
                        stage=0,
                        created=now,
                        verified=0,
                        checked=0,
                        reopens=0,
                        escalated=False,
                        log=[name + " reported the issue."],
                    ),
                    True,
                )
                notify(audience(STAFF), place + " · " + title, "reports")
            else:
                old = a["stage"]
                target = num(v["stage"], 0, 4)
                member = i in a["followers"]
                require(old != 4)
                note = (
                    text(v["note"], 160) if target != old and target in (2, 3) else ""
                )
                if v.get("command") == "plan":
                    require(old in (0, 1, 3) and old == target and r == "admin")
                    priority = v.get("priority")
                    require(
                        priority in ("Urgent", "Standard", "Low"),
                        "Select a priority.",
                        422,
                    )
                    hours = num(v.get("hours"), 1, 168)
                    summary = text(v.get("summary"), 220)
                    a.update(priority=priority, due=now + hours * 3600000)
                    event = f"{priority} · target in {hours}h · {summary}"
                elif v.get("command") == "update":
                    require(
                        old in (0, 1, 3)
                        and old == target
                        and (
                            r == "admin"
                            or (r == "facilities" and a.get("assigned") == i)
                        )
                    )
                    event = "Progress · " + text(v.get("summary"), 220)
                elif v.get("command") == "assign":
                    require(r == "admin" and old in (0, 1, 3) and old == target)
                    member_id = num(v["to"], 1, 2147483647)
                    recipient = db.execute(
                        "select display_name from members where campus_id=%s and id=%s and enabled and (role='facilities' or exists(select 1 from access_requests ar where ar.member_id=members.id and ar.status='Approved' and ar.role='facilities'))",
                        (cid, member_id),
                    ).fetchone()
                    require(
                        recipient,
                        "Choose an active facilities member from this university.",
                        422,
                    )
                    a.update(assigned=member_id, assignedName=recipient["display_name"])
                    event = "Assigned to " + recipient["display_name"]
                    notify([member_id], "Assigned to you · #" + str(a["id"]), "reports")
                elif old == target:
                    require(r in STUDENTS)
                    if not member:
                        a["followers"].append(i)
                        event = "Joined report"
                    else:
                        require(old in (0, 1) and not a["escalated"])
                        a["escalated"] = True
                        event = "Requested admin review"
                else:
                    require(
                        (r in STAFF and (old, target) in ((0, 1), (3, 1), (1, 2)))
                        or (r in STUDENTS and member and old == 2 and target in (3, 4))
                    )
                    if r == "facilities":
                        require(
                            not member,
                            "Another staff member must handle a case you follow.",
                        )
                        require(
                            a.get("assigned") in (None, i),
                            "This case is assigned to someone else.",
                        )
                    if r == "facilities" and target == 1:
                        a.update(assigned=i, assignedName=name)
                    if target in (2, 3) and v.get("upload"):
                        a.setdefault("photos", []).append(
                            dict(
                                id=uni.save_image(db, cid, "evidence", v["upload"]),
                                caption=(
                                    "Repair by " if target == 2 else "Reopened by "
                                )
                                + name,
                            )
                        )
                    a["stage"] = target
                    event = [
                        "Reported",
                        "In progress",
                        "Check repair",
                        "Reopened",
                        "Resolved",
                    ][target]
                    if target == 2:
                        a["repairBy"] = i
                        a["checked"] = now
                    if target == 4:
                        require(
                            a.get("repairBy") != i,
                            "Another student must confirm this repair.",
                        )
                    if target == 3:
                        a["reopens"] += 1
                        a["escalated"] = True
                        a.pop("due", None)
                    if target == 4:
                        a["verified"] = now
                entry = (
                    datetime.now(timezone.utc).strftime("%d %b %H:%M UTC")
                    + " · "
                    + name
                    + " · "
                    + event
                    + (" · " + note if note else "")
                )
                a["log"].append(entry)
                notify(
                    audience(STAFF) + a["followers"],
                    "#" + str(a["id"]) + " · " + entry,
                    "reports",
                )
        elif k == "topics":
            if new:
                require(r != "admin")
                put(
                    dict(q=text(v["q"]), by=i, answers=[], hidden=False, flag=False),
                    True,
                )
                notify(audience(MENTORS), "New admissions question", "ask")
            elif r == "admin":
                require(a["flag"] or a["hidden"])
                require(False, "Use the moderation queue to provide a reason.", 422)
            elif v.get("flag") and not a["flag"]:
                a["flag"] = True
                notify(audience({"admin"}), "Flagged discussion", "admin")
            else:
                require(r != "applicant" and len(v["answers"]) == len(a["answers"]) + 1)
                a["answers"].append(dict(by=i, text=text(v["answers"][-1]["text"])))
                notify([a["by"]], "New reply to your question", "ask")
        elif k == "food":
            if r == "cafe":
                services.menu_write(db, u, d, ext, v, a)
            else:
                require(not new)
                services.require_independent_rating(ext, i, a)
                a["ratings"][str(i)] = num(v["ratings"][str(i)], 1, 5)
        elif k == "groups":
            community.group(u, arr, a, v, notify)
        elif k == "events":
            if new:
                require(r in HOSTS)
                group_index = num(v.get("groupIndex", -1), -1, len(d["groups"]) - 1)
                club = None
                if group_index >= 0:
                    club = d["groups"][group_index]
                    require(
                        "groups" not in scope["disabled"]
                        and not club["closed"]
                        and (r == "admin" or club["lead"] == i)
                    )
                when = day(v["day"])
                clock = text(v["time"], 5)
                require(
                    re.fullmatch("([01][0-9]|2[0-3]):[0-5][0-9]", clock),
                    "Invalid start time.",
                    422,
                )
                require(
                    num(v["need"]) <= num(v["cap"], 2),
                    "Supply goal exceeds seats.",
                    422,
                )
                put(
                    dict(
                        name=text(v["name"]),
                        host=i,
                        location=text(v["location"]),
                        club=club["name"] if club else name,
                        groupIndex=group_index,
                        day=when,
                        time=clock,
                        cap=num(v["cap"], 2),
                        need=num(v["need"]),
                        minutes=num(v.get("minutes", 0), 0, 720),
                        credits={},
                        bags=0,
                        done=False,
                        approved=r == "admin",
                        photo="",
                        joins=[],
                        attended=[],
                    )
                )
                if r != "admin":
                    notify(audience({"admin"}), "Please review an event", "events")
                elif club:
                    notify(
                        club["members"],
                        club["name"] + " · " + arr[-1]["name"],
                        "events",
                    )
            else:
                require(not a.get("cancelled"))
                owner = r == "admin" or (r == "organizer" and a.get("host") == i)
                if "action" in v:
                    community.event_change(db, u, arr, a, v, notify)
                elif not a["approved"]:
                    require(r == "admin")
                    a["approved"] = True
                    notify([a["host"]], "Event approved", "events")
                    if (
                        a.get("groupIndex", -1) >= 0
                        and "groups" not in scope["disabled"]
                    ):
                        club = d["groups"][a["groupIndex"]]
                        if not club["closed"]:
                            notify(
                                club["members"],
                                club["name"] + " · " + a["name"],
                                "events",
                            )
                elif a["done"]:
                    require(owner or i in a["joins"])
                    img = text(v["photo"], 420000)
                    require(
                        re.fullmatch(r"data:image/jpeg;base64,[a-zA-Z0-9+/]+=*", img)
                    )
                    a["photo"] = img
                elif v.get("bags") != a["bags"]:
                    community.event_change(db, u, arr, a, {"action": "pledge"}, notify)
                elif v.get("done"):
                    require(
                        owner
                        and (
                            not a["need"]
                            or (a["bags"] >= a["need"] and len(a["joins"]) >= 2)
                        )
                    )
                    if a.get("minutes"):
                        require(
                            a["attended"],
                            "Check in at least one volunteer before awarding hours.",
                            422,
                        )
                        a["credits"] = {
                            str(user): a["minutes"] for user in a["attended"]
                        }
                    a["done"] = True
                    notify(a["wait"], "Event closed · " + a["name"], "events")
                    a["wait"].clear()
                    notify(a["joins"], "Completed · " + a["name"], "events")
                elif v.get("attended") != a["attended"]:
                    require(owner)
                    member = num(v["attended"][-1])
                    require(member in a["joins"] and member not in a["attended"])
                    a["attended"].append(member)
                else:
                    community.event_change(
                        db, u, arr, a, {"action": "register"}, notify
                    )
        elif k == "bookings":
            if new:
                require(r == "student")
                to = num(v["to"])
                slot = text(v["slot"], 50)
                require(
                    str(to) not in ext["guides"]
                    and slot in ("Monday 2 pm", "Tuesday 1 pm", "Thursday 3 pm")
                    and to != i
                )
                require(to in services.directory(db, u))
                require(
                    db.execute(
                        "SELECT id FROM members WHERE enabled AND campus_id=%s AND id=%s AND role IN ('senior','alumni')",
                        (cid, to),
                    ).fetchone()
                )
                require(
                    not any(
                        x["slot"] == slot
                        and x["status"] in ("Requested", "Accepted")
                        and (x["to"] == to or x["by"] == i)
                        for x in arr
                    ),
                    "This slot is taken.",
                    409,
                )
                put(dict(by=i, to=to, slot=slot, status="Requested"))
                notify([to], "New session request", "help")
            else:
                require("goal" not in a)
                s = v["status"]
                require(
                    a["status"] in ("Requested", "Accepted")
                    and (
                        s == "Cancelled"
                        or (
                            i == a["to"]
                            and r in MENTORS
                            and (a["status"], s)
                            in [("Requested", "Accepted"), ("Accepted", "Completed")]
                        )
                    )
                )
                a["status"] = s
                notify([a["by"], a["to"]], "Session " + s, "help")
        elif k == "items":
            if new:
                obj = dict(
                    name=text(v["name"]),
                    owner=i,
                    where=text(v["where"]),
                    day=day(v["day"]),
                    lost=v["lost"] is True,
                    state=0,
                    claim=-1,
                    hint="",
                )
                for x in arr:
                    if (
                        x["owner"] != i
                        and x["state"] == 0
                        and x["lost"] != obj["lost"]
                        and x["where"] == obj["where"]
                        and abs(
                            (
                                date.fromisoformat(obj["day"])
                                - date.fromisoformat(x["day"])
                            ).days
                        )
                        <= 7
                        and set(x["name"].lower().split())
                        & set(obj["name"].lower().split())
                    ):
                        notify(
                            [i, x["owner"]],
                            "Possible match near " + x["where"],
                            "items",
                        )
                put(obj, True)
            else:
                other = a["claim"]
                if a["state"] == 0 and i != a["owner"]:
                    a.update(state=1, claim=i, hint=text(v["hint"]))
                elif a["state"] == 1 and i == a["owner"]:
                    if v["state"] == 0:
                        a.update(state=0, claim=-1, hint="")
                    else:
                        a["state"] = 2
                elif a["state"] == 2 and i == other:
                    a.update(state=3, hint="")
                else:
                    require(False)
                notify([a["owner"], other, i], "Item updated · " + a["name"], "items")
        elif k == "loans":
            community.loan(db, u, arr, a, v, notify, audience)
        else:
            require(False)
    except (TypeError, ValueError, KeyError, IndexError, AttributeError):
        raise HTTPException(422, "Invalid action data.")
    db.execute(
        "UPDATE campus_data SET version=version+1,body=%s,services=%s WHERE id=%s",
        (Jsonb(d), Jsonb(ext), cid),
    )
