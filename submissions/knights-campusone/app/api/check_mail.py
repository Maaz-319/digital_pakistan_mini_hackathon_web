"""Authenticate the configured SMTP sender without sending any mail."""

from . import main


def check():
    if main.MODE != "smtp":
        raise SystemExit("Choose the separate email installation.")
    main.check()
    try:
        with main.mail_connection() as client:
            if client.noop()[0] != 250:
                raise RuntimeError("Invalid SMTP response")
    except Exception as e:
        raise SystemExit(
            "Sender check failed ("
            + type(e).__name__
            + "). Check SMTP host, credentials, TLS and network access."
        ) from None
    print("SMTP connection succeeded. No message was sent.")


if __name__ == "__main__":
    check()
