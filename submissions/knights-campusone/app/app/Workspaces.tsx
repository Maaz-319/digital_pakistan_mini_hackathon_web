import React, { useState, useEffect } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  Coffee,
  Wrench,
  CalendarDays,
  Check,
} from "lucide-react";
import { Card, Empty, useApp } from "./ui";
import { call, Account } from "./store";

const names: Record<string, string> = {
  admin: "Campus administrator",
  applicant: "Applicant",
  student: "Student",
  senior: "Senior mentor",
  alumni: "Alumni",
  organizer: "Event organizer",
  facilities: "Facilities staff",
  cafe: "Café manager",
};
export const roleName = (role: string) => names[role] || role;
const staff = ["cafe", "organizer", "facilities"];
const icons = { cafe: Coffee, organizer: CalendarDays, facilities: Wrench };
const hint: Record<string, string> = {
  cafe: "Register a café, maintain menus and review prices.",
  organizer: "Manage societies, events and attendance.",
  facilities: "Manage repairs and submit work for verification.",
};
type Row = {
  member_id: number;
  role: string;
  status: string;
  reason: string;
  name: string;
  email: string;
  updated: string;
};

export function Workspaces({ account: a }: { account: Account }) {
  const { refresh } = useApp();
  const [error, warn] = useState(""),
    [busy, lock] = useState(false),
    [chosen, choose] = useState("cafe"),
    [message, show] = useState("");
  const primary = a.primary_role || a.role;
  const assignments = [
    primary,
    ...a.access
      .filter(
        (x) =>
          x.status === "Approved" &&
          staff.includes(x.role) &&
          x.role !== primary,
      )
      .map((x) => x.role),
  ];
  const options = staff.filter(
    (x) =>
      x !== primary &&
      !a.access.some(
        (y) => y.role === x && ["Pending", "Approved"].includes(y.status),
      ),
  );
  const selected = options.includes(chosen) ? chosen : options[0];
  async function act(role: string, reason?: string) {
    lock(true);
    warn("");
    show("");
    try {
      if (reason === undefined) {
        await call("auth/workspace", { role });
        location.reload();
      } else {
        await call("auth/request-access", { role, reason });
        await refresh();
        show("Request sent to your campus office.");
      }
    } catch (e) {
      warn((e as Error).message);
    } finally {
      lock(false);
    }
  }
  if (primary === "admin")
    return (
      <div className="notice">
        Manage member access in Administration → Accounts. Review café
        registrations in Approvals.
      </div>
    );
  return (
    <section className="accessBox stack">
      <h3>
        <BriefcaseBusiness /> Workspaces
      </h3>
      {assignments.map((r) => (
        <button
          key={r}
          className="workspaceChoice"
          disabled={busy || r === a.role}
          onClick={() => act(r)}
        >
          <span className="grow">
            {roleName(r)}
            {primary === r && <small>Primary account</small>}
          </span>
          {r === a.role ? (
            <>
              <Check />
              Active
            </>
          ) : (
            <>
              Switch
              <ArrowRight />
            </>
          )}
        </button>
      ))}
      {a.access
        .filter((x) => x.status !== "Approved")
        .map((x) => (
          <small key={x.role}>
            {roleName(x.role)} · {x.status}
          </small>
        ))}
      {selected && (
        <details>
          <summary>Request staff access</summary>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              act(
                selected,
                String(new FormData(e.currentTarget).get("reason")),
              );
            }}
          >
            <label>
              Workspace
              <select
                value={selected}
                name="workspace"
                onChange={(e) => choose(e.target.value)}
              >
                {options.map((r) => (
                  <option key={r} value={r}>
                    {roleName(r)}
                  </option>
                ))}
              </select>
            </label>
            <small>
              {hint[selected]} Your main account stays available after approval.
            </small>
            <label>
              Role and affiliation
              <textarea
                required
                minLength={3}
                maxLength={240}
                name="reason"
                placeholder="Describe your responsibilities. Leave out private identifiers."
              />
            </label>
            <button className="primary" disabled={busy}>
              Send access request
            </button>
          </form>
        </details>
      )}
      {message && <small role="status">{message}</small>}
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
    </section>
  );
}
export function AccessDesk() {
  const { refresh, info } = useApp();
  const [rows, set] = useState<Row[]>([]),
    [error, warn] = useState(""),
    [msg, notice] = useState(""),
    [busy, lock] = useState(false);
  const load = () =>
    call<Row[]>("admin/access")
      .then(set)
      .catch((e) => warn(e.message));
  useEffect(() => {
    load();
  }, []);
  async function decide(x: Row, status: string) {
    if (
      status === "Revoked" &&
      !confirm("Revoke this workspace and end its active sessions?")
    )
      return;
    lock(true);
    warn("");
    notice("");
    try {
      await call("admin/access", {
        member_id: x.member_id,
        role: x.role,
        updated: x.updated,
        status,
      });
      notice(roleName(x.role) + " · " + status);
      await refresh();
      await load();
    } catch (e) {
      warn((e as Error).message);
    } finally {
      lock(false);
    }
  }
  return (
    <Card
      title="Workspace requests"
      extra={
        <button className="actionButton" onClick={load}>
          Refresh requests
        </button>
      }
    >
      <p>
        Confirm enrolment or staff responsibilities independently. A staff
        assignment adds a workspace. Approving student membership upgrades the
        applicant account.
      </p>
      {info.mode !== "smtp" && (
        <small>
          Mailpit captures codes locally. A local mailbox check does not
          demonstrate ownership of a real address.
        </small>
      )}
      {msg && (
        <div className="notice" role="status">
          {msg}
        </div>
      )}
      {error && (
        <div className="notice error" role="alert">
          {error}
        </div>
      )}
      {!rows.length && (
        <Empty>No pending requests or additional workspaces.</Empty>
      )}
      {rows.map((x) => {
        const Icon = icons[x.role as keyof typeof icons] || BriefcaseBusiness;
        return (
          <article className="entry" key={x.member_id + x.role}>
            <div className="flex">
              <Icon />
              <h3>
                {roleName(x.role)} · {x.status}
              </h3>
            </div>
            <b>{x.name}</b>
            <small>{x.email}</small>
            <p>{x.reason}</p>
            {x.status === "Pending" ? (
              <div className="flex">
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => decide(x, "Approved")}
                >
                  Approve access
                </button>
                <button
                  className="outline"
                  disabled={busy}
                  onClick={() => decide(x, "Declined")}
                >
                  Decline
                </button>
              </div>
            ) : (
              <button
                className="actionButton"
                disabled={busy}
                onClick={() => decide(x, "Revoked")}
              >
                Revoke workspace
              </button>
            )}
          </article>
        );
      })}
    </Card>
  );
}
