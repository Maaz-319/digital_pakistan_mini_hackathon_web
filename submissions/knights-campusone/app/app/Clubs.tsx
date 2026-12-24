import React, { useState } from "react";
import {
  Users,
  BookOpen,
  Clock,
  ArrowRight,
  CheckCircle2,
  Plus,
} from "lucide-react";
import { Card, Form, Field, Empty, Modal, person, useApp } from "./ui";
import { localDay } from "./insights";
type Group = {
  name: string;
  kind: string;
  where: string;
  about?: string;
  lead: number;
  manager: boolean;
  joined: boolean;
  pending: boolean;
  size: number;
  closed: boolean;
  approval: boolean;
  members: number[];
  requests: number[];
  tasks: { title: string; owner: number; due: string; done: boolean }[];
  posts: { body: string; at: string; by: number }[];
};
type Loan = {
  after: string;
  name: string;
  category?: string;
  pickup?: string;
  waiting: number;
  position: number;
  dispute?: string;
  decision?: string;
  state: number;
  paused: boolean;
  owner: number;
  user: number;
  due: string;
};
export function Filters({
  options,
  value,
  change,
}: {
  options: string[];
  value: string;
  change: (n: string) => void;
}) {
  return (
    <div className="tabs catalogTabs">
      {options.map((s) => (
        <button key={s} aria-pressed={s === value} onClick={() => change(s)}>
          {s}
        </button>
      ))}
    </div>
  );
}
export function Groups() {
  const { db, role, open, modal, perform } = useApp();
  const [tab, set] = useState("Discover"),
    [q, search] = useState(""),
    [selected, pick] = useState(-1);
  const groups = db.groups as Group[],
    g = groups[selected];
  const host = ["admin", "organizer"].includes(role);
  const list = groups
    .map((x, i) => ({ x, i }))
    .filter(
      ({ x }) =>
        (tab === "Archived" ? x.closed : !x.closed) &&
        (tab === "My groups"
          ? x.joined || x.pending
          : tab === "Societies"
            ? x.kind === "Society"
            : tab === "Study circles"
              ? x.kind === "Study circle"
              : true) &&
        [x.name, x.where, x.about]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    );
  return (
    <div className="stack">
      <section className="serviceIntro">
        <div>
          <h2>Find your people</h2>
          <p>
            {groups.filter((x) => x.joined && !x.closed).length} active
            memberships · {groups.reduce((t, x) => t + x.requests.length, 0)}{" "}
            requests to review
          </p>
        </div>
        <button className="primary" onClick={() => open("group")}>
          <Plus />
          Create group
        </button>
      </section>
      {g ? (
        <Workspace g={g} index={selected} back={() => pick(-1)} />
      ) : (
        <Card title="Browse groups">
          <input
            type="search"
            placeholder="Search by name, topic or location"
            aria-label="Find groups"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <Filters
            options={[
              "Discover",
              "My groups",
              "Societies",
              "Study circles",
              "Archived",
            ]}
            value={tab}
            change={set}
          />
          {!list.length && (
            <Empty>
              No groups in this view. Start a study circle or try another
              filter.
            </Empty>
          )}
          <div className="c89grid">
            {list.map(({ x, i }) => (
              <article key={i} className="c89card">
                <div className="flex">
                  <span className="tile mint">
                    {x.kind === "Society" ? <Users /> : <BookOpen />}
                  </span>
                  <small>
                    {x.kind} · {x.size} members
                  </small>
                </div>
                <h2>{x.name}</h2>
                <p>{x.about}</p>
                <small>
                  {x.where} ·{" "}
                  {x.closed
                    ? "Archived"
                    : x.approval
                      ? "Approval required"
                      : "Open membership"}
                </small>
                <div className="flex">
                  <button className="outline" onClick={() => pick(i)}>
                    View group <ArrowRight />
                  </button>
                  {x.manager && !!x.requests.length && (
                    <b>{x.requests.length} pending</b>
                  )}
                  {x.joined ? (
                    <small>Member</small>
                  ) : (
                    !x.closed && (
                      <button
                        className="actionButton"
                        onClick={() =>
                          perform("groups", {
                            index: i,
                            action: x.pending ? "leave" : "join",
                          })
                        }
                      >
                        {x.pending
                          ? "Withdraw request"
                          : x.approval
                            ? "Request to join"
                            : "Join group"}
                      </button>
                    )
                  )}
                </div>
              </article>
            ))}
          </div>
        </Card>
      )}
      {modal === "group" && (
        <Modal title="Create a group">
          <Form
            submit="Create group"
            on={(f) => {
              perform("groups", { ...f, approval: f.access === "By approval" });
              pick(-1);
              set("Discover");
              search("");
            }}
          >
            <Field
              label="Group type"
              name="kind"
              options={host ? ["Society", "Study circle"] : ["Study circle"]}
            />
            <Field label="Name" name="name" />
            <Field label="Focus or subject" name="about" />
            <Field label="Meeting place and schedule" name="where" />
            <Field
              label="Membership"
              name="access"
              options={["Open", "By approval"]}
            />
          </Form>
        </Modal>
      )}
    </div>
  );
}
function Workspace({
  g,
  index,
  back,
}: {
  g: Group;
  index: number;
  back: () => void;
}) {
  const { u, perform } = useApp();
  const [tab, set] = useState("Updates");
  const run = (action: string, v = {}) =>
    perform("groups", { action, index, ...v });
  return (
    <Card
      title={g.name}
      extra={
        <button className="actionButton" onClick={back}>
          All groups
        </button>
      }
    >
      <p>{g.about}</p>
      <small>
        {g.kind} · {g.where} · {g.size} members · Led by{" "}
        {g.lead ? person(g.lead) : "first new member"}
      </small>
      <div className="flex c89line">
        {g.closed ? (
          <b>Archived</b>
        ) : (
          g.lead !== u && (
            <button
              className="outline"
              onClick={() => run(g.joined || g.pending ? "leave" : "join")}
            >
              {g.joined
                ? "Leave group"
                : g.pending
                  ? "Withdraw request"
                  : g.approval
                    ? "Request to join"
                    : "Join group"}
            </button>
          )
        )}
        {g.manager && (
          <>
            <button className="actionButton" onClick={() => run("close")}>
              {g.closed ? "Reopen group" : "Archive group"}
            </button>
            {!g.closed && (
              <button
                className="actionButton"
                onClick={() => {
                  if (
                    !g.approval ||
                    !g.requests.length ||
                    confirm("Approve all pending requests and open membership?")
                  )
                    run("policy");
                }}
              >
                {g.approval ? "Open membership" : "Require approval"}
              </button>
            )}
          </>
        )}
      </div>
      {!(g.joined || g.manager) ? (
        <Empty>Only members and managers can see the workspace.</Empty>
      ) : (
        <>
          <Filters
            value={tab}
            change={set}
            options={["Updates", "Tasks", "Members"]}
          />
          {tab === "Updates" && (
            <>
              {!g.closed && (
                <form
                  className="stack"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const f = e.currentTarget;
                    if (
                      await run("post", { body: new FormData(f).get("body") })
                    )
                      f.reset();
                  }}
                >
                  <textarea
                    aria-label="Group update"
                    placeholder="Share a study note, resource or meeting update"
                    required
                    maxLength={500}
                    name="body"
                  />
                  <button className="primary">Post update</button>
                </form>
              )}
              {!g.posts.length && <Empty>No updates yet.</Empty>}
              {g.posts.map((p, pos) => (
                <div className="entry" key={pos}>
                  <small>
                    {person(p.by)} · {p.at.replace("T", " ")} PKT
                  </small>
                  <p>{p.body}</p>
                  {!g.closed && (p.by === u || g.manager) && (
                    <button
                      className="actionButton"
                      onClick={() => run("remove", { pos })}
                    >
                      Remove update
                    </button>
                  )}
                </div>
              ))}
            </>
          )}
          {tab === "Tasks" && (
            <>
              {!g.closed && (
                <form
                  className="c89form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const f = e.currentTarget;
                    if (await run("task", Object.fromEntries(new FormData(f))))
                      f.reset();
                  }}
                >
                  <label>
                    Shared task
                    <input name="title" required maxLength={120} />
                  </label>
                  <Field
                    label="Due date"
                    name="due"
                    type="date"
                    min={localDay()}
                  />
                  <button className="primary">Add task</button>
                </form>
              )}
              <small>
                {g.tasks.filter((t) => t.done).length} of {g.tasks.length} tasks
                completed
              </small>
              {g.tasks.map((t, pos) => (
                <div key={pos} className="serviceRow">
                  {t.done ? <CheckCircle2 /> : <Clock />}
                  <div className="grow">
                    <b>{t.title}</b>
                    <small>
                      {t.owner ? person(t.owner) : "Unassigned"} · {t.due}{" "}
                      {t.done
                        ? "· Completed"
                        : t.due < localDay()
                          ? "· Overdue"
                          : ""}
                    </small>
                  </div>
                  {!g.closed &&
                    !t.done &&
                    (!t.owner
                      ? g.joined && (
                          <button
                            className="outline"
                            onClick={() => run("claim", { pos })}
                          >
                            Claim task
                          </button>
                        )
                      : (t.owner === u || g.manager) && (
                          <>
                            <button
                              className="outline"
                              onClick={() => run("release", { pos })}
                            >
                              Release
                            </button>
                            <button
                              className="primary"
                              onClick={() => run("finish", { pos })}
                            >
                              Finish task
                            </button>
                          </>
                        ))}
                </div>
              ))}
            </>
          )}
          {tab === "Members" && (
            <>
              {!g.closed &&
                g.requests.map((user) => (
                  <div className="serviceRow" key={user}>
                    <b className="grow">{person(user)} · Request</b>
                    <button
                      className="outline"
                      onClick={() => run("decline", { user })}
                    >
                      Decline
                    </button>
                    <button
                      className="primary"
                      onClick={() => run("accept", { user })}
                    >
                      Approve member
                    </button>
                  </div>
                ))}
              {g.members.map((user) => (
                <div key={user} className="serviceRow">
                  <b className="grow">{person(user)}</b>
                  {user === g.lead
                    ? "Group lead"
                    : g.manager &&
                      !g.closed && (
                        <button
                          className="actionButton"
                          onClick={() => {
                            if (
                              confirm(
                                "Transfer leadership to " + person(user) + "?",
                              )
                            )
                              run("transfer", { user });
                          }}
                        >
                          Make leader
                        </button>
                      )}
                </div>
              ))}
            </>
          )}
        </>
      )}
    </Card>
  );
}
export function Loans() {
  const { db, u, open, modal, idx, perform } = useApp();
  const [q, search] = useState(""),
    [tab, set] = useState("All");
  const loans = db.loans as Loan[],
    chosen = loans[idx],
    today = localDay();
  const list = loans
    .map((x, i) => ({ x, i }))
    .filter(
      ({ x }) =>
        (!x.paused || x.owner === u) &&
        [x.name, x.category, x.pickup]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()) &&
        (tab === "All" ||
          (tab === "Available" && !x.state && !x.paused) ||
          (tab === "Lending" && x.owner === u) ||
          (tab === "Borrowing" && x.user === u) ||
          (tab === "Reserved" && x.position)),
    );
  return (
    <Card
      title="Borrow and lend"
      extra={
        <button className="primary" onClick={() => open("offer")}>
          <Plus />
          Lend an item
        </button>
      }
    >
      <input
        aria-label="Search resources"
        type="search"
        placeholder="Search books, equipment or pickup locations"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      <Filters
        value={tab}
        change={set}
        options={["All", "Available", "Lending", "Borrowing", "Reserved"]}
      />
      {!list.length && (
        <Empty>
          No resources here yet. Offer an item or try a different filter.
        </Empty>
      )}
      {list.map(({ x, i }) => {
        const mine = x.owner === u,
          borrow = x.user === u;
        const run = (action: string) => perform("loans", { action, index: i });
        return (
          <article className="serviceRow" key={i}>
            <span className="tile mint">
              <BookOpen />
            </span>
            <div className="grow">
              <b>{x.name}</b>
              <small>
                {x.category || "Other"} · {person(x.owner)} ·{" "}
                {x.pickup || "Arrange on campus"}
              </small>
              <small>
                {x.paused
                  ? "Paused"
                  : [
                      "Available",
                      "Request pending",
                      "On loan",
                      "Return pending",
                    ][x.state]}{" "}
                · {x.waiting} waiting{" "}
                {x.position > 0 ? "· Your position " + x.position : ""}
              </small>
              {(mine || borrow) && !!x.state && (
                <small className={x.due < today ? "late" : ""}>
                  {mine ? person(x.user) : "You"} ·{" "}
                  {x.due < today ? "Overdue" : "Return by"} {x.due}
                </small>
              )}
              {x.decision && <p>Office response · {x.decision}</p>}
              {x.dispute && <small>Under review</small>}
            </div>
            {!x.dispute && (
              <div className="flex">
                {mine && !x.state && (
                  <button className="outline" onClick={() => run("pause")}>
                    {x.paused ? "List again" : "Pause listing"}
                  </button>
                )}
                {!mine &&
                  !borrow &&
                  (x.position ? (
                    <button className="outline" onClick={() => run("withdraw")}>
                      Leave queue
                    </button>
                  ) : (
                    <button
                      className="primary"
                      onClick={() => open("reserve", i)}
                    >
                      {x.state ? "Reserve next" : "Request loan"}
                    </button>
                  ))}
                {mine && x.state === 1 && (
                  <button className="primary" onClick={() => run("approve")}>
                    Approve loan
                  </button>
                )}
                {(mine || borrow) && x.state === 1 && (
                  <button className="outline" onClick={() => run("cancel")}>
                    {mine ? "Decline" : "Cancel request"}
                  </button>
                )}
                {borrow && x.state === 2 && (
                  <button className="primary" onClick={() => run("return")}>
                    Mark returned
                  </button>
                )}
                {mine && x.state === 3 && (
                  <button className="primary" onClick={() => run("confirm")}>
                    Confirm return
                  </button>
                )}
                {(mine || borrow) && x.state >= 2 && (
                  <button className="actionButton" onClick={() => open("dispute", i)}>
                    Report a problem
                  </button>
                )}
              </div>
            )}
          </article>
        );
      })}
      {modal === "offer" && (
        <Modal title="Offer a resource">
          <Form
            submit="Publish item"
            on={(f) => {
              perform("loans", f);
              set("All");
              search("");
            }}
          >
            <Field label="Item" name="name" />
            <Field
              label="Category"
              name="category"
              options={[
                "Book",
                "Lab equipment",
                "Electronics",
                "Sports",
                "Other",
              ]}
            />
            <Field label="Public campus pickup point" name="pickup" />
          </Form>
        </Modal>
      )}
      {chosen && modal === "reserve" && (
        <Modal title={chosen.name}>
          <Form
            submit="Send request"
            on={(f) =>
              perform("loans", { index: idx, action: "request", ...f })
            }
          >
            <p>
              {chosen.state
                ? "Choose a date after " +
                  chosen.after +
                  ". The owner approves each handover. Expired requests are skipped."
                : "Meet at a public campus location after approval."}
            </p>
            <Field label="Return by" name="due" type="date" min={today} />
          </Form>
        </Modal>
      )}
      {chosen && modal === "dispute" && (
        <Modal title="Ask the campus office">
          <Form
            submit="Send for review"
            on={(f) =>
              perform("loans", { index: idx, action: "dispute", ...f })
            }
          >
            <p>Loan changes pause until the office reviews your report.</p>
            <Field label="What went wrong?" name="reason" />
          </Form>
        </Modal>
      )}
    </Card>
  );
}
