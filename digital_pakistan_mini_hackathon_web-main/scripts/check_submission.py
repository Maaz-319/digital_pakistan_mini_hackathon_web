"""Checks that a submission has the right files. Gives no marks and never runs team code.

Usage: python3 check_submission.py <repo folder> <file with changed paths, NUL separated>
"""
import os
import re
import subprocess
import sys
from pathlib import Path

import yaml

FOLDER = re.compile(r"[a-z0-9]+(-[a-z0-9]+)+")
README_PARTS = ["Quaid's principle", "The problem", "Our solution", "Who benefits", "How to test it", "Credits"]
MAX_MB = 50


def slug(name):
    """The Coders -> the-coders"""
    name = re.sub(r"['\u2019]", "", name.lower())
    return re.sub(r"[^a-z0-9]+", "-", name).strip("-")


def nested_git(root, name):
    """Folders that have their own Git inside. Git saves only a pointer to them, not their files."""
    out = subprocess.run(["git", "-C", str(root), "ls-files", "-s", "-z", "--", f"submissions/{name}"],
                         check=True, capture_output=True).stdout.decode("utf-8", "replace")
    return [line.split("\t", 1)[1] for line in out.split("\0") if line.startswith("160000 ")]


def check(root, changed):
    errors, warnings = [], []
    folders, outside = set(), []
    for path in changed:
        parts = path.split("/")
        if len(parts) > 2 and parts[0] == "submissions" and parts[1] != "_template":
            folders.add(parts[1])
        else:
            outside.append(path)
    if outside:
        errors.append("You changed files outside your folder. Undo these: " + ", ".join(outside[:5]))
    if len(folders) != 1:
        errors.append("Your PR must have exactly one team folder inside `submissions`. Found: "
                      + (", ".join(sorted(folders)) or "none"))
        return errors, warnings
    name = folders.pop()
    if not FOLDER.fullmatch(name):
        errors.append(f"Folder name `{name}` is not right. Use your team name and project name in small letters, with hyphens, like `coders-green-lahore`.")
    folder = root / "submissions" / name

    size = 0
    for here, dirs, files in os.walk(folder):
        if "node_modules" in dirs:
            errors.append("`node_modules` is included. Remove it from Git.")
            dirs.remove("node_modules")
        for f in files:
            p = Path(here) / f
            if p.is_symlink():
                errors.append(f"`{f}` is a symbolic link. Use a normal file.")
                continue
            size += p.stat().st_size
            if f == ".env" or (f.startswith(".env.") and f != ".env.example"):
                errors.append(f"`{f}` is included. Remove it, and change any password or key that was in it.")
    if size > MAX_MB * 1024 * 1024:
        errors.append(f"Your folder is {size // 1048576} MB. Keep it under {MAX_MB} MB.")

    nested = nested_git(root, name)
    for path in nested:
        errors.append(f"The folder `{path}` has its own Git inside, so your code was not uploaded. "
                      f"Delete the hidden `.git` folder inside `{path}`. Then, in the main folder of the repo, run "
                      f"`git rm --cached \"{path}\"` and `git add \"{path}\"`, commit and push.")

    app = folder / "app"
    if f"submissions/{name}/app" in nested:
        pass  # already reported above
    elif not app.is_dir() or not any(p.name != "PUT-YOUR-CODE-HERE.txt" for p in app.iterdir()):
        errors.append("The `app` folder is empty. Put your code there.")

    readme = folder / "README.md"
    if not readme.is_file() or readme.is_symlink():
        errors.append("`README.md` is missing.")
    else:
        text = readme.read_text(encoding="utf-8", errors="replace").replace("\u2019", "'")
        missing = [p for p in README_PARTS if p.lower() not in text.lower()]
        if missing:
            errors.append("`README.md` is missing these parts: " + ", ".join(missing))
        if "WRITE HERE" in text:
            errors.append("`README.md` still says WRITE HERE. Fill in every part.")

    info = folder / "submission.yml"
    if not info.is_file() or info.is_symlink():
        errors.append("`submission.yml` is missing.")
        return errors, warnings
    try:
        data = yaml.safe_load(info.read_text(encoding="utf-8", errors="replace"))
    except yaml.YAMLError as e:
        mark = getattr(e, "problem_mark", None)
        where = f" near line {mark.line + 1}" if mark else ""
        errors.append(f"`submission.yml` has a typing mistake{where}. If a line has a colon in the text, put the text in quotes.")
        return errors, warnings
    if not isinstance(data, dict):
        errors.append("`submission.yml` is empty or not in the right format.")
        return errors, warnings

    for key in ("team_name", "principle", "ai_tools"):
        value = str(data.get(key) or "").strip()
        if not value or "WRITE" in value:
            errors.append(f"`{key}` in `submission.yml` is not filled in.")
    team = str(data.get("team_name") or "")
    if team and "WRITE" not in team:
        start = slug(team)
        if not start:
            errors.append("Write `team_name` in English letters or numbers.")
        elif not name.startswith(start + "-"):
            errors.append(f"Your folder name must start with your team name. For this team name, use `{start}-your-project`.")
    if type(data.get("problem")) is not int or not 1 <= data["problem"] <= 8:
        errors.append("`problem` must be a number from 1 to 8.")
    live = str(data.get("live_url") or "").strip()
    if not live:
        warnings.append("You have no live link. That is okay, but make sure your README explains how to run your project.")
    elif not re.fullmatch(r"https://[^\s/]+\.[^\s]+", live):
        errors.append("`live_url` must be a full link that starts with https://. If you have no live link, leave it empty.")
    features = data.get("features")
    if not isinstance(features, list) or not features or any(not f or "WRITE HERE" in str(f) for f in features):
        errors.append("Fill in the `features` list. Delete any line you do not need.")
    elif len(features) < 4:
        warnings.append("You listed fewer than 4 features. That is okay, but 4 to 7 is best. Only list features that work.")
    return errors, warnings


def main():
    changed = [p for p in Path(sys.argv[2]).read_bytes().decode("utf-8", "replace").split("\0") if p]
    errors, warnings = check(Path(sys.argv[1]), changed)
    lines = ["## Please fix these" if errors else "## All good! Your files are in order."]
    lines += [f"- {e}" for e in errors]
    if warnings:
        lines += ["", "## Good to know"] + [f"- {w}" for w in warnings]
    report = "\n".join(lines)
    print(report)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write(report + "\n")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
