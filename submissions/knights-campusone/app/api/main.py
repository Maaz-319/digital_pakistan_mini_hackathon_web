"""CampusOne. University workspaces share one deployment."""

import asyncio
from fastapi import WebSocket, WebSocketDisconnect
from starlette.concurrency import run_in_threadpool
from anyio.from_thread import run as run_async
from contextlib import asynccontextmanager, contextmanager
from pathlib import Path
from urllib.parse import urlsplit
from email.message import EmailMessage
import hashlib, hmac, secrets, os, smtplib, ssl, logging
import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from dotenv import load_dotenv
from email_validator import validate_email, EmailNotValidError
from fastapi import FastAPI, HTTPException, Request, Response, Depends
from fastapi.staticfiles import StaticFiles
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from . import humraah, access, campus, university as uni, directory, network, feed

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env", interpolate=False)
DSN = os.getenv("CAMPUS_DATABASE_URL", "")
ORIGIN = os.getenv("APP_ORIGIN", "http://127.0.0.1:8000").rstrip("/")
SECURE = ORIGIN.startswith("https://")
LOCAL = urlsplit(ORIGIN).hostname in ("localhost", "127.0.0.1")
DOMAINS = {
    s.strip().lower()
    for s in os.getenv("UNIVERSITY_DOMAINS", "students.example.test").split(",")
    if s.strip()
}
MODE = os.getenv("MAIL_MODE", "console")
SECRET = os.getenv("APP_SECRET", "").encode()
COOKIE = (
    "__Host-campus"
    if SECURE
    else ("campus_email" if MODE == "smtp" else "campus_local")
)
PH = PasswordHasher(time_cost=3, memory_cost=32768, parallelism=1)
DUMMY = PH.hash(secrets.token_urlsafe(32))


def check():
    if not DSN or len(SECRET) < 32:
        raise RuntimeError(
            "Set CAMPUS_DATABASE_URL and a random APP_SECRET via configure.py"
        )
    if (not DOMAINS and MODE != "smtp") or any(
        "@" in d
        or "*" in d
        or "." not in d
        or d in {"edu.pk", "edu", "com", "gmail.com", "outlook.com"}
        for d in DOMAINS
    ):
        raise RuntimeError("Configure exact university domains")
    if MODE not in ("console", "smtp", "mailpit"):
        raise RuntimeError("Invalid mail mode")
    if MODE == "smtp" and any(d.endswith(".test") for d in DOMAINS):
        raise RuntimeError("Set the verified university domains for real delivery")
    if MODE == "smtp" and os.getenv("SMTP_USER") and not os.getenv("SMTP_PASSWORD"):
        raise RuntimeError("Set SMTP_PASSWORD for SMTP authentication")
    if MODE == "smtp" and os.getenv("SMTP_SECURITY", "starttls") not in {
        "starttls",
        "ssl",
    }:
        raise RuntimeError("SMTP_SECURITY must be starttls or ssl")
    if MODE == "smtp" and not all(os.getenv(s) for s in ("SMTP_HOST", "SMTP_FROM")):
        raise RuntimeError("SMTP_HOST and SMTP_FROM are required")
    if not LOCAL and (
        MODE != "smtp" or not SECURE or any(d.endswith(".test") for d in DOMAINS)
    ):
        raise RuntimeError("Public deployment requires HTTPS, real domains and SMTP")


def connect():
    return psycopg.connect(DSN, row_factory=dict_row, connect_timeout=6)


def database():
    with connect() as db:
        yield db


def init():
    check()
    with connect() as db:
        db.execute((ROOT / "api/schema.sql").read_text(encoding="utf8"))
        db.execute(
            "INSERT INTO deployment_policy VALUES (1,%s) ON CONFLICT DO NOTHING",
            (MODE == "smtp",),
        )
        if db.execute(
            "SELECT real_delivery FROM deployment_policy WHERE id=1"
        ).fetchone()["real_delivery"] != (MODE == "smtp"):
            raise RuntimeError(
                "Use separate databases for local mail tests and real delivery. Check CAMPUS_DATABASE_URL."
            )
        uni.setup(db, DOMAINS, MODE == "smtp", campus.initial)
        access.setup(db)
        network.setup(db)
        humraah.setup(db)
        feed.setup(db)
        db.execute(
            "ALTER TABLE campus_data ADD COLUMN IF NOT EXISTS services jsonb NOT NULL DEFAULT '{}'"
        )


@asynccontextmanager
async def startup(app):
    init()
    yield


app = FastAPI(
    title="CampusOne",
    lifespan=startup,
    docs_url="/docs" if LOCAL else None,
    redoc_url=None,
)


@app.exception_handler(RequestValidationError)
async def invalid_input(request, exc):
    # Never echo passwords or verification codes back in validation errors.
    return JSONResponse({"detail": "Check the form fields and try again."}, 422)


def local_dev():
    return LOCAL and MODE == "mailpit" and os.getenv("CAMPUS_LOCAL_DEV") == "1"


def accepts_origin(origin):
    return origin == ORIGIN or (local_dev() and origin == "http://127.0.0.1:3000")


def accepts_host(host):
    return (
        not LOCAL
        or host in ("localhost", "127.0.0.1", "testserver")
        or (local_dev() and host == "app")
    )


@app.middleware("http")
async def safety(request, call_next):
    if not accepts_host(request.url.hostname):
        return JSONResponse({"detail": "Use the configured local host."}, 403)
    if request.method not in ("GET", "HEAD"):
        if (
            not accepts_origin(request.headers.get("origin"))
            or request.headers.get("x-campus") != "1"
            or request.headers.get("sec-fetch-site", "same-origin") != "same-origin"
        ):
            return JSONResponse(
                {"detail": "Open the configured app address and retry."}, 403
            )
        if int(request.headers.get("content-length", "0")) > 500000:
            return JSONResponse({"detail": "Request too large"}, 413)
    r = await call_next(request)
    r.headers["Cache-Control"] = (
        "no-store" if request.url.path.startswith("/api/") else "no-cache"
    )
    r.headers["X-Content-Type-Options"] = "nosniff"
    r.headers["X-Frame-Options"] = "DENY"
    r.headers["Referrer-Policy"] = "no-referrer"
    r.headers["Content-Security-Policy"] = (
        "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'"
    )
    return r


def fail(msg="Access denied", status=403):
    raise HTTPException(status, msg)


def digest(s):
    return hashlib.sha256(s.encode()).hexdigest()


def audit(db, user, event, target=None):
    db.execute(
        "INSERT INTO audit(actor,event,target) VALUES (%s,%s,%s)", (user, event, target)
    )


def limit(request, action, email="", cap=12):
    # Separate committed counters survive failed challenges and bad passwords.
    with connect() as db:
        for key, n in [
            (action + ":ip:" + request.client.host, cap * 10),
            (action + ":user:" + email, cap),
        ]:
            hits = db.execute(
                """INSERT INTO rate_limits VALUES (%s,now()+interval '10 minutes',1)
    ON CONFLICT(bucket) DO UPDATE SET
    hits=CASE WHEN rate_limits.until_at<=now() THEN 1 ELSE rate_limits.hits+1 END,
    until_at=CASE WHEN rate_limits.until_at<=now() THEN excluded.until_at ELSE rate_limits.until_at END RETURNING hits""",
                (digest(key),),
            ).fetchone()["hits"]
            if hits > n:
                fail("Too many attempts. Try again in 10 minutes.", 429)
        db.execute("DELETE FROM rate_limits WHERE until_at < now()")
        db.execute("DELETE FROM challenges WHERE expires < now()")
        db.execute("DELETE FROM sessions WHERE expires < now()")


def normalize(s):
    try:
        return validate_email(
            s.strip(),
            check_deliverability=False,
            allow_smtputf8=False,
            test_environment=LOCAL and MODE != "smtp",
        ).normalized.lower()
    except EmailNotValidError:
        fail("Enter a valid email address.", 422)


def send(email, code, purpose):
    msg = EmailMessage()
    msg["From"] = os.getenv("SMTP_FROM") or "CampusOne <no-reply@example.test>"
    msg["To"] = email
    msg["Subject"] = (
        "CampusOne | "
        + {
            "reset": "Reset password",
            "upgrade": "Verify university email",
            "student": "Student registration",
            "membership": "University membership request",
            "applicant": "Applicant registration",
        }[purpose]
    )
    msg.set_content(
        f"Your CampusOne code is {code}. It expires in 10 minutes. Never share it. If you did not request this, ignore this email."
    )
    if MODE == "console":
        print(f"LOCAL MAIL ONLY | {email} | {purpose} | {code}", flush=True)
        return
    if MODE == "mailpit":
        with smtplib.SMTP(
            os.getenv("MAILPIT_HOST", "127.0.0.1"), 1025, timeout=8
        ) as client:
            client.send_message(msg)
        return
    with mail_connection() as client:
        client.send_message(msg)


@contextmanager
def mail_connection():
    implicit = os.getenv("SMTP_SECURITY", "starttls") == "ssl"
    ctx = ssl.create_default_context()
    host = os.environ["SMTP_HOST"]
    port = int(os.getenv("SMTP_PORT") or ("465" if implicit else "587"))
    with (
        smtplib.SMTP_SSL(host, port, timeout=12, context=ctx)
        if implicit
        else smtplib.SMTP(host, port, timeout=12)
    ) as client:
        if not implicit:
            client.starttls(context=ctx)
        if os.getenv("SMTP_USER"):
            client.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
        yield client


def signature(email, kind, owner, code):
    return hmac.new(
        SECRET, f"{email}|{kind}|{owner}|{code}".encode(), "sha256"
    ).hexdigest()


def issue(db, email, kind, owner=0):
    code = f"{secrets.randbelow(100000000):08d}"
    db.execute(
        """INSERT INTO challenges VALUES (%s,%s,%s,%s,now()+interval '10 minutes',0)
 ON CONFLICT(email,purpose,owner) DO UPDATE SET digest=excluded.digest,expires=excluded.expires,tries=0""",
        (email, kind, owner, signature(email, kind, owner, code)),
    )
    try:
        send(email, code, kind)
    except Exception as e:
        logging.error("Mail transport failure %s", type(e).__name__)
        fail("Email delivery failed. Check mail configuration.", 503)


def consume(db, email, kind, code, owner=0):
    key = (email, kind, owner)
    row = db.execute(
        "SELECT digest FROM challenges WHERE email=%s AND purpose=%s AND owner=%s AND expires>now() AND tries<5 FOR UPDATE",
        key,
    ).fetchone()
    if not row or not hmac.compare_digest(
        row["digest"], signature(email, kind, owner, code)
    ):
        if row:
            db.execute(
                "UPDATE challenges SET tries=tries+1 WHERE email=%s AND purpose=%s AND owner=%s",
                key,
            )
            db.commit()
        fail("Invalid or expired code. Request a fresh one.", 400)
    db.execute("DELETE FROM challenges WHERE email=%s AND purpose=%s AND owner=%s", key)


PROFILE = """SELECT m.id,m.campus_id,m.display_name as name,m.role,m.enabled,a.email,
 (SELECT email FROM mailboxes WHERE member_id=m.id AND university) AS university
 FROM members m JOIN mailboxes a ON a.member_id=m.id AND a.is_primary """


def me(req: Request, db=Depends(database)):
    token = digest(req.cookies.get(COOKIE, ""))
    u = db.execute(
        PROFILE.replace("SELECT m.id", "SELECT s.workspace_role, m.id")
        + """ JOIN sessions s ON s.member_id=m.id WHERE s.digest=%s AND m.enabled AND s.expires>now()
 AND s.last_used>now()-interval '1 hour' FOR SHARE OF m""",
        (token,),
    ).fetchone()
    if not u:
        fail("Sign in again to continue.", 401)
    u["primary_role"] = u["role"]
    chosen = u.pop("workspace_role")
    u["access"] = access.mine(db, u["id"])
    if chosen:
        if chosen not in access.STAFF or not any(
            x["role"] == chosen and x["status"] == "Approved" for x in u["access"]
        ):
            fail("Access changed. Sign in again.", 401)
        u["role"] = chosen
    if req.method == "GET" and req.url.path == "/api/workspace":
        return u
    db.execute(
        "UPDATE sessions SET last_used=now() WHERE digest=%s AND last_used < now()-interval '1 minute'",
        (token,),
    )
    return u


def admin(u=Depends(me)):
    if u["role"] != "admin":
        fail()
    return u


def invalidate(db, uid):
    db.execute("DELETE FROM sessions WHERE member_id=%s", (uid,))
    db.execute(
        "DELETE FROM challenges WHERE owner=%s OR email IN (SELECT email FROM mailboxes WHERE member_id=%s)",
        (uid, uid),
    )


def new_session(db, uid, req, res):
    token = secrets.token_urlsafe(40)
    db.execute(
        "DELETE FROM sessions WHERE digest=%s", (digest(req.cookies.get(COOKIE, "")),)
    )
    db.execute(
        "INSERT INTO sessions(digest,member_id,expires) VALUES (%s,%s,now()+interval '12 hours')",
        (digest(token), uid),
    )
    res.set_cookie(
        COOKIE,
        token,
        httponly=True,
        secure=SECURE,
        samesite="lax",
        max_age=43200,
        path="/",
    )


def password(s):
    if not 12 <= len(s) <= 128 or len(s.strip()) < 12:
        fail("Use at least 12 characters for your password.", 422)
    return PH.hash(s)


def valid(stored, candidate):
    try:
        return PH.verify(stored, candidate)
    except VerifyMismatchError:
        return False


class Body(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Address(Body):
    email: str = Field(max_length=254)


class Start(Address):
    campus_id: int = Field(default=1, ge=1, le=2147483647)
    purpose: str = Field(pattern="^(applicant|student|membership|reset)$")


class Finish(Start):
    code: str = Field(pattern="^[0-9]{8}$")
    name: str = Field(default="", max_length=60)
    password: str = Field(max_length=128)


class Login(Address):
    password: str = Field(max_length=128)


class Change(Body):
    current: str = Field(max_length=128)
    password: str = Field(max_length=128)


class Proof(Address):
    code: str = Field(pattern="^[0-9]{8}$")


class Role(Body):
    role: str = Field(
        pattern="^(applicant|student|senior|alumni|facilities|cafe|organizer)$"
    )
    enabled: bool = Field(strict=True)


@app.get("/api/config")
def config(db=Depends(database)):
    return dict(domains=sorted(DOMAINS), mode=MODE, campuses=uni.listing(db))


@app.get("/api/directory")
def catalogue():
    return list(directory.CATALOG.values())


@app.get("/api/plans")
def plans(u=Depends(me), db=Depends(database)):
    return directory.plans(db, u)


@app.post("/api/plans")
def plan_change(b: directory.Plan, u=Depends(me), db=Depends(database)):
    return directory.save(db, u, b)


@app.get("/api/admin/storage")
def storage(u=Depends(admin), db=Depends(database)):
    return directory.status(db, u["campus_id"])


@app.get("/api/campus/banner/{cid}/{fid}")
def banner(cid: int, fid: int, db=Depends(database)):
    row = db.execute(
        "select image from campus_media m join campuses c on c.id=m.campus_id and c.banner=m.id where c.id=%s and m.id=%s and kind='banner'",
        (cid, fid),
    ).fetchone()
    if not row:
        fail("Missing banner", 404)
    return Response(bytes(row["image"]), media_type="image/jpeg")


@app.get("/api/evidence/{fid}")
def evidence(fid: int, u=Depends(me), db=Depends(database)):
    if u["role"] not in campus.STAFF | campus.STUDENTS:
        fail()
    row = db.execute(
        "select image from campus_media where campus_id=%s and id=%s and kind='evidence'",
        (u["campus_id"], fid),
    ).fetchone()
    if not row:
        fail("Missing evidence", 404)
    return Response(
        bytes(row["image"]),
        media_type="image/jpeg",
        headers={"Cache-Control": "private,no-store"},
    )


@app.post("/api/admin/campus")
def settings(b: uni.Settings, u=Depends(admin), db=Depends(database)):
    result = uni.update(db, u["campus_id"], b)
    audit(db, u["id"], "campus_settings")
    return result


@app.post("/api/auth/start")
def start(b: Start, request: Request, db=Depends(database)):
    email = normalize(b.email)
    limit(request, "mail", email, 5)
    if b.purpose != "reset" and not uni.profile(db, b.campus_id):
        fail("Unknown campus", 422)
    if b.purpose == "membership" and not uni.eligible_for_review(
        db, b.campus_id, email
    ):
        fail("Choose the matching campus or register as an applicant.", 422)
    if b.purpose == "student" and not uni.owns(db, b.campus_id, email):
        fail("Use an approved university email domain.", 422)
    row = db.execute(
        "SELECT member_id,is_primary FROM mailboxes WHERE email=%s", (email,)
    ).fetchone()
    if (b.purpose == "reset" and row and row["is_primary"]) or (
        b.purpose != "reset" and not row
    ):
        issue(db, email, b.purpose, 0 if b.purpose == "reset" else -b.campus_id)
    return {"ok": True}


@app.post("/api/auth/finish")
def finish(b: Finish, request: Request, response: Response, db=Depends(database)):
    email = normalize(b.email)
    limit(request, "verify", email)
    if b.purpose != "reset" and not uni.profile(db, b.campus_id):
        fail("Unknown campus", 422)
    if b.purpose == "membership" and not uni.eligible_for_review(
        db, b.campus_id, email
    ):
        fail("Choose the matching campus or register as an applicant.", 422)
    if b.purpose == "student" and not uni.owns(db, b.campus_id, email):
        fail()
    consume(db, email, b.purpose, b.code, 0 if b.purpose == "reset" else -b.campus_id)
    hashed = password(b.password)
    if b.purpose == "reset":
        uid = db.execute(
            "SELECT member_id FROM mailboxes WHERE email=%s AND is_primary", (email,)
        ).fetchone()["member_id"]
        db.execute("UPDATE members SET password_hash=%s WHERE id=%s", (hashed, uid))
        invalidate(db, uid)
        audit(db, uid, "password_reset")
        return {"ok": True}
    if len(b.name.strip()) < 2:
        fail("Enter your name.", 422)
    uid = db.execute(
        "INSERT INTO members(display_name,password_hash,role,campus_id) VALUES (%s,%s,%s,%s) RETURNING id",
        (
            b.name.strip(),
            hashed,
            "applicant" if b.purpose == "membership" else b.purpose,
            b.campus_id,
        ),
    ).fetchone()["id"]
    if not db.execute(
        "INSERT INTO mailboxes VALUES (%s,%s,true,%s,now()) ON CONFLICT DO NOTHING",
        (email, uid, b.purpose == "student"),
    ).rowcount:
        fail("Email already linked. Sign in instead.", 409)
    if b.purpose == "membership":
        access.submit(
            db,
            uid,
            "student",
            "University mailbox confirmed. Check enrolment before granting student access.",
        )
    audit(db, uid, "registered_" + b.purpose)
    new_session(db, uid, request, response)
    return {"ok": True}


@app.post("/api/auth/login")
def login(b: Login, request: Request, response: Response, db=Depends(database)):
    email = normalize(b.email)
    limit(request, "login", email, 10)
    row = db.execute(
        "SELECT m.* FROM members m JOIN mailboxes a ON m.id=a.member_id WHERE a.email=%s AND a.is_primary FOR SHARE OF m",
        (email,),
    ).fetchone()
    if (
        not valid(row["password_hash"] if row else DUMMY, b.password)
        or not row
        or not row["enabled"]
    ):
        fail("Incorrect credentials or inactive account.", 401)
    new_session(db, row["id"], request, response)
    audit(db, row["id"], "signed_in")
    return {"ok": True}


@app.get("/api/me")
def profile(u=Depends(me)):
    return u


@app.post("/api/auth/logout")
def logout(request: Request, response: Response, db=Depends(database)):
    db.execute(
        "DELETE FROM sessions WHERE digest=%s",
        (digest(request.cookies.get(COOKIE, "")),),
    )
    response.delete_cookie(
        COOKIE, path="/", secure=SECURE, httponly=True, samesite="lax"
    )
    return {"ok": True}


@app.post("/api/auth/change")
def change(b: Change, request: Request, u=Depends(me), db=Depends(database)):
    limit(request, "password", u["email"])
    if not valid(
        db.execute(
            "SELECT password_hash FROM members WHERE id=%s", (u["id"],)
        ).fetchone()["password_hash"],
        b.current,
    ):
        fail("Current password is incorrect.", 400)
    db.execute(
        "UPDATE members SET password_hash=%s WHERE id=%s",
        (password(b.password), u["id"]),
    )
    invalidate(db, u["id"])
    audit(db, u["id"], "password_changed")
    return {"ok": True}


@app.post("/api/auth/upgrade")
def upgrade(b: Address, request: Request, u=Depends(me), db=Depends(database)):
    if u["role"] != "applicant":
        fail()
    email = normalize(b.email)
    if not uni.owns(db, u["campus_id"], email) and not uni.eligible_for_review(
        db, u["campus_id"], email
    ):
        fail("Use an approved university address.", 422)
    limit(request, "mail", email, 5)
    if not db.execute(
        "SELECT 1 FROM mailboxes WHERE email=%s AND member_id<>%s", (email, u["id"])
    ).fetchone():
        issue(db, email, "upgrade", u["id"])
    return {"ok": True}


@app.post("/api/auth/confirm-university")
def promote(
    b: Proof, request: Request, response: Response, u=Depends(me), db=Depends(database)
):
    email = normalize(b.email)
    exact = uni.owns(db, u["campus_id"], email)
    if u["role"] != "applicant" or (
        not exact and not uni.eligible_for_review(db, u["campus_id"], email)
    ):
        fail()
    limit(request, "verify", email)
    consume(db, email, "upgrade", b.code, u["id"])
    if not exact:
        if email != u["email"]:
            if not db.execute(
                "INSERT INTO mailboxes VALUES(%s,%s,false,false,now()) ON CONFLICT DO NOTHING",
                (email, u["id"]),
            ).rowcount:
                bound = db.execute(
                    "SELECT 1 FROM mailboxes WHERE email=%s AND member_id=%s",
                    (email, u["id"]),
                ).fetchone()
                if not bound:
                    fail("This address is already linked.", 409)
        access.submit(
            db,
            u["id"],
            "student",
            "University mailbox confirmed. Check enrolment before granting student access.",
        )
        db.execute(
            "UPDATE access_requests SET student_email=%s WHERE member_id=%s AND role='student'",
            (email, u["id"]),
        )
        return {"ok": True, "pending": True}
    if u["university"] and u["university"] != email:
        fail("Use your previously linked mailbox.", 409)
    if email == u["email"] or email == u["university"]:
        db.execute(
            "UPDATE mailboxes SET university=true WHERE email=%s AND member_id=%s",
            (email, u["id"]),
        )
    elif not db.execute(
        "INSERT INTO mailboxes VALUES (%s,%s,false,true,now()) ON CONFLICT DO NOTHING",
        (email, u["id"]),
    ).rowcount:
        fail("Mailbox already linked.", 409)
    db.execute(
        "DELETE FROM access_requests WHERE member_id=%s AND role='student'", (u["id"],)
    )
    db.execute("UPDATE members SET role='student' WHERE id=%s", (u["id"],))
    invalidate(db, u["id"])
    new_session(db, u["id"], request, response)
    audit(db, u["id"], "university_verified")
    return {"ok": True}


@app.post("/api/auth/request-access")
def request_access(b: access.Request, u=Depends(me), db=Depends(database)):
    if u["primary_role"] == "admin" or b.role == u["primary_role"]:
        fail()
    access.submit(db, u["id"], b.role, b.reason)
    audit(db, u["id"], "requested_" + b.role)
    return {"ok": True}


@app.post("/api/auth/workspace")
def choose_workspace(
    b: access.Switch, request: Request, u=Depends(me), db=Depends(database)
):
    return access.activate(db, u, b.role, digest(request.cookies.get(COOKIE, "")))


@app.get("/api/admin/access")
def pending_access(u=Depends(admin), db=Depends(database)):
    return access.queue(db, u["campus_id"])


@app.post("/api/admin/access")
def review_access(b: access.Decision, u=Depends(admin), db=Depends(database)):
    return access.decide(db, u, b)


@app.get("/api/admin/users")
def users(u=Depends(admin), db=Depends(database)):
    return db.execute(
        PROFILE + " WHERE m.campus_id=%s ORDER BY m.id DESC", (u["campus_id"],)
    ).fetchall()


@app.post("/api/admin/users/{uid}")
def edit(uid: int, b: Role, u=Depends(admin), db=Depends(database)):
    if uid == u["id"]:
        fail()
    target = db.execute(
        PROFILE + " WHERE m.id=%s AND m.campus_id=%s FOR UPDATE OF m",
        (uid, u["campus_id"]),
    ).fetchone()
    if not target or target["role"] == "admin":
        fail()
    if b.role in ("student", "senior") and not target["university"]:
        fail("This role needs a verified university mailbox.", 422)
    db.execute(
        "UPDATE members SET role=%s,enabled=%s WHERE id=%s", (b.role, b.enabled, uid)
    )
    if not b.enabled or target["role"] != b.role:
        db.execute("DELETE FROM access_requests WHERE member_id=%s", (uid,))
    invalidate(db, uid)
    audit(
        db, u["id"], "role_" + b.role + ("_active" if b.enabled else "_disabled"), uid
    )
    return {"ok": True}


@app.get("/api/admin/audit")
def logs(u=Depends(admin), db=Depends(database)):
    return db.execute(
        "SELECT a.actor,a.event,a.target,a.at FROM audit a join members m on m.id=coalesce(a.actor,a.target) where m.campus_id=%s ORDER BY a.id DESC LIMIT 80",
        (u["campus_id"],),
    ).fetchall()


@app.get("/api/feed")
def feed_list(
    tab: str = "all",
    before: int = 0,
    post: int = 0,
    u=Depends(me),
    db=Depends(database),
):
    return feed.listing(db, u, tab, before, post)


@app.post("/api/feed")
def publish(b: feed.NewPost, request: Request, u=Depends(me), db=Depends(database)):
    limit(request, "post", str(u["id"]), 30)
    return feed.publish(db, u, b)


@app.get("/api/feed/comments/{post}")
def replies(post: int, before: int = 0, u=Depends(me), db=Depends(database)):
    return feed.comments(db, u, post, before)


@app.post("/api/feed/action")
def interact(b: feed.Action, request: Request, u=Depends(me), db=Depends(database)):
    limit(request, "activity", str(u["id"]), 160)
    return feed.change(db, u, b)


@app.get("/api/feed/alerts")
def alerts(u=Depends(me), db=Depends(database)):
    return feed.notifications(db, u)


@app.post("/api/feed/read")
def seen_alerts(b: feed.Read, u=Depends(me), db=Depends(database)):
    return feed.mark(db, u, b)


# Single-worker, content-free signals. The REST endpoint remains authoritative.
# Other workers and disconnected clients fall back to the normal thread poll.
signals: dict[tuple[int, int], set[asyncio.Event]] = {}


async def signal_thread(sender, target):
    for event in signals.get(tuple(sorted((sender, target))), ()):
        event.set()


def allowed_thread(token, peer):
    with connect() as db:
        u = db.execute(
            PROFILE
            + """ JOIN sessions s ON s.member_id=m.id WHERE s.digest=%s
          AND m.enabled AND s.expires>now() AND s.last_used>now()-interval '1 hour'""",
            (token,),
        ).fetchone()
        if not u:
            return None
        try:
            pair, link = network.pair(db, u, peer, False)
            return pair if link and link["accepted"] else None
        except HTTPException:
            return None


@app.websocket("/api/network/live/{peer}")
async def live_thread(ws: WebSocket, peer: int):
    if not accepts_origin(ws.headers.get("origin")) or not accepts_host(
        ws.url.hostname
    ):
        await ws.close(code=1008)
        return
    token = digest(ws.cookies.get(COOKIE, ""))
    key = await run_in_threadpool(allowed_thread, token, peer)
    if not key:
        await ws.close(code=1008)
        return
    await ws.accept()
    signal = asyncio.Event()
    signals.setdefault(key, set()).add(signal)
    disconnected = asyncio.create_task(ws.receive())
    try:
        while True:
            changed = asyncio.create_task(signal.wait())
            try:
                done, _ = await asyncio.wait(
                    (changed, disconnected),
                    timeout=45,
                    return_when=asyncio.FIRST_COMPLETED,
                )
                if disconnected in done:
                    return
                signal.clear()
                if await run_in_threadpool(allowed_thread, token, peer) != key:
                    await ws.close(code=1008)
                    return
                if changed in done:
                    await ws.send_text("refresh")
            finally:
                changed.cancel()
    except (WebSocketDisconnect, OSError):
        pass
    finally:
        disconnected.cancel()
        signals[key].discard(signal)
        if not signals[key]:
            del signals[key]


@app.get("/api/network")
def network_list(u=Depends(me), db=Depends(database)):
    return network.overview(db, u)


@app.post("/api/network/profile")
def profile_edit(b: network.Edit, u=Depends(me), db=Depends(database)):
    result = network.edit(db, u, b)
    audit(db, u["id"], "profile_saved")
    return result


@app.get("/api/network/portrait/{uid}/{fid}")
def portrait(uid: int, fid: int, u=Depends(me), db=Depends(database)):
    if not (0 < uid <= 2147483647 and 0 < fid <= 2147483647):
        fail("Missing photo", 404)
    return Response(network.portrait(db, u, uid, fid), media_type="image/jpeg")


@app.post("/api/network/connection")
def change_contact(
    b: network.Action, request: Request, u=Depends(me), db=Depends(database)
):
    if b.action == "request":
        limit(request, "contact", str(u["id"]), 25)
    network.act(db, u, b)
    return network.overview(db, u)


@app.get("/api/network/messages/{uid}")
def thread(uid: int, before: int = 0, u=Depends(me), db=Depends(database)):
    if not 0 <= before <= 9223372036854775807:
        fail("Invalid cursor", 422)
    return network.messages(db, u, uid, before=before)


@app.post("/api/network/messages")
def chat(b: network.Chat, request: Request, u=Depends(me), db=Depends(database)):
    if b.message:
        limit(request, "chat", str(u["id"]), 150)
    result = network.messages(db, u, b.target, b)
    if b.message or b.read_through:
        db.commit()
        run_async(signal_thread, u["id"], b.target)
    return result


@app.get("/api/auth/sessions")
def active_sessions(u=Depends(me), db=Depends(database)):
    return db.execute(
        "select count(*) as total from sessions where member_id=%s and expires>now() and last_used>now()-interval '1 hour'",
        (u["id"],),
    ).fetchone()


@app.post("/api/auth/end-others")
def close_sessions(request: Request, u=Depends(me), db=Depends(database)):
    db.execute(
        "delete from sessions where member_id=%s and digest<>%s",
        (u["id"], digest(request.cookies[COOKIE])),
    )
    audit(db, u["id"], "other_sessions_closed")
    return dict(total=1)


@app.get("/api/food/photo/{fid}")
def food_photo(fid: int, u=Depends(me), db=Depends(database)):
    from .services import media

    return Response(media(db, u, fid), media_type="image/jpeg")


@app.get("/api/humraah")
def listeners(u=Depends(me), db=Depends(database)):
    return humraah.overview(db, u)


@app.get("/api/humraah/{cid}")
def conversation(cid: int, u=Depends(me), db=Depends(database)):
    return humraah.history(db, u, cid)


@app.post("/api/humraah")
def support_action(
    b: humraah.Action, request: Request, u=Depends(me), db=Depends(database)
):
    if b.op in ("request", "send", "apply"):
        limit(request, "humraah_" + b.op, str(u["id"]), 120 if b.op == "send" else 12)
    humraah.act(db, u, b)
    if b.op in ("approve", "decline", "pause"):
        audit(
            db, u["id"], "listener_" + b.op, b.id if u["role"] == "admin" else u["id"]
        )
    return {"ok": True}


@app.get("/api/workspace")
def workspace(u=Depends(me), db=Depends(database)):
    return campus.view(db, u)


@app.post("/api/workspace")
def update(b: campus.Action, u=Depends(me), db=Depends(database)):
    campus.execute(db, u, b)
    audit(db, u["id"], "campus_" + b.module)
    return campus.view(db, u)


if (ROOT / "out/index.html").exists():
    app.mount("/", StaticFiles(directory=ROOT / "out", html=True))
