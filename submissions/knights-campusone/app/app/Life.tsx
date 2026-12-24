import { Filters } from "./Clubs";
import { download, localDay } from "./insights";
type Enhanced = {
  count: number;
  present: number;
  position: number;
  waiting: number;
  pledged: boolean;
  cancelled?: string;
  minutes?: number;
};
import React, { useState } from "react";
import {
  Plus,
  Star,
  Coffee,
  Salad,
  Backpack,
  Users,
  CalendarCheck,
} from "lucide-react";
import {
  Card,
  Field,
  Form,
  Modal,
  Empty,
  useApp,
  notify,
  date,
  person,
  today,
} from "./ui";
import { matches } from "./data";
export { Food } from "./Market";
export function Exchange() {
  const places = useApp().campus.rooms;
  const { db, u, open, save, modal, idx } = useApp(),
    item = db.items[idx];
  const list = db.items;
  const [q, setQ] = useState("");
  return (
    <>
      <Card
        title={"Campus belongings"}
        extra={
          <button className="primary" onClick={() => open("newitem")}>
            <Plus />
            {"Post item"}
          </button>
        }
      >
        <input
          aria-label="Search items"
          type="search"
          placeholder="Search items"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {!list.some((x) => x.name.toLowerCase().includes(q.toLowerCase())) && (
          <Empty>No matching items.</Empty>
        )}
        {db.items.map((a, i) => {
          let match = db.items.find((o) => matches(a, o));
          return (
            a.name.toLowerCase().includes(q.toLowerCase()) && (
              <div className="listrow" key={i}>
                <span className="tile lilac">
                  <Backpack />
                </span>
                <div className="grow">
                  <b>
                    {a.lost ? "Lost" : "Found"} · {a.name}
                  </b>
                  <small>
                    {a.where} · {a.day} · {person(a.owner)} ·{" "}
                    {
                      [
                        "Open",
                        "Claim pending",
                        "Handover pending",
                        "Recovered",
                      ][a.state]
                    }
                  </small>
                  {match && !a.state && (
                    <small>Possible match: {match.name}</small>
                  )}
                  {a.state === 1 && a.owner === u && (
                    <p>
                      {person(a.claim)} says: {a.hint}
                    </p>
                  )}
                </div>
                {!a.state && a.owner !== u && (
                  <button className="outline" onClick={() => open("claim", i)}>
                    {a.lost ? "I found it" : "Claim"}
                  </button>
                )}
                {a.state === 1 && a.owner === u && (
                  <>
                    <button
                      className="outline"
                      onClick={() =>
                        save((d) => {
                          Object.assign(d.items[i], {
                            claim: -1,
                            state: 0,
                            hint: "",
                          });
                        })
                      }
                    >
                      Decline
                    </button>
                    <button
                      className="primary"
                      onClick={() =>
                        save((d) => {
                          d.items[i].state = 2;
                          notify(
                            d,
                            [a.claim],
                            "Meet at the student centre for " + a.name,
                            "items",
                          );
                        })
                      }
                    >
                      Approve handover
                    </button>
                  </>
                )}
                {a.state === 2 && u === a.claim && (
                  <button
                    className="primary"
                    onClick={() =>
                      save((d) => {
                        d.items[i].state = 3;
                        d.items[i].hint = "";
                        notify(d, [a.owner], a.name + " returned", "items");
                      })
                    }
                  >
                    Confirm exchange
                  </button>
                )}
              </div>
            )
          );
        })}
      </Card>
      {modal === "newitem" && (
        <Modal title={"Report an item"}>
          <Form
            submit="Publish"
            on={(r) =>
              save((d) => {
                {
                  let a = {
                    day: r.day,
                    name: r.name,
                    where: r.where,
                    owner: u,
                    claim: -1,
                    state: 0,
                    lost: r.type === "Lost",
                    hint: "",
                  };
                  for (const x of d.items)
                    if (matches(a, x))
                      notify(
                        d,
                        [x.owner, u],
                        "Possible match near " + x.where,
                        "items",
                      );
                  d.items.unshift(a);
                }
              })
            }
          >
            <Field
              label="Item description"
              name="name"
              hint="Keep identifying details private"
            />
            {
              <>
                <Field label="Report" name="type" options={["Lost", "Found"]} />
                <Field label="Location" name="where" options={places} />
                <label>
                  Date lost or found
                  <input
                    type="date"
                    name="day"
                    required
                    max={today()}
                    defaultValue={today()}
                  />
                </label>
              </>
            }
          </Form>
        </Modal>
      )}
      {modal === "claim" && (
        <Modal title={item.name}>
          <Form
            submit="Send to poster"
            on={(r) =>
              save((d) => {
                Object.assign(d.items[idx], {
                  claim: u,
                  state: 1,
                  hint: r.hint,
                });
                notify(
                  d,
                  [item.owner],
                  "New response to " + item.name,
                  "items",
                );
              })
            }
          >
            <Field
              name="hint"
              label="Describe a distinguishing detail"
              hint="Keep private contact details out of your answer"
            />
          </Form>
        </Modal>
      )}
    </>
  );
}
export function Events({ home = false }) {
  const places = useApp().campus.rooms;
  const [tab, set] = useState("All"),
    [q, search] = useState("");
  const { u, db, save, open, modal, go, toast, ur, perform, idx } = useApp(),
    role = useApp().role,
    host = role === "organizer" || role === "admin";
  const credits = (e: any) =>
    Object.entries(e.credits || {}).filter(
      ([id]) => host || Number(id) === u,
    ) as [string, number][];
  const total = db.events.flatMap(credits).reduce((sum, [, m]) => sum + m, 0);
  const list = db.events
    .map((e, i) => ({ ...e, ...(e as unknown as Enhanced), i }))
    .filter((e) => {
      if (home)
        return e.approved && !e.done && !e.cancelled && e.day >= localDay();
      if (
        ![e.name, e.location, e.club]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase())
      )
        return false;
      if (e.cancelled) return tab === "All" || tab === "Cancelled";
      return (
        tab === "All" ||
        (tab === "My events" && e.joins.includes(u)) ||
        (tab === "Waitlist" && e.position > 0) ||
        (tab === "Volunteering" && !!e.minutes) ||
        (tab === "Completed" && e.done) ||
        (tab === "Awaiting approval" && !e.approved) ||
        (tab === "Active" && e.approved && !e.done)
      );
    })
    .sort(
      (a, b) =>
        Number(!!(a.cancelled || a.done)) - Number(!!(b.cancelled || b.done)) ||
        (a.day + a.time).localeCompare(b.day + b.time),
    )
    .slice(0, home ? 3 : undefined);
  const duration = (n: number) => Math.floor(n / 60) + "h " + (n % 60) + "m";
  return (
    <>
      <Card
        title={
          home
            ? ur
              ? "آنے والی تقریبات"
              : "Coming up"
            : "Events & volunteering"
        }
        extra={
          home ? (
            <button className="actionButton" onClick={() => go("events")}>
              {ur ? "سب دیکھیں" : "View all"}
            </button>
          ) : host ? (
            <button className="primary" onClick={() => open("event")}>
              Host event
            </button>
          ) : null
        }
      >
        {!home && (
          <div className="impact">
            <CalendarCheck />
            <div>
              <small>
                {host
                  ? "Recorded volunteer time"
                  : "My verified volunteer time"}
              </small>
              <strong>{duration(total)}</strong>
            </div>
            <span>Attendance is confirmed by the organizer.</span>
          </div>
        )}
        {!home && (
          <>
            <input
              type="search"
              placeholder="Search event, host or venue"
              aria-label="Search events"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            <Filters
              options={
                host
                  ? [
                      "All",
                      "Awaiting approval",
                      "Active",
                      "Completed",
                      "Cancelled",
                    ]
                  : [
                      "All",
                      "My events",
                      "Waitlist",
                      "Volunteering",
                      "Completed",
                      "Cancelled",
                    ]
              }
              value={tab}
              change={set}
            />
            {!!total && (
              <button
                className="actionButton"
                onClick={() =>
                  download("Volunteer-time.csv", [
                    ["Event", "Day", "Participant", "Minutes"],
                    ...db.events.flatMap((e) =>
                      credits(e).map(([id, m]) => [
                        e.name,
                        e.day,
                        person(Number(id)),
                        m,
                      ]),
                    ),
                  ])
                }
              >
                Export volunteer record
              </button>
            )}
          </>
        )}
        {!list.length && (
          <Empty>
            {home ? "No upcoming activities." : "No matching events."}
          </Empty>
        )}
        {list.map((e) => {
          const owner =
            role === "admin" || (role === "organizer" && (e as any).host === u);
          const { i } = e,
            j = e.joins.includes(u),
            ready = e.bags >= e.need && e.count >= 2;
          const description = (
            <>
              {date(e.day)}
              <span className="grow">
                <b>{e.name}</b>
                <small>
                  {e.time} · {e.location}
                  {e.done ? " · Completed" : j ? " · Joined" : ""}
                </small>
              </span>
            </>
          );
          if (e.cancelled)
            return (
              <div className="entry" key={i}>
                <div className="flex">{description}</div>
                <p>Cancelled · {e.cancelled}</p>
              </div>
            );
          if (home)
            return (
              <button key={i} className="listrow" onClick={() => go("events")}>
                {description}
              </button>
            );
          return (
            <div key={i} className="entry">
              <div className="flex">{description}</div>
              <small>
                {e.club}
                {!e.approved ? " · Awaiting admin approval" : ""} · {e.count} /{" "}
                {e.cap} registered · {e.present} attended · {e.waiting} waiting
              </small>
              {!!e.position && (
                <div className="notice">
                  Waitlist position {e.position} · A free seat is assigned
                  automatically.
                </div>
              )}
              {owner && !e.done && (
                <button className="actionButton" onClick={() => open("cancelEvent", i)}>
                  {!e.approved && role === "admin"
                    ? "Decline event"
                    : "Cancel event"}
                </button>
              )}
              {!!(e as any).minutes && (
                <small>Volunteer shift · {duration((e as any).minutes)}</small>
              )}
              {e.done &&
                credits(e).map(([id, m]) => (
                  <div className="notice" key={id}>
                    {Number(id) === u
                      ? "Your contribution"
                      : person(Number(id))}{" "}
                    · {duration(m)} verified
                  </div>
                ))}
              {!!e.need && (
                <div className="notice">
                  {e.bags} of {e.need} bags pledged ·{" "}
                  {ready
                    ? "Team and supplies ready"
                    : "Needs two volunteers and all supplies"}
                </div>
              )}
              {!e.approved && role === "admin" && (
                <button
                  className="primary"
                  onClick={() =>
                    save((d) => {
                      d.events[i].approved = true;
                      notify(d, [7], e.name + " approved", "events");
                    })
                  }
                >
                  Approve event
                </button>
              )}
              {e.photo && (
                <img
                  style={{ maxWidth: "100%", width: 320, borderRadius: 12 }}
                  src={e.photo}
                  alt={"Completion photo for " + e.name}
                />
              )}
              {e.done && e.approved && (owner || j) && (
                <label>
                  Completion photo · Choose a photo without identifiable faces
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (ev) => {
                      const file = ev.currentTarget.files?.[0];
                      if (!file) return;
                      try {
                        if (
                          file.size > 8000000 ||
                          !["image/jpeg", "image/png", "image/webp"].includes(
                            file.type,
                          )
                        )
                          throw Error();
                        const bitmap = await createImageBitmap(file);
                        const c = document.createElement("canvas");
                        const scale = Math.min(
                          1,
                          540 / Math.max(bitmap.width, bitmap.height),
                        );
                        c.width = Math.max(1, Math.round(bitmap.width * scale));
                        c.height = Math.max(
                          1,
                          Math.round(bitmap.height * scale),
                        );
                        c.getContext("2d")!.drawImage(
                          bitmap,
                          0,
                          0,
                          c.width,
                          c.height,
                        );
                        bitmap.close();
                        const img = c.toDataURL("image/jpeg", 0.72);
                        save((d) => {
                          d.events[i].photo = img;
                        }, "Event photo updated");
                      } catch {
                        toast("Use a PNG, JPEG or WebP under 8 MB.");
                      }
                    }}
                  />
                </label>
              )}
              {e.approved && !e.done && (
                <div className="flex">
                  {!host && !e.attended.includes(u) && (
                    <button
                      className={j || e.position ? "outline" : "primary"}
                      onClick={() =>
                        perform("events", { index: i, action: "register" })
                      }
                    >
                      {j
                        ? "Leave event"
                        : e.position
                          ? "Leave waitlist"
                          : e.count >= e.cap
                            ? "Join waitlist"
                            : "Join event"}
                    </button>
                  )}
                  {j && !e.pledged && e.bags < e.need && (
                    <button
                      className="outline"
                      onClick={() =>
                        perform("events", { index: i, action: "pledge" })
                      }
                    >
                      Pledge a bag
                    </button>
                  )}
                  {e.pledged && <b>Bag pledged</b>}
                  {owner && (
                    <>
                      <button
                        disabled={
                          (!!e.need && !ready) ||
                          !!((e as any).minutes && !e.present)
                        }
                        className="primary"
                        onClick={() =>
                          save((d) => {
                            d.events[i].done = true;
                            notify(d, e.joins, e.name + " completed", "events");
                          })
                        }
                      >
                        Complete event
                      </button>
                      {e.joins.map((m) => (
                        <button
                          className="outline"
                          key={m}
                          disabled={e.attended.includes(m)}
                          onClick={() =>
                            save((d) => {
                              d.events[i].attended.push(m);
                            })
                          }
                        >
                          <CalendarCheck />
                          {person(m)} ·{" "}
                          {e.attended.includes(m) ? "Present" : "Check in"}
                        </button>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </Card>
      {modal === "cancelEvent" && (
        <Modal title="Close event">
          <Form
            submit="Confirm cancellation"
            on={(f) =>
              perform("events", { index: idx, action: "cancel", ...f })
            }
          >
            <Field label="Reason shared with participants" name="reason" />
          </Form>
        </Modal>
      )}
      {modal === "event" && (
        <Modal title="Host an event">
          <Form
            submit={role === "admin" ? "Publish event" : "Submit for approval"}
            on={(r) =>
              save((d) => {
                if (role === "organizer")
                  notify(d, [8], r.name + " needs approval", "events");
                d.events.push({
                  ...{
                    minutes: +r.minutes,
                    groupIndex: Number(r.hostGroup ?? -1),
                  },
                  approved: role === "admin",
                  photo: "",
                  name: r.name,
                  club: person(u),
                  location: r.where,
                  day: r.day,
                  time: r.time,
                  cap: +r.cap,
                  joins: [],
                  attended: [],
                  bags: 0,
                  need: +r.need,
                  done: false,
                });
              })
            }
          >
            <Field label="Event" name="name" />
            {!!db.groups.length && (
              <label>
                Host group
                <select name="hostGroup">
                  <option value="-1">Independent event</option>
                  {db.groups.map((g, i) => {
                    const group = g as typeof g & {
                      manager: boolean;
                      closed: boolean;
                    };
                    return group.manager && !group.closed ? (
                      <option key={i} value={i}>
                        {g.name}
                      </option>
                    ) : null;
                  })}
                </select>
                <small>
                  Group members receive a notice when the event is published.
                  Registration is campus-wide.
                </small>
              </label>
            )}
            <Field name="where" label="Venue" options={places} />
            <Field name="day" type="date" label="Date" min={localDay()} />
            <Field name="time" type="time" label="Time (PKT)" />
            <Field
              label="Volunteer minutes per attendee (0 for ordinary events)"
              name="minutes"
              type="number"
              min={0}
              max={720}
              value="0"
            />
            <Field label="Seats" name="cap" type="number" min={2} value="20" />
            <Field
              label="Cleanup bags needed (0 for other events)"
              name="need"
              type="number"
              min={0}
              value="0"
            />
          </Form>
        </Modal>
      )}
    </>
  );
}
