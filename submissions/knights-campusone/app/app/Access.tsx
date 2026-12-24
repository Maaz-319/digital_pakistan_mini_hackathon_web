"use client";
import React, { useState, useEffect, FormEvent } from "react";
import {
  GraduationCap,
  ShieldCheck,
  Mail,
  ArrowLeft,
  UserRound,
  LockKeyhole,
} from "lucide-react";
import { call, read, Snapshot, Account } from "./store";
import { Workspaces, roleName } from "./Workspaces";
import { people } from "./data";
import Dashboard from "./Dashboard";
import { Card, Modal, useApp } from "./ui";

import { Info, campusArt } from "./Campus";
import { DomainHelp, SchoolChoice, Entry } from "./Directory";
const empty: Info = { directory: [], domains: [], mode: "", campuses: [] };
function Help({ info }: { info: Info }) {
  return info.mode === "console" ? (
    <div className="notice">Your code is in the local server terminal.</div>
  ) : info.mode === "mailpit" ? (
    <div className="notice">
      Your code is in the local inbox.{" "}
      <a
        className="actionButton"
        href="http://127.0.0.1:8025"
        rel="noreferrer"
        target="_blank"
      >
        Open Mailpit ↗
      </a>
    </div>
  ) : null;
}
export default function Access() {
  const [info, set] = useState(empty),
    [data, session] = useState<Snapshot | null>(null),
    [loading, wait] = useState(true),
    [err, error] = useState("");
  const [mode, select] = useState("login"),
    [email, address] = useState(""),
    [sent, verify] = useState(false),
    [busy, lock] = useState(false),
    [msg, notice] = useState("");
  const [cid, chooseCampus] = useState(1);
  const selected = info.campuses.find((c) => c.id === cid);
  const domains = selected?.domains ?? info.domains;
  function choose(m: string) {
    select(m);
    error("");
    verify(false);
    notice("");
  }
  async function refresh() {
    try {
      const [c, entries] = await Promise.all([
        call<Info>("config"),
        call<Entry[]>("directory"),
      ]);
      c.directory = entries;
      const panel = new URLSearchParams(location.search).get("panel") || "";
      if (
        c.mode === "mailpit" &&
        [
          "student",
          "admin",
          "applicant",
          "senior",
          "alumni",
          "facilities",
          "organizer",
          "cafe",
          "peer",
          "teacher",
        ].includes(panel)
      )
        address(panel + "@roles.pucit.test");
      const code = new URLSearchParams(location.search).get("campus");
      const linked = c.campuses.find((x) => code && x.directory_code === code);
      if (linked) chooseCampus(linked.id);
      set(c);
      const me = await call<Account>("me").catch(() => null);
      if (me) session(await read());
    } catch (e) {
      error((e as Error).message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    refresh();
    const clear = () => {
      people.length = 0;
      session(null);
      choose("login");
      notice("Your session ended. Please sign in again.");
    };
    window.addEventListener("signedout", clear);
    return () => window.removeEventListener("signedout", clear);
  }, []);
  if (loading) return <div className="loading">Opening CampusOne…</div>;
  if (data) return <Dashboard initial={data} info={info} />;
  const login = mode === "login",
    reset = mode === "reset",
    student = mode === "student";
  const domain = email.toLowerCase().trim().split("@")[1] || "";
  const root = selected?.review_root;
  const manual =
    student &&
    !domains.includes(domain) &&
    !!root &&
    (domain === root || domain.endsWith("." + root));
  const purpose = manual ? "membership" : mode;
  const match =
    student &&
    domain &&
    info.campuses.find((c) => c.id !== cid && c.domains.includes(domain));
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password") || "");
    lock(true);
    error("");
    notice("");
    try {
      if (login) {
        await call("auth/login", { email, password });
        session(await read());
      } else if (!sent) {
        await call("auth/start", { email, campus_id: cid, purpose });
        verify(true);
      } else {
        if (password !== form.get("confirm"))
          throw Error("Passwords must match.");
        await call("auth/finish", {
          campus_id: cid,
          purpose,
          code: form.get("code"),
          email,
          name: form.get("name") || "",
          password,
        });
        if (reset) {
          choose("login");
          notice("Password updated. Sign in with your new password.");
        } else session(await read());
      }
    } catch (e) {
      error((e as Error).message);
    } finally {
      lock(false);
    }
  }
  return (
    <div className="app access" data-theme={selected?.theme}>
      <section
        className="welcome"
        style={
          selected
            ? campusArt(
                login || reset
                  ? { ...selected, banner: null, directory_code: "" }
                  : selected,
                true,
              )
            : undefined
        }
      >
        <div className="brand">
          <span className="logo">
            <GraduationCap />
          </span>
          CampusOne
        </div>
        <div>
          <div className="eyebrow">
            {login || reset
              ? "University services"
              : selected?.name + " · " + selected?.city}
          </div>
          <h1>
            {login || reset
              ? "Life on campus,"
              : info.directory.find((a) => a.code === selected?.directory_code)
                  ?.short || selected?.name}
            <br />
            {login || reset ? "in one place." : "CampusOne"}
          </h1>
          <p>
            Ask a senior, find a study group or follow a repair in your
            classroom.
          </p>
        </div>
      </section>
      <section className="entryform">
        <div className="stack">
          <div className="tabs">
            {[
              ["login", "Sign in"],
              ["student", "Student"],
              ["applicant", "Applicant"],
            ].map(([k, label]) => (
              <button
                key={k}
                disabled={busy}
                aria-pressed={mode === k}
                onClick={() => choose(k)}
              >
                {label}
              </button>
            ))}
          </div>
          <div>
            <h1>
              {login
                ? "Welcome back"
                : sent
                  ? "Enter your code"
                  : reset
                    ? "Reset password"
                    : student
                      ? "Join your campus"
                      : "Explore universities"}
            </h1>
            <p>
              {login
                ? "Sign in with your registered email."
                : sent
                  ? (info.mode === "smtp"
                      ? "If eligible, a code was sent to "
                      : "Use the local verification code for ") +
                    email +
                    ". It expires in 10 minutes."
                  : reset
                    ? "Enter your registered email to receive a reset code."
                    : student
                      ? "Choose your institution and enter your university email."
                      : "Register with a personal email. You can verify campus membership after admission."}
            </p>
          </div>
          {sent && <Help info={info} />}
          {err && (
            <div className="notice error" role="alert">
              {err}
            </div>
          )}
          {msg && (
            <div className="notice" role="status">
              {msg}
            </div>
          )}
          <form key={mode + String(sent)} className="stack" onSubmit={submit}>
            {!login && !reset && !sent && (
              <SchoolChoice
                info={info}
                cid={cid}
                onPick={(id) => {
                  chooseCampus(id);
                  error("");
                  address("");
                }}
              />
            )}
            {!sent ? (
              <label>
                {student ? "University email" : "Email address"}
                <input
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => address(e.target.value)}
                  placeholder={
                    student
                      ? domains.some((x) => !x.endsWith(".test"))
                        ? "name@" + domains.find((x) => !x.endsWith(".test"))
                        : "Your university email"
                      : "Your email address"
                  }
                />
                {student && (
                  <DomainHelp
                    domains={domains}
                    mode={info.mode}
                    entry={info.directory.find(
                      (a) => a.code === selected?.directory_code,
                    )}
                  />
                )}
              </label>
            ) : (
              <>
                <Code />
                {!reset && (
                  <label>
                    Full name
                    <input
                      name="name"
                      required
                      minLength={2}
                      maxLength={60}
                      autoComplete="name"
                    />
                  </label>
                )}
              </>
            )}
            {(login || sent) && (
              <label>
                {login ? "Password" : "Choose a password"}
                <input
                  type="password"
                  name="password"
                  autoComplete={login ? "current-password" : "new-password"}
                  required
                  minLength={login ? 1 : 12}
                  maxLength={128}
                />
                {!login && <small>Use at least 12 characters.</small>}
              </label>
            )}
            {sent && (
              <label>
                Confirm password
                <input
                  name="confirm"
                  required
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                />
              </label>
            )}
            {!sent && match && (
              <button
                type="button"
                className="notice"
                onClick={() => {
                  chooseCampus(match.id);
                  error("");
                }}
              >
                This address belongs to {match.name}. Select this campus
              </button>
            )}
            {manual && (
              <small>
                After email verification, your campus office will review your
                student membership. You can use applicant services while
                waiting.
              </small>
            )}
            <button className="primary" disabled={busy || !info.mode}>
              {login ? <LockKeyhole /> : sent ? <ShieldCheck /> : <Mail />}
              {busy
                ? "Please wait…"
                : login
                  ? "Sign in"
                  : sent
                    ? reset
                      ? "Reset password"
                      : "Verify and create account"
                    : "Send verification code"}
            </button>
          </form>
          {login ? (
            <div className="row">
              <button className="actionButton" onClick={() => choose("reset")}>
                Forgot password?
              </button>
              <button
                className="actionButton"
                onClick={() => choose("applicant")}
              >
                Create account
              </button>
            </div>
          ) : (
            <div className="row">
              <button
                className="actionButton"
                disabled={busy}
                onClick={() => choose(sent ? mode : "login")}
              >
                <ArrowLeft />
                {sent ? "Change email" : "Sign in"}
              </button>
              {sent && (
                <button
                  disabled={busy}
                  className="actionButton"
                  onClick={async () => {
                    lock(true);
                    try {
                      await call("auth/start", {
                        email,
                        campus_id: cid,
                        purpose,
                      });
                      error("");
                      notice(
                        "Use the newest code. Existing accounts can sign in or reset their password.",
                      );
                    } catch (e) {
                      error((e as Error).message);
                    } finally {
                      lock(false);
                    }
                  }}
                >
                  Resend code
                </button>
              )}
            </div>
          )}
          {login && (
            <details className="accessGuide">
              <summary>Staff, café and alumni access</summary>
              <p>
                Use your existing login. For a café, facilities or event role,
                open My account → Request staff access. If you are new, create
                an applicant account at your university first.
              </p>
              <p>
                Approved graduates can sign in here. Students can request
                graduate membership in Explore.
              </p>
            </details>
          )}
          {!info.mode && (
            <button className="outline" onClick={() => location.reload()}>
              Reconnect
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
function Code() {
  return (
    <label>
      Eight digit code
      <input
        name="code"
        required
        inputMode="numeric"
        pattern="[0-9]{8}"
        maxLength={8}
        autoComplete="one-time-code"
      />
    </label>
  );
}
export function Profile({
  onProfile,
  account: a,
  info,
}: {
  account: Account;
  onProfile?: () => void;
  info: Info;
}) {
  const [sessions, total] = useState<number | null>(null);
  useEffect(() => {
    call<{ total: number }>("auth/sessions")
      .then((s) => total(s.total))
      .catch(() => total(null));
  }, []);
  const [screen, show] = useState("main"),
    [email, address] = useState(""),
    [err, error] = useState(""),
    [busy, lock] = useState(false);
  async function action(path: string, body: any) {
    lock(true);
    error("");
    try {
      await call("auth/" + path, body);
      if (path === "upgrade") show("code");
      else location.reload();
    } catch (e) {
      error((e as Error).message);
    } finally {
      lock(false);
    }
  }
  return (
    <Modal title="My account">
      <div>
        <h2>{a.name}</h2>
        <p>{a.email}</p>
        <small>{roleName(a.role)}</small>
        {a.university && <small>University address · {a.university}</small>}
      </div>
      {err && (
        <p role="alert" className="notice error">
          {err}
        </p>
      )}
      {screen === "main" ? (
        <>
          <Workspaces account={a} />
          {onProfile && (
            <button className="primary" onClick={onProfile}>
              View my profile
            </button>
          )}
          {sessions !== null && (
            <small>
              {sessions} active {sessions === 1 ? "session" : "sessions"}{" "}
              including this device
            </small>
          )}
          {sessions !== null && sessions > 1 && (
            <button
              className="outline"
              disabled={busy}
              onClick={() => action("end-others", {})}
            >
              Sign out other sessions
            </button>
          )}
          {a.role === "applicant" &&
            !a.access.some(
              (x) => x.role === "student" && x.status === "Pending",
            ) && (
              <button className="primary" onClick={() => show("link")}>
                Verify university email
              </button>
            )}
          <button className="outline" onClick={() => show("password")}>
            Change password
          </button>
          <button
            className="primary"
            disabled={busy}
            onClick={() => action("logout", {})}
          >
            Sign out
          </button>
          <details className="accessGuide">
            <summary>About CampusOne</summary>
            <p>Campus photography, authors and licences</p>
            <a
              className="actionButton"
              href="/campuses/credits.html"
              target="_blank"
              rel="noopener noreferrer"
            >
              Photo credits ↗
            </a>
          </details>
        </>
      ) : (
        <>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              let f = Object.fromEntries(new FormData(e.currentTarget));
              if (screen === "password") {
                if (f.password !== f.confirm)
                  return error("Passwords do not match.");
                action("change", { current: f.current, password: f.password });
              } else if (screen === "code")
                action("confirm-university", { email, code: f.code });
              else action("upgrade", { email });
            }}
          >
            {screen === "password" ? (
              <>
                <label>
                  Current password
                  <input
                    type="password"
                    autoComplete="current-password"
                    required
                    name="current"
                  />
                </label>
                <label>
                  New password
                  <input
                    name="password"
                    minLength={12}
                    maxLength={128}
                    required
                    type="password"
                    autoComplete="new-password"
                  />
                </label>
                <label>
                  Confirm password
                  <input
                    name="confirm"
                    required
                    type="password"
                    autoComplete="new-password"
                  />
                </label>
                <small>This signs you out on all devices.</small>
              </>
            ) : screen === "code" ? (
              <>
                <p>
                  Enter the code for {email}. Your login email stays the same.
                </p>
                <Help info={info} />
                <Code />
              </>
            ) : (
              <label>
                University email
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => address(e.target.value)}
                />
                <DomainHelp
                  domains={
                    info.campuses.find((c) => c.id === a.campus_id)?.domains ||
                    []
                  }
                  mode={info.mode}
                  entry={info.directory.find(
                    (x) =>
                      x.code ===
                      info.campuses.find((c) => c.id === a.campus_id)
                        ?.directory_code,
                  )}
                />
              </label>
            )}
            <button disabled={busy} className="primary">
              {screen === "password"
                ? "Save password"
                : screen === "code"
                  ? "Verify membership"
                  : "Send code"}
            </button>
          </form>
          {screen === "code" && (
            <button
              className="outline"
              disabled={busy}
              onClick={() => action("upgrade", { email })}
            >
              Resend code
            </button>
          )}
          <button
            className="actionButton"
            onClick={() => {
              show("main");
              error("");
            }}
          >
            Back
          </button>
        </>
      )}
    </Modal>
  );
}
export function Members() {
  const { refresh } = useApp();
  const [members, set] = useState<Account[]>([]),
    [msg, alert] = useState(""),
    [q, query] = useState(""),
    [busy, lock] = useState(false);
  const load = () =>
    call<Account[]>("admin/users")
      .then(set)
      .catch((e) => alert(e.message));
  useEffect(() => {
    load();
  }, []);
  return (
    <Card
      title="Account permissions"
      extra={
        <button className="actionButton" onClick={load}>
          Refresh
        </button>
      }
    >
      <p>
        Changing the primary role or disabling an account clears extra
        workspaces and signs the member out. Use Workspace requests above to add
        access instead.
      </p>
      <input
        type="search"
        placeholder="Find a name or email"
        aria-label="Search accounts"
        value={q}
        onChange={(e) => query(e.target.value)}
      />
      {msg && (
        <div role="status" className="notice">
          {msg}
        </div>
      )}
      {members
        .filter((a) =>
          (a.name + " " + a.email).toLowerCase().includes(q.toLowerCase()),
        )
        .map((a) => (
          <form
            className="entry stack"
            key={a.id + a.role + String(a.enabled)}
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              lock(true);
              try {
                await call("admin/users/" + a.id, {
                  role: f.get("role"),
                  enabled: f.get("enabled") === "yes",
                });
                alert("Saved access for " + a.name);
                await refresh();
                await load();
              } catch (e) {
                alert((e as Error).message);
              } finally {
                lock(false);
              }
            }}
          >
            <div>
              <b>
                {a.name} · {roleName(a.role)}
              </b>
              <small>
                {a.email} · {a.university || "Personal email only"}
              </small>
            </div>
            {a.role !== "admin" && (
              <div className="flex">
                <select
                  aria-label={"Role for " + a.name}
                  className="grow"
                  name="role"
                  defaultValue={a.role}
                >
                  {[
                    "student",
                    "applicant",
                    "senior",
                    "alumni",
                    "organizer",
                    "facilities",
                    "cafe",
                  ].map((r) => (
                    <option
                      key={r}
                      value={r}
                      disabled={
                        !a.university && ["student", "senior"].includes(r)
                      }
                    >
                      {roleName(r)}
                    </option>
                  ))}
                </select>
                <label className="task">
                  <input
                    type="checkbox"
                    name="enabled"
                    value="yes"
                    defaultChecked={a.enabled}
                  />
                  Active
                </label>
                <button disabled={busy} className="outline">
                  Save access
                </button>
              </div>
            )}
          </form>
        ))}
    </Card>
  );
}
