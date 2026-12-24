"""Create a private, local configuration. Never overwrite an existing .env."""

from pathlib import Path
from getpass import getpass
import os, secrets, sys

root = Path(__file__).resolve().parent
path = root / ".env"
if path.exists():
    raise SystemExit("Keeping existing .env")
text = (root / ".env.example").read_text(encoding="utf8")
if "--native" in sys.argv:
    url = getpass("PostgreSQL connection URL (hidden) > ").strip()
    if not url.startswith(("postgresql://", "postgres://")) or any(
        x in url for x in "\n\r'"
    ):
        raise SystemExit(
            "Enter a valid PostgreSQL URL with percent encoded credentials."
        )
    text = (
        text.replace("MAIL_MODE=mailpit", "MAIL_MODE=console")
        + f"CAMPUS_DATABASE_URL='{url}'\n"
    )
with os.fdopen(
    os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w", encoding="utf8"
) as f:
    f.write(
        text
        + "APP_SECRET="
        + secrets.token_hex(40)
        + "\nDB_PASSWORD="
        + secrets.token_hex(24)
        + "\n"
    )
print("Created .env. Keep this file private.")
