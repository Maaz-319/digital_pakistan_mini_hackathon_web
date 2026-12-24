"""Server operator only. Bind an exact student domain once university IT approves it."""

import sys
from . import main, directory, university as uni


def bind(db, code, domain):
    code = code.strip().lower()
    entry = directory.CATALOG.get(code)
    if not entry or code == "pucit":
        raise ValueError(
            "Choose a directory code. Configure PUCIT through UNIVERSITY_DOMAINS."
        )
    domain = domain.strip().lower()
    if domain.endswith(".test") or len(domain) > 253 or domain.endswith(".invalid"):
        raise ValueError("Supply the institution-approved student domain.")
    host = entry["site"].split("/")[0]
    if domain not in (host, entry.get("student")) and not domain.endswith("." + host):
        raise ValueError(
            "Domain is outside this institution. Review the directory entry first."
        )
    if (
        host.endswith("gov.pk")
        or sum(a["site"] == host for a in directory.CATALOG.values()) > 1
    ):
        raise ValueError(
            "This listing has a shared or government website. Contact the operator for a manual identity review."
        )
    row = db.execute(
        "select id from campuses where directory_code=%s", (code,)
    ).fetchone()
    cid = uni.provision(
        db,
        entry["short"] or entry["name"][:60],
        entry["city"],
        [domain],
        main.campus.initial(),
        row["id"] if row else None,
        real=True,
    )
    db.execute("update campuses set directory_code=%s where id=%s", (code, cid))
    return cid


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(
            "Usage: python -m api.domain DIRECTORY_CODE APPROVED_STUDENT_DOMAIN"
        )
    main.init()
    try:
        with main.connect() as db:
            cid = bind(db, *sys.argv[1:])
        print("Student domain linked to campus", cid)
    except ValueError as e:
        raise SystemExit(str(e))
