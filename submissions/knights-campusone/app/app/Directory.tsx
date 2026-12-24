import { roleName } from "./Workspaces";
import React, { useState, useEffect } from "react";
import {
  Bookmark,
  ExternalLink,
  Check,
  Database,
  ArrowUpRight,
  X,
} from "lucide-react";
import { Card, useApp } from "./ui";
import { call } from "./store";
import type { Info, Listing } from "./Campus";
import { gallery } from "./photos";
export type Entry = {
  name: string;
  code: string;
  short: string;
  city: string;
  province: string;
  sector: string;
  discipline: string;
  source: string;
  site: string;
  student?: string;
  proof?: string;
};
type Plan = {
  code: string;
  revision: number;
  stage: string;
  tasks: number[];
  due: string | null;
  memo: string;
};
const stages = [
  "Saved",
  "Preparing",
  "Applied",
  "Offered",
  "Enrolled",
  "Closed",
];
const tasks = [
  "Read the eligibility criteria",
  "Gather documents",
  "Check test requirements",
  "Submit on the official portal",
  "Check the admission decision",
];
function matches(a: Entry | undefined, q: string, extra = "") {
  const search = [
    a?.name,
    a?.short,
    a?.province,
    a?.site,
    a?.city,
    a?.student,
    extra,
  ]
    .join(" ")
    .toLowerCase();
  return q
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((word) => search.includes(word.replace(/^@/, "")));
}
function relevance(a: Entry | undefined, q: string) {
  const key = q.trim().toLowerCase().replace(/^@/, "");
  if (!key || !a) return 0;
  if (
    [a.short, a.name, a.site, a.student].some(
      (v) => v && v.toLowerCase() === key,
    )
  )
    return 4;
  if (a.short.toLowerCase().split(/\s+/).includes(key)) return 3;
  if (
    a.name.toLowerCase().startsWith(key) ||
    a.short.toLowerCase().startsWith(key)
  )
    return 2;
  return 1;
}
export function SchoolChoice({
  info,
  cid,
  onPick,
}: {
  info: Info;
  cid: number;
  onPick: (n: number) => void;
}) {
  const [q, query] = useState("");
  const current = info.campuses.find((x) => x.id === cid);
  const byCode = new Map(info.directory.map((o) => [o.code, o]));
  const get = (o: Listing) => byCode.get(o.directory_code);
  const list = info.campuses.filter((x) =>
    matches(get(x), q, [x.name, x.city, ...x.domains].join(" ")),
  );
  list.sort((a, b) => relevance(get(b), q) - relevance(get(a), q));
  const entry = current && get(current);
  return (
    <div
      className="schoolPick"
      onKeyDown={(e) => {
        if (e.key === "Enter" && q) {
          e.preventDefault();
          if (list.length) {
            onPick(list[0].id);
            query("");
          }
        }
      }}
    >
      <label>
        Find your campus
        <input
          type="search"
          value={q}
          onChange={(e) => query(e.target.value)}
          ref={(input) => {
            input?.setCustomValidity(
              q ? "Choose a search result or clear your search." : "",
            );
          }}
          placeholder="Try FAST, Lahore or pucit.edu.pk"
        />
      </label>
      {q && (
        <div className="schoolResults">
          <small>
            {list.length
              ? list.length + " matches · choose one below"
              : "No match. Try a shorter name."}
          </small>
          {list.slice(0, 8).map((c) => (
            <button
              type="button"
              key={c.id}
              onClick={() => {
                onPick(c.id);
                query("");
              }}
            >
              {(c.banner || gallery[c.directory_code]) && (
                <img
                  className="schoolThumb"
                  alt=""
                  src={
                    c.banner
                      ? "/api/campus/banner/" + c.id + "/" + c.banner
                      : gallery[c.directory_code]
                  }
                />
              )}
              <span className="grow">
                <b>{get(c)?.short || c.name}</b>
                <small>
                  {c.city} · {get(c)?.site || "Campus profile"}
                </small>
              </span>
              <ArrowUpRight />
            </button>
          ))}
        </div>
      )}
      <label>
        Selected university
        <select
          value={cid}
          onChange={(e) => {
            onPick(+e.target.value);
            query("");
          }}
        >
          {info.campuses.map((c) => (
            <option key={c.id} value={c.id}>
              {get(c)?.short || c.name} · {c.city}
            </option>
          ))}
        </select>
      </label>
      {entry && (
        <div className="idBlock">
          <b>{entry.name}</b>
          <small>
            {entry.sector} · {entry.province} {entry.site && " · " + entry.site}
          </small>
        </div>
      )}
    </div>
  );
}
export function DomainHelp({
  domains,
  mode,
  entry,
}: {
  domains: string[];
  mode: string;
  entry?: Entry;
}) {
  const live = domains.filter((x) => !x.endsWith(".test")),
    local = domains.find((x) => x.endsWith(".test"));
  return (
    <div className="domainHelp">
      {live.length > 0 ? (
        <small>
          Accepted addresses · {live.map((x) => "@" + x).join(", ")}
        </small>
      ) : (
        <small>
          University addresses require an enrolment review.{" "}
          {entry?.proof && (
            <a
              className="actionButton"
              href={entry.proof}
              target="_blank"
              rel="noreferrer"
            >
              Email format
            </a>
          )}
        </small>
      )}
      {mode !== "smtp" && (
        <small>
          Verification codes go to the local inbox.{" "}
          {local && <>For local testing use a name followed by @{local}.</>}
        </small>
      )}
    </div>
  );
}
export function Catalogue() {
  const { info, campus, go } = useApp();
  const [plans, update] = useState<Plan[]>([]),
    [edit, draft] = useState<Plan | null>(null),
    [error, warn] = useState(""),
    [busy, lock] = useState(true),
    [q, query] = useState(""),
    [city, region] = useState(""),
    [sector, select] = useState(""),
    [tab, show] = useState("Directory"),
    [compare, mark] = useState<string[]>([]),
    [limit, more] = useState(8);
  const all = info.directory;
  const map = new Map(all.map((a) => [a.code, a]));
  const cities = Array.from(new Set(all.map((a) => a.city))).sort();
  useEffect(() => {
    call<Plan[]>("plans")
      .then(update)
      .catch((e) => warn(e.message))
      .finally(() => lock(false));
  }, []);
  const result = all
    .filter(
      (a) =>
        matches(a, q) &&
        (!city || a.city === city) &&
        (!sector || a.sector === sector),
    )
    .sort(
      (a, b) =>
        relevance(b, q) - relevance(a, q) ||
        Number(b.code === campus.directory_code) -
          Number(a.code === campus.directory_code) ||
        Number(!!gallery[b.code]) - Number(!!gallery[a.code]),
    );
  function picture(code: string) {
    const src =
      code === campus.directory_code && campus.banner
        ? "/api/campus/banner/" + campus.id + "/" + campus.banner
        : gallery[code];
    return src ? (
      <img className="schoolPic" alt="" loading="lazy" src={src} />
    ) : null;
  }
  function change(p: Partial<Plan>) {
    if (edit) draft({ ...edit, ...p });
  }
  async function save(p: Plan, remove = false) {
    lock(true);
    warn("");
    try {
      update(await call<Plan[]>("plans", { ...p, remove }));
      draft(null);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      lock(false);
    }
  }
  const choose = (code: string) =>
    mark(
      compare.includes(code)
        ? compare.filter((c) => c !== code)
        : [...compare, code],
    );
  const links = (a: Entry) => (
    <div className="flex schoolLinks">
      {a.site && (
        <a
          className="actionButton"
          href={"https://" + a.site}
          target="_blank"
          rel="noreferrer"
        >
          University website <ExternalLink />
        </a>
      )}
      <a
        className="actionButton"
        href={a.source}
        target="_blank"
        rel="noreferrer"
      >
        HEC listing <ExternalLink />
      </a>
    </div>
  );
  const planButton = (a: Entry) => {
    const p = plans.find((x) => x.code === a.code);
    return (
      <button
        className={p ? "outline" : "primary"}
        disabled={busy}
        onClick={() =>
          p
            ? draft({ ...p })
            : save({
                code: a.code,
                stage: "Saved",
                revision: 0,
                due: null,
                tasks: [],
                memo: "",
              })
        }
      >
        {p ? <Check /> : <Bookmark />}
        {p ? "Edit plan" : "Shortlist"}
      </button>
    );
  };
  const today = new Date().toLocaleDateString("sv-SE");
  return (
    <div className="stack">
      <div className="catalogIntro">
        <div>
          <div className="eyebrow">Admissions · Pakistan</div>
          <h2>Find your university</h2>
          <p>
            Explore {all.length} profiles. Keep your deadlines and next steps
            together.
          </p>
        </div>
        {!campus.disabled.includes("ask") && (
          <button className="outline" onClick={() => go("ask")}>
            Ask a Senior <ArrowUpRight />
          </button>
        )}
      </div>
      <div className="tabs catalogTabs">
        {["Directory", "My plans", "Compare"].map((t, i) => (
          <button
            key={t}
            aria-pressed={t === tab}
            onClick={() => {
              show(t);
              draft(null);
            }}
          >
            {t} {i === 1 ? plans.length : i === 2 ? compare.length + "/3" : ""}
          </button>
        ))}
      </div>
      {error && (
        <div className="notice error" role="alert">
          {error}
        </div>
      )}
      {edit ? (
        <Card
          title={map.get(edit.code)?.name || "Your plan"}
          extra={
            <button
              className="icon"
              onClick={() => draft(null)}
              aria-label="Close plan"
            >
              <X />
            </button>
          }
        >
          <div className="stack">
            <small>
              Private to your account. Confirm deadlines with the university.
              Saving here does not submit an application.
            </small>
            <div className="planFields">
              <label>
                Application stage
                <select
                  value={edit.stage}
                  onChange={(e) => change({ stage: e.target.value })}
                >
                  {stages.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
              <label>
                Next deadline
                <input
                  type="date"
                  value={edit.due || ""}
                  onChange={(e) => change({ due: e.target.value || null })}
                />
              </label>
            </div>
            <progress max="5" value={edit.tasks.length} />
            {tasks.map((s, i) => (
              <label className="tick" key={i}>
                <input
                  type="checkbox"
                  checked={edit.tasks.includes(i)}
                  onChange={(e) =>
                    change({
                      tasks: e.target.checked
                        ? [...edit.tasks, i]
                        : edit.tasks.filter((x) => x !== i),
                    })
                  }
                />
                {s}
              </label>
            ))}
            <label>
              Private notes
              <textarea
                maxLength={500}
                value={edit.memo}
                placeholder="Program, test or scholarship details"
                onChange={(e) => change({ memo: e.target.value })}
              />
            </label>
            <div className="row">
              <button
                className="actionButton"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("Remove this plan and its notes?"))
                    save(edit, true);
                }}
              >
                Remove plan
              </button>
              <button
                className="primary"
                disabled={busy}
                onClick={() => save(edit)}
              >
                Save plan
              </button>
            </div>
          </div>
        </Card>
      ) : tab === "Directory" ? (
        <>
          <div className="filters">
            <input
              type="search"
              aria-label="Search universities"
              placeholder="University, city, acronym or domain"
              value={q}
              onChange={(e) => {
                query(e.target.value);
                more(8);
              }}
            />
            <select
              aria-label="City"
              value={city}
              onChange={(e) => {
                region(e.target.value);
                more(8);
              }}
            >
              <option value="">All cities</option>
              {cities.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select
              aria-label="Sector"
              value={sector}
              onChange={(e) => select(e.target.value)}
            >
              <option value="">All sectors</option>
              <option>Public</option>
              <option>Private</option>
            </select>
          </div>
          <div className="row">
            <small>
              {result.length} matches · Check current programs and fees on
              official sites.
            </small>
            <button
              className="actionButton"
              onClick={() => {
                region("");
                select("");
                query("");
                more(8);
              }}
            >
              Reset filters
            </button>
          </div>
          <div className="catalogCards">
            {result.slice(0, limit).map((a) => (
              <article className="schoolCard" key={a.code}>
                {picture(a.code)}
                <div className="flex">
                  <span className="badge">{a.sector}</span>
                  <small>
                    {a.city} · {a.province}
                  </small>
                </div>
                <h3>{a.name}</h3>
                {links(a)}
                <div className="row">
                  {planButton(a)}
                  <button
                    className="actionButton"
                    aria-pressed={compare.includes(a.code)}
                    disabled={compare.length === 3 && !compare.includes(a.code)}
                    onClick={() => choose(a.code)}
                  >
                    {compare.includes(a.code) ? "Remove" : "Compare +"}
                  </button>
                </div>
              </article>
            ))}
          </div>
          {result.length > limit && (
            <button className="outline" onClick={() => more(limit + 8)}>
              Show more
            </button>
          )}
        </>
      ) : tab === "My plans" ? (
        <>
          {!plans.length && (
            <div className="notice">
              Shortlist a university to create your first plan.
            </div>
          )}
          {plans.map((p) => {
            const a = map.get(p.code)!;
            return (
              <section key={p.code} className="schoolCard">
                {picture(p.code)}
                <div className="row">
                  <span className="badge">{p.stage}</span>
                  {p.due && (
                    <small
                      className={
                        p.due < today &&
                        !["Closed", "Enrolled"].includes(p.stage)
                          ? "late"
                          : ""
                      }
                    >
                      {p.due < today &&
                      !["Closed", "Enrolled"].includes(p.stage)
                        ? "Past deadline · "
                        : "Deadline · "}
                      {p.due}
                    </small>
                  )}
                </div>
                <h3>{a.name}</h3>
                <progress max={5} value={p.tasks.length} />
                <div className="row">
                  <small>
                    {p.tasks.length}/5 steps ·{" "}
                    {tasks.find((_, i) => !p.tasks.includes(i)) ||
                      "All steps complete"}
                  </small>
                  {planButton(a)}
                </div>
              </section>
            );
          })}
        </>
      ) : (
        <>
          {compare.length < 2 && (
            <div className="notice">
              Choose up to three profiles from the directory to compare them
              here.
            </div>
          )}
          <div className="catalogCards compareGrid">
            {compare.map((code) => {
              const a = map.get(code)!;
              return (
                <div key={code} className="schoolCard">
                  {picture(code)}
                  <h3>{a.short || a.name}</h3>
                  <small>{a.name}</small>
                  {[
                    ["Location", a.city + ", " + a.province],
                    ["Sector", a.sector],
                    ["HEC category", a.discipline],
                    [
                      "Student email example",
                      a.student ? "@" + a.student : "Check with university IT",
                    ],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <small>{k}</small>
                      <b>{v}</b>
                    </div>
                  ))}
                  {links(a)}
                  {planButton(a)}
                  <button className="actionButton" onClick={() => choose(code)}>
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
type Health = {
  name: string;
  engine: string;
  checked: string;
  version: number;
  reports: number;
  events: number;
  photos: number;
  domains: string[];
  roles: { role: string; total: number; enabled: number }[];
};
export function Storage() {
  const { campus } = useApp();
  const [copied, copy] = useState(false);
  const [data, set] = useState<Health | null>(null),
    [error, warn] = useState("");
  const load = () =>
    call<Health>("admin/storage")
      .then((d) => {
        set(d);
        warn("");
      })
      .catch((e) => {
        warn(e.message);
        set(null);
      });
  useEffect(() => {
    load();
  }, []);
  return (
    <Card
      title="Database & activity"
      extra={
        <button className="actionButton" onClick={load}>
          Refresh
        </button>
      }
    >
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <small>Checking PostgreSQL…</small>
      ) : (
        <div className="stack">
          <div className="notice flex">
            <Database />
            <div className="grow">
              <b>
                PostgreSQL {data.engine} · {data.name}
              </b>
              <small>
                Connected · {campus.name} · Checked{" "}
                {new Date(data.checked).toLocaleTimeString()}
              </small>
            </div>
            <span className="badge">Revision {data.version}</span>
          </div>
          <div className="metrics">
            {[
              [data.roles.reduce((a, b) => a + b.total, 0), "Accounts"],
              [data.reports, "Reports"],
              [data.events, "Events"],
              [data.photos, "Stored photos"],
            ].map(([v, k]) => (
              <div key={k}>
                <strong>{v}</strong>
                <small>{k}</small>
              </div>
            ))}
          </div>
          {campus.directory_code && (
            <div className="row campusLink">
              <div className="grow">
                <b>Campus sign-in link</b>
                <small>
                  {location.origin}/?campus={campus.directory_code}
                </small>
              </div>
              <button
                className="outline"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      location.origin + "/?campus=" + campus.directory_code,
                    );
                    copy(true);
                  } catch {
                    copy(false);
                  }
                }}
              >
                {copied ? "Link copied" : "Copy link"}
              </button>
            </div>
          )}
          <details>
            <summary>Roles and registration domains</summary>
            {data.roles.map((r) => (
              <div className="listrow" key={r.role}>
                <span className="grow">{roleName(r.role)}</span>
                <b>
                  {r.enabled} of {r.total} active
                </b>
              </div>
            ))}
            <small>
              Automatic registration ·{" "}
              {data.domains.filter((x) => !x.endsWith(".test")).join(", ") ||
                "Individual review required"}
            </small>
          </details>
        </div>
      )}
    </Card>
  );
}
