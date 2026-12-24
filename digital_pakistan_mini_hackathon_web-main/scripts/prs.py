"""Close or open the PRs in the event repo, and approve waiting checks. Run it from your own computer.

    python3 scripts/prs.py list              show all PRs
    python3 scripts/prs.py close all         close every open PR
    python3 scripts/prs.py close 3 7         close only PR 3 and PR 7
    python3 scripts/prs.py open all          open every closed PR again
    python3 scripts/prs.py open 3 7          open only PR 3 and PR 7 again
    python3 scripts/prs.py approve           let all waiting checks run

Options:
    --repo OWNER/REPO     which repo (not needed if you run it inside your copy of the repo)
    --message "text"      comment to leave on each PR
    --yes                 don't ask before making changes

Before closing, it saves the last commit of each PR in a file named saved-prs-....csv.
It never merges or deletes anything. Merged PRs are skipped.
`approve` skips PRs that change files in .github. Look at those yourself on GitHub.
You need Python 3 and the GitHub CLI, signed in with `gh auth login`.
On Windows, type `python` or `py` in place of `python3`.
"""
import argparse
import csv
import json
import subprocess
import sys
import time
from datetime import datetime, timedelta, timezone

PKT = timezone(timedelta(hours=5))
FIELDS = ["number", "title", "state", "createdAt", "headRefOid", "url"]
LIMIT = 1000
MAX_FILES = 3000  # GitHub does not list more files than this for one PR
CLOSED = ("Submissions are closed. We saved the last version of your project, and judges will mark that version: "
          "commit `{}`. A closed PR is normal. It does not mean you are rejected. Thank you!")


def gh(*args):
    try:
        return subprocess.run(["gh", *args], check=True, capture_output=True, text=True, encoding="utf-8").stdout
    except FileNotFoundError:
        sys.exit("GitHub CLI is not installed, or this window can't find it. See https://cli.github.com")


def get_prs(repo):
    try:
        prs = json.loads(gh("pr", "list", "--repo", repo, "--state", "all", "--limit", str(LIMIT), "--json", ",".join(FIELDS)))
    except subprocess.CalledProcessError as e:
        sys.exit(f"Could not read the PRs. Nothing was changed.\n{e.stderr.strip()}")
    if len(prs) >= LIMIT:
        sys.exit("Too many PRs to read safely. Nothing was changed.")
    return {p["number"]: p for p in sorted(prs, key=lambda p: p["number"])}


def pick(prs, which, want, verbose=True):
    """Returns the PRs to change. `want` is the state they must have now."""
    if which == ["all"]:
        return [p for p in prs.values() if p["state"] == want]
    chosen = []
    for n in dict.fromkeys(int(x) for x in which):
        if n not in prs:
            problem = "not found"
        elif prs[n]["state"] != want:
            problem = f"already {prs[n]['state'].lower()}"
        else:
            chosen.append(prs[n])
            continue
        if verbose:
            print(f"Skipping PR {n}: {problem}")
    return chosen


def show(prs):
    for p in prs:
        print(f"  {p['number']:>4}  {p['state'].lower():<7} {p['headRefOid'][:7]}  {p['title']}")


def save(prs):
    now = datetime.now(PKT)
    name = f"saved-prs-{now:%Y%m%d-%H%M%S-%f}.csv"
    with open(name, "x", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(FIELDS)
        w.writerows([p[k] for k in FIELDS] for p in prs)
    print(f"Saved {len(prs)} PRs at {now:%I:%M:%S %p} in {name}")


def why_skip(repo, number):
    """Returns why a PR's check must not be approved here, or None if it is fine."""
    out = gh("api", "--paginate", f"repos/{repo}/pulls/{number}/files?per_page=100",
             "--jq", ".[] | [.filename, .previous_filename // empty] | @json")
    files = [json.loads(line) for line in out.splitlines() if line]
    if len(files) >= MAX_FILES:
        return "it has too many files to check"
    if any(name.lower().startswith(".github/") for names in files for name in names):
        return "it changes files in .github"
    return None


def approve(repo, yes):
    prs = [p for p in get_prs(repo).values() if p["state"] == "OPEN"]
    try:
        out = gh("api", "--paginate", f"repos/{repo}/actions/runs?status=action_required&event=pull_request&per_page=100",
                 "--jq", ".workflow_runs[] | [.id, .head_sha] | @json")
        waiting = {}
        for line in out.splitlines():
            if line:
                run, sha = json.loads(line)
                waiting.setdefault(sha, []).append(str(run))
        # Only the newest commit of each open PR matters
        todo, skipped = [], {}
        for p in prs:
            if p["headRefOid"] in waiting:
                reason = why_skip(repo, p["number"])
                if reason:
                    skipped[p["headRefOid"]] = reason
                    print(f"Skipping PR {p['number']}: {reason}. Look at it on GitHub: {p['url']}")
                else:
                    todo.append(p)
    except subprocess.CalledProcessError as e:
        sys.exit(f"Could not read the waiting checks. Nothing was approved.\n{e.stderr.strip()}")
    # Two PRs can share a commit. If one is skipped, skip both
    todo = [p for p in todo if p["headRefOid"] not in skipped]
    if not todo:
        print("No checks to approve.")
        return 0
    print("\nChecks to approve:")
    show(todo)
    if not yes and input(f"\nApprove the checks of these {len(todo)} PRs in {repo}? Type yes: ").strip().lower() != "yes":
        print("Stopped. Nothing was approved.")
        return 0

    now = get_prs(repo)
    failed, done = [], set()
    for p in todo:
        n, sha = p["number"], p["headRefOid"]
        if now[n]["headRefOid"] != sha or now[n]["state"] != "OPEN":
            print(f"Skipping PR {n}: it changed just now. Run approve again.")
            continue
        if sha in done:
            continue
        done.add(sha)
        try:
            for run in waiting[sha]:
                gh("api", "--method", "POST", f"repos/{repo}/actions/runs/{run}/approve")
            print(f"Approved PR {n}: {p['title']}")
        except subprocess.CalledProcessError as e:
            print(f"Could not approve PR {n}: {e.stderr.strip()}")
            failed.append(str(n))
        time.sleep(1)
    if failed:
        print("\nNot approved: PR " + ", ".join(failed) + ". Run approve again.")
        return 1
    print("Done.")
    return 0


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("action", choices=["list", "close", "open", "approve"])
    a.add_argument("which", nargs="*", metavar="all | PR numbers")
    a.add_argument("--repo")
    a.add_argument("--message")
    a.add_argument("--yes", action="store_true")
    a = a.parse_args()
    which = [w.lstrip("#").lower() for w in a.which]
    if a.action == "list" and which:
        sys.exit("`list` shows every PR. Use it without numbers.")
    if a.action == "approve" and which:
        sys.exit("`approve` works on every waiting check. Use it without numbers. Nothing was approved.")
    if a.action not in ("list", "approve") and which != ["all"] and not (which and all(w.isascii() and w.isdigit() for w in which)):
        sys.exit(f"Write `{a.action} all`, or give PR numbers, like `{a.action} 3 7`. Nothing was changed.")

    repo = a.repo
    if not repo:
        try:
            repo = gh("repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner").strip()
        except subprocess.CalledProcessError:
            sys.exit("I don't know which repo to use. Add --repo OWNER/REPO")
    if a.action == "approve":
        print(f"Repo: {repo}")
        return approve(repo, a.yes)
    prs = get_prs(repo)
    print(f"Repo: {repo}")

    if a.action == "list":
        show(prs.values())
        print(f"{sum(p['state'] == 'OPEN' for p in prs.values())} open, {len(prs)} in total")
        return 0

    closing = a.action == "close"
    want = "OPEN" if closing else "CLOSED"
    todo = pick(prs, which, want)
    if not todo:
        print("Nothing to do.")
        return 0
    print(f"\nPRs to {a.action}:")
    show(todo)
    if not a.yes:
        if input(f"\n{a.action.capitalize()} these {len(todo)} PRs in {repo}? Type yes: ").strip().lower() != "yes":
            print("Stopped. Nothing was changed.")
            return 0

    if closing:
        # Read again, so we save the newest commits at the moment you typed yes
        todo = pick(get_prs(repo), which, want, verbose=False)
        save(todo)
    message = a.message or (CLOSED if closing and which == ["all"] else None)
    failed = []
    for p in todo:
        n = str(p["number"])
        args = ["pr", "close" if closing else "reopen", n, "--repo", repo]
        if message:
            args += ["--comment", message.replace("{}", p["headRefOid"])]
        try:
            gh(*args)
            print(f"{'Closed' if closing else 'Opened'} PR {n}: {p['title']}")
        except subprocess.CalledProcessError as e:
            print(f"Could not {a.action} PR {n}: {e.stderr.strip()}")
            failed.append(n)
        time.sleep(1)

    if closing and which == ["all"]:
        done = {p["number"] for p in todo}
        new = [str(p["number"]) for p in get_prs(repo).values() if p["state"] == "OPEN" and p["number"] not in done]
        if new:
            print("\nNew PRs came in while closing. They were not saved. To close them: close " + " ".join(new))
    if failed:
        print(f"\nTry these again: {a.action} " + " ".join(failed))
        return 1
    print("Done.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
