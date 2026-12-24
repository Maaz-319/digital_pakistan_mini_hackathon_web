import { Listeners } from "./Listeners";
import { AccessDesk } from "./Workspaces";
import { Insights, Reviews } from "./Office";
import { Filters } from "./Clubs";
import { Catalogue, Storage } from "./Directory";
import { Members } from "./Access";
import React from "react";
import { Card, useApp, Empty } from "./ui";

import { MarketAdmin } from "./Market";
import { Calculator, Graduate } from "./Admissions";
import { GuidanceAdmin } from "./Mentoring";
export { Support } from "./Mentoring";
export { Ask } from "./Admissions";
export function Explore() {
  const { role, open } = useApp();
  return (
    <div className="stack">
      <Catalogue />
      <Graduate />
      <Card title="Admission checklist">
        {[
          "Confirm eligibility",
          "Prepare transcripts and photo",
          "Check test date",
          "Apply through the official portal",
        ].map((s, i) => (
          <Task key={s} k={"apply" + i} title={s} />
        ))}
      </Card>
      <Calculator />
      {role === "applicant" && (
        <Card title="Already admitted?">
          <p>
            Verify your university mailbox to unlock campus services and keep
            your existing account.
          </p>
          <button className="primary" onClick={() => open("role")}>
            My account
          </button>
        </Card>
      )}
    </div>
  );
}
export function Task({ k, title }: { k: string; title: string }) {
  const { u, db, save } = useApp(),
    id = u + k;
  return (
    <label className="task">
      <input
        type="checkbox"
        checked={!!db.lessons[id]}
        onChange={() =>
          save((d) => {
            d.lessons[id] = !d.lessons[id];
          })
        }
      />
      {title}
    </label>
  );
}
export function Admin() {
  const { campus, services, db, go } = useApp();
  const pending = db.events.filter(
    (e) => !e.approved && !(e as { cancelled?: string }).cancelled,
  ).length;
  const [tab, set] = React.useState("Overview");
  const count =
    services.disputes.length +
    services.reviews.filter((t) => !t.hidden || t.appeal).length;
  return (
    <div className="stack">
      <Filters
        options={["Overview", "Approvals", "Moderation", "Accounts"]}
        value={tab}
        change={set}
      />
      {pending > 0 && (
        <button className="notice" onClick={() => go("events")}>
          Events awaiting approval · {pending}
        </button>
      )}
      {count > 0 && tab !== "Moderation" && (
        <button className="notice" onClick={() => set("Moderation")}>
          {count} reports or disputes need review · Open moderation
        </button>
      )}
      {tab === "Overview" && (
        <>
          <Insights />
          <Storage />
        </>
      )}
      {tab === "Approvals" && (
        <>
          {!campus.disabled.includes("food") && <MarketAdmin />}
          {!campus.disabled.includes("help") && (
            <>
              <Listeners admin />
              <GuidanceAdmin />
            </>
          )}
          {campus.disabled.includes("help") &&
            campus.disabled.includes("food") && (
              <Empty>Both services are paused.</Empty>
            )}
        </>
      )}
      {tab === "Accounts" && (
        <>
          <AccessDesk />
          <Members />
        </>
      )}
      {tab === "Moderation" && <Reviews />}
    </div>
  );
}
