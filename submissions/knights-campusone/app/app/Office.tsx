import React, { useState } from "react";
import { Download, ChevronRight } from "lucide-react";
import { Card, Form, Field, useApp, Empty } from "./ui";
import { Filters } from "./Clubs";
import { summarize, download, localDay } from "./insights";
import { needsReview } from "./data";
export function Insights() {
  const { db, services, open, go } = useApp();
  const [period, setPeriod] = useState("All time"),
    [place, setPlace] = useState("All locations");
  const days = Number.parseInt(period);
  const rows = db.issues.filter(
    (x) =>
      (!days || x.created >= Date.now() - days * 86400000) &&
      (place === "All locations" || x.place === place),
  );
  const data = summarize(rows);
  const timed = rows.filter((x) => x.stage === 4 && x.checked && x.verified);
  const delay = timed.length
    ? Math.round(
        timed.reduce((n, x) => n + x.verified - x.checked, 0) /
          60000 /
          timed.length,
      )
    : 0;
  const byType = Array.from(new Set(rows.map((x) => x.kind)))
    .map((kind) => ({
      kind,
      ...summarize(rows.filter((x) => x.kind === kind)),
    }))
    .sort((a, b) => b.open - a.open);
  const largest = Math.max(1, ...byType.map((x) => x.open + x.closed));
  const events = db.events.filter(
    (e) => e.approved && !(e as { cancelled?: string }).cancelled,
  );
  const review = rows.filter((x) => needsReview(x));
  const minutes = events.reduce(
    (n, e) =>
      n +
      Object.values(
        (e as { credits?: Record<string, number> }).credits || {},
      ).reduce((a, b) => a + b, 0),
    0,
  );
  const exportFile = () =>
    download("CampusOne-reports-" + localDay() + ".csv", [
      [
        "Period",
        "Location",
        "Category",
        "Open",
        "Awaiting student check",
        "Overdue",
        "Resolved",
        "Reopenings",
        "Additional followers",
        "Resolved %",
      ],
      ...byType.map((x) => [
        period,
        place,
        x.kind,
        x.open,
        x.awaiting,
        x.overdue,
        x.closed,
        x.reopens,
        x.joins,
        x.rate,
      ]),
    ]);
  return (
    <>
      <Card
        title="Repair performance"
        extra={
          <button
            className="outline"
            disabled={!rows.length}
            onClick={exportFile}
          >
            <Download />
            Export CSV
          </button>
        }
      >
        <div className="flex c89line">
          <Filters
            options={["All time", "7 days", "30 days", "90 days"]}
            value={period}
            change={setPeriod}
          />
          <select
            aria-label="Report location"
            value={place}
            onChange={(e) => setPlace(e.target.value)}
          >
            {["All locations", ...new Set(db.issues.map((x) => x.place))].map(
              (p) => (
                <option key={p}>{p}</option>
              ),
            )}
          </select>
        </div>
        <div className="c89stats">
          {[
            ["Open", data.open],
            ["Overdue", data.overdue],
            ["Awaiting check", data.awaiting],
            ["Resolved", data.closed],
          ].map(([l, n]) => (
            <div key={l}>
              <small>{l}</small>
              <strong>{n}</strong>
            </div>
          ))}
        </div>
        <small>
          Based on {rows.length} reports created in this period · {data.rate}%
          resolved · {data.joins} joins to existing cases · {data.reopens}{" "}
          reopenings{" "}
          {timed.length > 0 && (
            <>
              · Average repair confirmation time{" "}
              {delay < 1 ? "under a minute" : delay + " min"}
            </>
          )}
        </small>
        {!!byType.length && (
          <div className="c89plot">
            <small>Open and resolved reports by category</small>
            {byType.map((x) => (
              <div key={x.kind}>
                <div className="flex">
                  <b className="grow">{x.kind}</b>
                  <small>
                    {x.open} open · {x.closed} resolved
                  </small>
                </div>
                <div className="c89bar">
                  <i style={{ width: (100 * x.open) / largest + "%" }} />
                  <i style={{ width: (100 * x.closed) / largest + "%" }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
      <Card
        title={"Cases needing review · " + review.length}
        extra={
          <button className="actionButton" onClick={() => go("reports")}>
            All reports <ChevronRight />
          </button>
        }
      >
        <small>
          Reopened cases, student escalations and missed repair targets appear
          here. The default review window is 24 hours.
        </small>
        {review.map((x) => (
          <button
            className="listrow"
            key={x.id}
            onClick={() => open("issue", x.id)}
          >
            <span className="grow">
              <b>
                #{x.id} · {x.title}
              </b>
              <small>
                {x.place} · {x.assignedName || "Unassigned"}
              </small>
            </span>
            {x.escalated ? "Escalated" : "Review due"}
          </button>
        ))}
        {!review.length && (
          <Empty>No cases need review for this selection.</Empty>
        )}
      </Card>
      <Card title="Campus participation · all time">
        <div className="c89stats">
          {[
            ["Registrations", events.reduce((s, e) => s + e.joins.length, 0)],
            ["Attended", events.reduce((s, e) => s + e.attended.length, 0)],
            ["Volunteer hours", Number((minutes / 60).toFixed(1))],
            [
              "Active groups",
              db.groups.filter((g) => !(g as { closed?: boolean }).closed)
                .length,
            ],
          ].map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
        {services.activity?.loans !== undefined && (
          <small>
            {services.activity.loans} items with borrowers or awaiting return
            confirmation · {services.activity.returned} returns confirmed since
            this upgrade
          </small>
        )}
      </Card>
    </>
  );
}
export function Reviews() {
  const { services, perform } = useApp();
  const { reviews, disputes, decisions } = services;
  return (
    <>
      <Card title="Loan disputes">
        {!disputes.length && <Empty>No open disputes.</Empty>}
        {disputes.map((d) => (
          <article className="entry" key={d.index}>
            <h3>{d.name}</h3>
            <p>{d.reason}</p>
            <small>
              Return date {d.due} ·{" "}
              {d.state === 2 ? "On loan" : "Return pending"}
            </small>
            <Form
              submit="Resolve dispute"
              on={(f) => perform("review.loan", { index: d.index, ...f })}
            >
              <Field
                name="decision"
                label="Next step"
                options={["Resume loan", "Verify return"]}
              />
              <Field name="reason" label="Response for both parties" />
            </Form>
          </article>
        ))}
      </Card>
      <Card title="Discussion moderation">
        {!reviews.length && <Empty>No reports or appeals.</Empty>}
        {reviews.map((t) => (
          <article className="entry" key={t.index + t.q}>
            <small>
              {t.appeal ? "Appeal pending" : t.hidden ? "Hidden" : "Reported"}
            </small>
            <h3>{t.q}</h3>
            {t.answers.map((x, i) => (
              <p key={i}>Reply · {x}</p>
            ))}
            {t.reason && <p>Decision · {t.reason}</p>}
            {t.appeal && <p>Appeal · {t.appeal}</p>}
            <Form
              submit="Save decision"
              on={(f) => perform("review.topic", { index: t.index, ...f })}
            >
              <Field
                name="decision"
                label="Visibility"
                options={["Visible", "Hidden"]}
              />
              <Field name="reason" label="Reason for the author" />
            </Form>
          </article>
        ))}
      </Card>
      <Card title="Recent decisions">
        <small>Latest 30 discussion and loan decisions</small>
        {decisions?.map((d, i) => (
          <div key={i} className="entry">
            <b>
              {d.decision} · {d.subject}
            </b>
            <p>{d.reason}</p>
            <small>
              {d.by} · {d.at.replace("T", " ")} PKT
            </small>
          </div>
        ))}
      </Card>
    </>
  );
}
export function Appeals() {
  const { services, perform } = useApp();
  if (!services.reviews.length) return null;
  return (
    <Card title="Your hidden discussions">
      {services.reviews.map((t) => (
        <div key={t.index} className="entry">
          <b>{t.q}</b>
          <p>{t.reason || "Hidden by the campus office"}</p>
          {t.appeal ? (
            <small>Appeal pending</small>
          ) : t.final ? (
            <small>Appeal reviewed</small>
          ) : (
            <Form
              submit="Submit appeal"
              on={(f) => perform("review.appeal", { index: t.index, ...f })}
            >
              <Field name="reason" label="Why should this be restored?" />
            </Form>
          )}
        </div>
      ))}
    </Card>
  );
}
export function Notices() {
  const { db, u, services, perform, go, save, role, campus } = useApp();
  const [tab, set] = useState("All"),
    [q, search] = useState("");
  const list = db.notes
    .map((n, index) => ({ n, index }))
    .filter(
      ({ n }) =>
        (tab === "All" || !n.seen.includes(u)) &&
        (n.text + " " + n.page).toLowerCase().includes(q.toLowerCase()),
    );
  const pages: Record<string, string> = {
    groups: "Groups",
    events: "Events",
    food: "Food",
    ask: "Questions",
  };
  return (
    <>
      <h3>Campus notices</h3>
      <input
        type="search"
        placeholder="Find a notice or service"
        aria-label="Search notices"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      <Filters options={["All", "Unread"]} change={set} value={tab} />
      {["student", "senior"].includes(role) && (
        <details className="c89prefs">
          <summary>Notification preferences</summary>
          <small>
            Mute future notices for selected services. Report and account
            updates stay on.
          </small>
          {Object.entries(pages)
            .filter(([p]) => !campus.disabled.includes(p))
            .map(([page, label]) => (
              <button
                className="listrow"
                key={page}
                onClick={() =>
                  perform("notices.mute", { page }, "Preference saved")
                }
              >
                <span className="grow">{label}</span>
                {services.muted.includes(page) ? "Unmute" : "Mute"}
              </button>
            ))}
        </details>
      )}
      {db.notes.some((n) => !n.seen.includes(u)) && (
        <button
          className="actionButton"
          onClick={() =>
            save((d) => {
              for (const n of d.notes) if (!n.seen.includes(u)) n.seen.push(u);
            })
          }
        >
          Mark campus notices read
        </button>
      )}
      {!list.length && <Empty>No matching notices.</Empty>}
      {list.map(({ n, index }) => (
        <button
          key={index}
          className="listrow"
          onClick={async () => {
            if (
              n.seen.includes(u) ||
              (await perform("notices.read", { index }, "Notice read"))
            )
              go(n.page);
          }}
        >
          <span className="grow">
            <b>{n.text}</b>
            <small>
              {pages[n.page] || n.page} ·{" "}
              {(n as { at?: string }).at?.replace("T", " ") || "Earlier"}
            </small>
          </span>
          {!n.seen.includes(u) && <span className="badge">New</span>}
        </button>
      ))}
    </>
  );
}
