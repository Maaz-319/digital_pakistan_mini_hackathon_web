import { Photo } from "./Campus";
import React, { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Wrench,
  Check,
  Monitor,
  Projector,
  Plus,
  RotateCcw,
  Users,
  Printer,
  QrCode,
  Droplets,
  Archive,
  Armchair,
  Sparkles,
} from "lucide-react";
import { Card, Modal, Empty, person, useApp, notify } from "./ui";
import { types, statuses, openDuplicate, allowed, needsReview } from "./data";
const urState = [
  "درج ہوگیا",
  "کام جاری ہے",
  "تصدیق کریں",
  "دوبارہ کھلا",
  "حل ہوگیا",
];
export function Reports({ home = false }) {
  const { db, u, ur, open, go, role } = useApp(),
    [q, find] = useState(""),
    [sort, order] = useState("Newest"),
    [category, choose] = useState(""),
    [filter, setFilter] = useState("All");
  const work = ["admin", "facilities"].includes(role);
  const issues = db.issues.filter((i) =>
    home
      ? i.followers.includes(u)
      : (!category || i.kind === category) &&
        [i.title, i.place, i.assignedName, i.kind, "#" + i.id]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()) &&
        (filter === "Review"
          ? needsReview(i)
          : filter === "Assigned to me"
            ? i.assigned === u && i.stage !== 4
            : filter === "Awaiting check"
              ? i.stage === 2
              : filter === "All" ||
                (filter === "Following"
                  ? i.followers.includes(u)
                  : filter === "Active"
                    ? i.stage !== 4
                    : i.stage === 4)),
  );
  if (sort === "Oldest") issues.reverse();
  if (sort === "Deadline") issues.sort((a, b) => dueAt(a) - dueAt(b));
  if (sort === "Most followed")
    issues.sort((a, b) => b.followers.length - a.followers.length);
  return (
    <Card
      title={
        home
          ? ur
            ? "میری رپورٹس"
            : "My reports"
          : ur
            ? "کیمپس رپورٹس"
            : "Campus reports"
      }
      extra={
        home ? (
          <button className="actionButton" onClick={() => go("reports")}>
            {ur ? "سب دیکھیں" : "View all"}
          </button>
        ) : (
          <button className="outline" onClick={() => open("qr")}>
            <QrCode />
            Room QR
          </button>
        )
      }
    >
      {!home && (
        <>
          <div className="filters">
            <input
              type="search"
              aria-label="Search cases"
              placeholder="Case, location or assignee"
              value={q}
              onChange={(e) => find(e.target.value)}
            />
            <select
              aria-label="Category filter"
              value={category}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">All categories</option>
              {types.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
            <select
              aria-label="Sort reports"
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              {["Newest", "Oldest", "Deadline", "Most followed"].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </div>
          <div className="tabs catalogTabs">
            {[
              "All",
              "Active",
              "Following",
              "Resolved",
              "Awaiting check",
              "Review",
              ...(work ? ["Assigned to me"] : []),
            ].map((f, i) => (
              <button
                key={f}
                aria-pressed={f === filter}
                onClick={() => setFilter(f)}
              >
                {ur
                  ? [
                      "سب",
                      "فعال",
                      "میری",
                      "حل ہوگیا",
                      "تصدیق",
                      "جائزہ",
                      "میری ذمہ داری",
                    ][i]
                  : f}
              </button>
            ))}
          </div>
        </>
      )}
      {!issues.length && (
        <Empty>
          {home
            ? "Follow a campus issue to see it here."
            : "No reports in this view."}
        </Empty>
      )}
      {issues.slice(0, home ? 3 : undefined).map((x) => {
        const Icon =
          [Projector, Monitor, Sparkles, Armchair, Droplets, Archive, Wrench][
            types.indexOf(x.kind)
          ] || Wrench;
        return (
          <button
            key={x.id}
            className="listrow"
            onClick={() => open("issue", x.id)}
          >
            <span className="tile neutral">
              <Icon />
            </span>
            <span className="grow">
              <b>{x.title}</b>
              <small>
                {x.place} · #{x.id} {x.assignedName && " · " + x.assignedName}
              </small>
              {!home && <Deadline item={x} />}
            </span>
            <span className={"badge b" + x.stage}>
              {(ur ? urState : statuses)[x.stage]}
            </span>
          </button>
        );
      })}
    </Card>
  );
}
export function ReportFlow() {
  const {
    db,
    u,
    ur,
    open,
    modal,
    idx,
    close,
    save,
    toast,
    campus,
    staff: team,
    role,
  } = useApp();
  const places = campus.rooms;
  const [upload, pick] = useState("");
  const [place, setPlace] = useState(places[idx] || places[0]),
    [kind, setKind] = useState("Projector"),
    [desc, setDesc] = useState(""),
    [note, setNote] = useState("");
  const dupe = openDuplicate(db, place, kind, desc),
    staff = ["facilities", "admin"].includes(role);
  const t = (a: string, b: string) => (ur ? b : a);
  if (modal === "qr")
    return (
      <Modal title="Campus room labels">
        <label>
          Facility
          <select value={place} onChange={(e) => setPlace(e.target.value)}>
            {places.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <div className="qr">
          <h2>
            {campus.name} · {place}
          </h2>
          <QRCodeSVG
            size={174}
            value={
              location.href.split("#")[0] +
              "#campus=" +
              campus.id +
              "&room=" +
              places.indexOf(place)
            }
          />
          <p>CampusOne · Report & Resolve</p>
        </div>
        <small>
          The QR opens this location after sign in. On localhost, test it on
          this computer. Phones need a reachable campus URL.
        </small>
        <div>
          <h3>Location history</h3>
          {db.issues
            .filter((x) => x.place === place)
            .map((x) => (
              <button
                key={x.id}
                className="listrow"
                onClick={() => open("issue", x.id)}
              >
                #{x.id} · {x.title} · {statuses[x.stage]}
              </button>
            ))}
          {!db.issues.some((x) => x.place === place) && (
            <small>No previous reports.</small>
          )}
        </div>
        {!staff && (
          <button
            className="primary"
            onClick={() => open("report", places.indexOf(place))}
          >
            Open room report
          </button>
        )}
        <button className="outline" onClick={() => window.print()}>
          <Printer /> Print label
        </button>
      </Modal>
    );
  if (modal === "report")
    return (
      <Modal title={t("Report an issue", "مسئلہ درج کریں")}>
        <label>
          {t("Location", "مقام")}
          <select value={place} onChange={(e) => setPlace(e.target.value)}>
            {places.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          {t("Category", "قسم")}
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            {types.map((p) => (
              <option key={p} value={p}>
                {ur
                  ? [
                      "پروجیکٹر",
                      "کمپیوٹر",
                      "صفائی",
                      "فرنیچر",
                      "پانی",
                      "رسائی",
                      "دیگر",
                    ][types.indexOf(p)]
                  : p}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("What happened?", "مسئلے کی تفصیل")}
          <textarea
            maxLength={150}
            rows={3}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder={t(
              "Describe the fault and any equipment number",
              "مسئلے اور سامان کی تفصیل لکھیں",
            )}
          />
        </label>
        <Photo label="Fault photo (optional)" set={pick} />
        {dupe && (
          <div className="notice stack">
            <b>
              {t("Possible match", "ممکنہ مماثلت")} · #{dupe.id}
            </b>
            {dupe.title}
            <button className="outline" onClick={() => open("issue", dupe.id)}>
              {t("View existing case", "پہلی رپورٹ دیکھیں")}
            </button>
          </div>
        )}
        <button
          className="primary"
          onClick={() => {
            let title = desc.trim();
            if (!title)
              return toast(t("Add a description.", "تفصیل درج کریں۔"));
            if (dupe && dupe.title.toLowerCase() === title.toLowerCase())
              return open("issue", dupe.id);
            save(
              (d) => {
                const id = (d.issues[0]?.id ?? 147) + 1;
                d.issues.unshift({
                  priority: undefined,
                  due: undefined,
                  assigned: undefined,
                  assignedName: undefined,
                  id,
                  title,
                  place,
                  kind,
                  followers: [u],
                  created: Date.now(),
                  checked: 0,
                  verified: 0,
                  reopens: 0,
                  escalated: false,
                  stage: 0,
                  log: [person(u) + " reported the issue."],
                });
                if (upload) Object.assign(d.issues[0], { upload });
                notify(d, [2, 8], place + " · " + title, "reports");
              },
              t("Report submitted", "رپورٹ جمع ہو گئی"),
            );
          }}
        >
          <Plus />
          {dupe
            ? t("Report a different fault", "الگ مسئلہ درج کریں")
            : t("Submit report", "جمع کریں")}
        </button>
      </Modal>
    );
  const x = db.issues.find((i) => i.id === idx);
  if (!x || modal !== "issue") return null;
  const member = x.followers.includes(u);
  const record = x as typeof x & {
    assigned?: number;
    assignedName?: string;
    photos?: { id: number; caption: string }[];
  };
  const operator =
    staff && (role === "admin" || !record.assigned || record.assigned === u);

  function change(stage: number) {
    if (!x || !allowed(x.stage, stage, staff, member)) return;
    if ((stage === 2 || stage === 3) && !note.trim())
      return toast(t("Please add a short note.", "تفصیل لکھیں"));
    save(
      (d) => {
        const item = d.issues.find((i) => i.id === idx)!;
        item.stage = stage;
        Object.assign(item, { note: note.trim(), upload });
        if (stage === 2) item.checked = Date.now();
        if (stage === 3) {
          item.reopens++;
          item.escalated = true;
        }
        if (stage === 4) item.verified = Date.now();
        const txt =
          person(u) +
          " · " +
          statuses[stage] +
          (note.trim() ? " · " + note.trim() : "");
        item.log.push(new Date().toLocaleString() + " · " + txt);
        notify(
          d,
          staff ? item.followers : [2, 8, ...item.followers],
          item.place + " #" + idx + " · " + txt,
          "reports",
        );
      },
      t("Case updated", "رپورٹ تبدیل ہوگئی"),
    );
  }
  return (
    <Modal title={"#" + x.id + " · " + x.place}>
      <div>
        <span className={"badge b" + x.stage}>
          {(ur ? urState : statuses)[x.stage]}
        </span>
        <h2 style={{ marginTop: 14 }}>{x.title}</h2>
        <small>
          {x.kind} · {x.followers.length} {t("following", "متاثرہ افراد")} ·{" "}
          {new Date(x.created).toLocaleString()}
        </small>
      </div>
      <div>
        <small>Assigned to</small>
        <b>{record.assignedName || "Awaiting assignment"}</b>
      </div>
      <Deadline item={x} />
      {operator &&
        [0, 1, 3].includes(x.stage) &&
        (role === "admin" || record.assigned === u) && <CasePlan item={x} />}
      {role === "admin" &&
        [0, 1, 3].includes(x.stage) &&
        (team.length ? (
          <form
            className="flex"
            onSubmit={(e) => {
              e.preventDefault();
              const to = Number(new FormData(e.currentTarget).get("to"));
              save((d) => {
                Object.assign(
                  d.issues.find((a) => a.id === x.id)!,
                  { command: "assign", to },
                );
              }, "Case assigned");
            }}
          >
            <select
              className="grow"
              name="to"
              aria-label="Facilities member"
              required
              defaultValue=""
            >
              <option value="" disabled>
                Choose a staff member
              </option>
              {team.map((m) => (
                <option value={m.id} key={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <button className="outline">Assign</button>
          </form>
        ) : (
          <small>Grant a member the facilities role to assign this case.</small>
        ))}
      {!!record.photos?.length && (
        <div className="proof">
          {record.photos.map((p) => (
            <a
              key={p.id}
              href={"/api/evidence/" + p.id}
              target="_blank"
              rel="noreferrer"
            >
              <img src={"/api/evidence/" + p.id} alt={p.caption} />
              <small>{p.caption}</small>
            </a>
          ))}
        </div>
      )}
      {needsReview(x) && (
        <div className="notice">
          {t(
            "Flagged for campus admin review",
            "کیمپس انتظامیہ کو جائزے کے لیے بھیج دیا گیا",
          )}
        </div>
      )}
      {member && !staff && !x.escalated && [0, 1].includes(x.stage) && (
        <button
          className="outline"
          onClick={() =>
            save((d) => {
              let item = d.issues.find((i) => i.id === x.id)!;
              item.escalated = true;
              item.log.push(person(u) + " requested admin review.");
              notify(d, [8], "Review requested · #" + idx, "admin");
            }, "Admin notified")
          }
        >
          {t("Request admin review", "انتظامیہ سے جائزہ لیں")}
        </button>
      )}
      <div className="timeline">
        {x.log.map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>
      {!staff && !member && x.stage !== 4 && (
        <button
          className="primary"
          onClick={() =>
            save((d) => {
              let a = d.issues.find((i) => i.id === idx)!;
              a.followers.push(u);
              a.log.push(person(u) + " confirmed the issue.");
              notify(
                d,
                [2, 8],
                x.place + " · Another student joined #" + idx,
                "reports",
              );
            }, "Joined report #" + idx)
          }
        >
          <Users />
          {t("Join existing report", "رپورٹ میں شامل ہوں")}
        </button>
      )}
      {operator && [0, 3].includes(x.stage) && (
        <button className="primary" onClick={() => change(1)}>
          {t("Start work", "کام شروع کریں")}
        </button>
      )}
      {((operator && x.stage === 1) || (!staff && member && x.stage === 2)) && (
        <label>
          {staff
            ? t("Repair note", "مرمت کی تفصیل")
            : t(
                "If still unresolved, what went wrong?",
                "مسئلہ باقی ہے تو تفصیل لکھیں",
              )}
          <input
            maxLength={160}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              staff ? "Describe the repair" : "Example: Screen is still blank"
            }
          />
        </label>
      )}
      {operator && x.stage === 1 && (
        <Photo label="Repair photo (optional)" set={pick} />
      )}
      {!staff && member && x.stage === 2 && (
        <Photo label="Photo if reopening (optional)" set={pick} />
      )}
      {operator && x.stage === 1 && (
        <button className="primary" onClick={() => change(2)}>
          {t(
            "Request student verification",
            "طالب علم سے تصدیق کی درخواست کریں",
          )}
        </button>
      )}
      {!staff && member && x.stage === 2 && (
        <div className="flex">
          <button className="primary" onClick={() => change(4)}>
            <Check />
            {t("Confirm fix", "تصدیق کریں")}
          </button>
          <button className="outline" onClick={() => change(3)}>
            <RotateCcw />
            {t("Reopen case", "دوبارہ کھولیں")}
          </button>
        </div>
      )}
      <button
        className="outline"
        onClick={() => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(
            new Blob([[x.title, x.place, "#" + idx, ...x.log].join("\n")], {
              type: "text/plain",
            }),
          );
          a.download = "Case" + idx + ".txt";
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 3000);
        }}
      >
        {t("Download case history", "تفصیلات ڈاؤن لوڈ کریں")}
      </button>
    </Modal>
  );
}
import type { Issue } from "./data";
const dueAt = (i: Issue) =>
  [2, 4].includes(i.stage)
    ? Number.MAX_SAFE_INTEGER
    : i.due || i.created + 86400000;
function Deadline({ item }: { item: Issue }) {
  if ([2, 4].includes(item.stage)) return null;
  const due = dueAt(item),
    late = due <= Date.now();
  return (
    <small className={late ? "late" : ""}>
      {item.priority || "Standard"} ·{" "}
      {late ? "Overdue" : item.due ? "Repair target" : "Review due"} ·{" "}
      {new Date(due).toLocaleString([], {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })}
    </small>
  );
}
function CasePlan({ item }: { item: Issue }) {
  const { role, save } = useApp();
  const [mode, choose] = useState(role === "admin" ? "plan" : "update");
  return (
    <details className="casePlan">
      <summary>
        {role === "admin"
          ? "Set a repair target or post progress"
          : "Post progress"}
      </summary>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          save(
            (d) =>
              Object.assign(
                d.issues.find((a) => a.id === item.id)!,
                {
                  command: mode,
                  stage: item.stage,
                  summary: f.get("summary"),
                  ...(mode === "plan"
                    ? {
                        priority: f.get("priority"),
                        hours: Number(f.get("hours")),
                      }
                    : {}),
                },
              ),
            "Case updated",
          );
        }}
      >
        {role === "admin" && (
          <label>
            Action
            <select value={mode} onChange={(e) => choose(e.target.value)}>
              <option value="plan">Set a repair target</option>
              <option value="update">Post progress</option>
            </select>
          </label>
        )}
        {mode === "plan" && (
          <div className="planFields">
            <label>
              Priority
              <select
                name="priority"
                defaultValue={item.priority || "Standard"}
              >
                <option>Urgent</option>
                <option>Standard</option>
                <option>Low</option>
              </select>
            </label>
            <label>
              Hours from now
              <input
                type="number"
                name="hours"
                required
                min={1}
                max={168}
                defaultValue={24}
              />
            </label>
          </div>
        )}
        <label>
          Public update
          <textarea
            name="summary"
            required
            maxLength={220}
            placeholder="What happens next? Keep private details out."
          />
        </label>
        <small>
          Visible to this campus. Followers receive an in-app notification.
        </small>
        <button className="primary">
          {mode === "plan" ? "Save repair target" : "Post update"}
        </button>
      </form>
    </details>
  );
}
