import React, { useEffect, useState, useRef } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  GraduationCap,
  HeartHandshake,
  LockKeyhole,
  Mail,
  MapPin,
  MessageCircle,
  NotebookPen,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { Card, useApp } from "./ui";
import { call } from "./store";
import { campusImage, Photo } from "./Campus";

type Section =
  "education" | "projects" | "experience" | "achievements" | "links";
type RecordEntry = { title: string; detail: string; url: string };
type Details = {
  headline: string;
  program: string;
  batch: string;
  city: string;
  about: string;
  skills: string[];
  interests: string[];
  seeking: string;
} & Record<Section, RecordEntry[]>;
type Person = {
  mutual: number;
  id: number;
  name: string;
  role: string;
  avatar: number | null;
  listed: boolean;
  details: Partial<Details>;
  revision: number;
  state: "me" | "discover" | "connected" | "sent" | "received";
  note?: string;
  unread: number;
  last_message?: string;
  sent_at?: string;
};
type Results = { people: Person[]; blocked: { id: number; name: string }[] };
type View = "profile" | "network" | "inbox";
type Action =
  | "request"
  | "accept"
  | "decline"
  | "withdraw"
  | "disconnect"
  | "block"
  | "unblock";
type Message = {
  seen: boolean;
  sender: number;
  body: string;
  sent_at: string;
  id: number;
};
type Thread = { items: Message[]; older: boolean };
const sections: [Section, string, string, number][] = [
  ["education", "Education", "Qualification and institution", 6],
  ["projects", "Projects", "Project title", 8],
  ["experience", "Experience", "Position and organization", 8],
  ["achievements", "Awards & certificates", "Award or certificate", 8],
  ["links", "Portfolio & links", "Link label, e.g. GitHub", 6],
];
const base: Details = {
  headline: "",
  program: "",
  batch: "",
  city: "",
  about: "",
  skills: [],
  interests: [],
  seeking: "",
  education: [],
  projects: [],
  experience: [],
  achievements: [],
  links: [],
};
const roleName: Record<string, string> = {
  student: "Student",
  senior: "Senior mentor",
  alumni: "Alumni",
};
const aims = [
  "Project partners",
  "Study partners",
  "Mentoring",
  "Internships",
  "Offering guidance",
];
const dateLabel = (dt: string) =>
  new Date(dt).toLocaleString([], {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const unique = (value: string) =>
  Array.from(
    new Set(
      value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
const tags = (p: Person) => [
  ...(p.details.skills || []),
  ...(p.details.interests || []),
];
const common = (a: Person, b: Person) =>
  tags(a).filter((x) =>
    tags(b).some((y) => y.toLowerCase() === x.toLowerCase()),
  );
const stateLabel: Record<string, string> = {
  connected: "Connected",
  received: "Wants to connect",
  sent: "Request sent",
};
const completion = (p: Person) => {
  const d = { ...base, ...p.details };
  const items = [
    ["a photo", p.avatar],
    ["a headline", d.headline],
    ["your degree", d.program],
    ["a summary", d.about],
    ["skills", d.skills.length],
    ["a project", d.projects.length],
    ["your interests", d.interests.length],
    ["a goal", d.seeking],
  ];
  const missing = items.filter((x) => !x[1]);
  return {
    percent: Math.round(100 * (1 - missing.length / items.length)),
    hint: missing.length
      ? "Add " + missing[0][0] + " to your profile."
      : "Your profile covers the essentials.",
  };
};
export function Portrait({
  p,
  size = 50,
}: {
  p: Pick<Person, "name" | "id" | "avatar">;
  size?: number;
}) {
  const src = "/api/network/portrait/" + p.id + "/" + p.avatar;
  return (
    <span
      className={"portrait tone" + (p.id % 4)}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(12, Math.round(size * 0.37)),
      }}
    >
      {p.avatar ? (
        <img src={src} alt={p.name} />
      ) : (
        p.name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((x) => x[0])
          .join("")
          .toUpperCase()
      )}
    </span>
  );
}
function Chips({ values }: { values: string[] }) {
  return (
    <div className="chips">
      {values.map((s) => (
        <span key={s}>{s}</span>
      ))}
    </div>
  );
}
function Editor({
  p,
  done,
  cancel,
}: {
  p: Person;
  done: (v: Person) => void;
  cancel: () => void;
}) {
  const [details, set] = useState<Details>({ ...base, ...p.details }),
    [name, rename] = useState(p.name),
    [listed, share] = useState(p.listed),
    [photo, pick] = useState<string | null>(null),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [skills, skill] = useState(details.skills.join(", ")),
    [interests, interest] = useState(details.interests.join(", ")),
    [pending, prepare] = useState(false);
  function update<K extends keyof Details>(k: K, v: Details[K]) {
    set((s) => ({ ...s, [k]: v }));
  }
  function item(k: Section, i: number, v: Partial<RecordEntry>) {
    update(
      k,
      details[k].map((a, j) => (i === j ? { ...a, ...v } : a)),
    );
  }
  async function store(e: React.FormEvent) {
    e.preventDefault();
    if (busy || pending) return;
    const payload = {
      ...details,
      skills: unique(skills),
      interests: unique(interests),
    };
    if (
      payload.skills.length > 18 ||
      payload.interests.length > 12 ||
      [...payload.skills, ...payload.interests].some((s) => s.length > 38)
    )
      return warn(
        "Use up to 18 skills and 12 interests, each 38 characters or fewer.",
      );
    for (const [k] of sections)
      for (const v of details[k]) {
        if (!v.title.trim())
          return warn("Add a title or remove the empty entry.");
        if (
          (v.url && !/^https:\/\/[^\s/]+/i.test(v.url)) ||
          (k === "links" && !v.url)
        )
          return warn("Enter a full HTTPS link for " + v.title + ".");
      }
    if (name.trim().length < 2)
      return warn("Use a display name with at least two characters.");
    warn("");
    wait(true);
    try {
      done(
        await call<Person>("network/profile", {
          name,
          listed,
          photo,
          revision: p.revision,
          details: payload,
        }),
      );
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <form onSubmit={store} className="stack profileForm">
      <div className="row editHead">
        <button type="button" className="actionButton" onClick={cancel}>
          <ArrowLeft /> Back to profile
        </button>
        <b>Edit profile</b>
      </div>
      <Card title="Introduction">
        <div className="stack">
          <div className="flex">
            <Portrait
              size={72}
              p={{ ...p, avatar: photo === "" ? null : p.avatar }}
            />
            <div className="grow">
              <Photo label="Profile photo" set={pick} profile busy={prepare} />
            </div>
            {p.avatar && photo === null && (
              <button type="button" className="actionButton" onClick={() => pick("")}>
                Remove existing photo
              </button>
            )}
          </div>
          <div className="planFields">
            <label>
              Display name
              <input
                required
                value={name}
                maxLength={60}
                onChange={(e) => rename(e.target.value)}
              />
            </label>
            <label>
              City
              <input
                value={details.city}
                maxLength={55}
                placeholder="Lahore"
                onChange={(e) => update("city", e.target.value)}
              />
            </label>
          </div>
          <label>
            Headline
            <input
              maxLength={120}
              placeholder="AI student building accessible tools for classrooms"
              value={details.headline}
              onChange={(e) => update("headline", e.target.value)}
            />
          </label>
          <div className="planFields">
            <label>
              Degree or program
              <input
                value={details.program}
                maxLength={85}
                placeholder="BS Computer Science"
                onChange={(e) => update("program", e.target.value)}
              />
            </label>
            <label>
              Batch or graduation year
              <input
                maxLength={35}
                placeholder="Start year to graduation year"
                value={details.batch}
                onChange={(e) => update("batch", e.target.value)}
              />
            </label>
          </div>
          <label>
            About
            <textarea
              rows={4}
              maxLength={1200}
              placeholder="What are you working on? What would you like to learn next?"
              value={details.about}
              onChange={(e) => update("about", e.target.value)}
            />
          </label>
        </div>
      </Card>
      <Card title="Skills & interests">
        <div className="stack">
          <label>
            Skills, separated by commas
            <input
              value={skills}
              onChange={(e) => skill(e.target.value)}
              placeholder="Python, UI design, PostgreSQL"
            />
          </label>
          <Chips values={unique(skills)} />
          <label>
            Interests, separated by commas
            <input
              value={interests}
              onChange={(e) => interest(e.target.value)}
              placeholder="Robotics, debate, volunteering"
            />
          </label>
          <label>
            Open to
            <select
              value={details.seeking}
              onChange={(e) => update("seeking", e.target.value)}
            >
              <option value="">No preference</option>
              {aims.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
        </div>
      </Card>
      {sections.map(([k, title, hint, max]) => (
        <Card
          key={k}
          title={title}
          extra={
            <button
              type="button"
              className="actionButton"
              disabled={details[k].length >= max}
              onClick={() =>
                update(k, [...details[k], { title: "", detail: "", url: "" }])
              }
            >
              <Plus /> Add{" "}
              {k === "links" ? "link" : k === "projects" ? "project" : "entry"}
            </button>
          }
        >
          {details[k].map((a, i) => (
            <div className="stack entryForm" key={i}>
              <div className="flex">
                <label className="grow">
                  {hint}
                  <input
                    required
                    maxLength={95}
                    value={a.title}
                    onChange={(e) => item(k, i, { title: e.target.value })}
                  />
                </label>
                <button
                  type="button"
                  className="icon"
                  aria-label={"Remove " + title + " " + (i + 1)}
                  onClick={() =>
                    update(
                      k,
                      details[k].filter((_, j) => j !== i),
                    )
                  }
                >
                  <Trash2 />
                </button>
              </div>
              {k !== "links" && (
                <label>
                  Dates, contributions or results
                  <textarea
                    maxLength={420}
                    rows={2}
                    value={a.detail}
                    onChange={(e) => item(k, i, { detail: e.target.value })}
                  />
                </label>
              )}
              <label>
                HTTPS link {k === "links" ? "" : "(optional)"}
                <input
                  type="url"
                  required={k === "links"}
                  placeholder="https://"
                  maxLength={300}
                  value={a.url}
                  onChange={(e) => item(k, i, { url: e.target.value })}
                />
              </label>
            </div>
          ))}
        </Card>
      ))}
      <Card title="Profile visibility">
        <label className="tick">
          <input
            type="checkbox"
            checked={listed}
            onChange={(e) => share(e.target.checked)}
          />
          Show my profile in campus discovery
        </label>
        <p className="muted">
          When off, only your connections and people with a pending request can
          view your profile. Your login email stays private. Only include
          information you want these people to see. Turning discovery off hides
          your campus posts until you enable it again. Your comments still show
          your name.
        </p>
      </Card>
      <div className="stickySave row">
        <small role="status" className={error ? "late" : ""}>
          {error || "Changes are saved together."}
        </small>
        <div className="flex">
          <button type="button" className="outline" onClick={cancel}>
            Cancel
          </button>
          <button className="primary" disabled={busy || pending}>
            {pending ? "Preparing photo…" : busy ? "Saving…" : "Save profile"}
          </button>
        </div>
      </div>
    </form>
  );
}
function Bio({
  p,
  own,
  count,
  edit,
  actions,
}: {
  p: Person;
  own: boolean;
  count: number;
  edit: () => void;
  actions: React.ReactNode;
}) {
  const { campus, open, go } = useApp(),
    d = { ...base, ...p.details },
    score = completion(p);
  const picture = campusImage(campus);
  return (
    <div className="profileLayout">
      <div className="stack">
        <article className="bioCard">
          <div
            className="bioBanner"
            style={{
              backgroundImage:
                'linear-gradient(0deg,#092d27ba,transparent 80%),url("' +
                picture +
                '")',
            }}
          >
            <span>
              <GraduationCap />
              {campus.name}
            </span>
          </div>
          <div className="bioBody">
            <div className="row bioIdentity">
              <Portrait p={p} size={106} />
              {own ? (
                <button className="outline" onClick={edit}>
                  <Pencil /> Edit profile
                </button>
              ) : (
                actions
              )}
            </div>
            <h2>{p.name}</h2>
            <div className="roleLine">
              <ShieldCheck />
              {roleName[p.role]}{" "}
              {stateLabel[p.state] && " · " + stateLabel[p.state]}
            </div>
            <p className="bioLead">{d.headline || d.program || campus.name}</p>
            <div className="flex subdued">
              {d.program && (
                <span>
                  <GraduationCap />
                  {d.program}
                  {d.batch ? " · " + d.batch : ""}
                </span>
              )}
              {d.city && (
                <span>
                  <MapPin />
                  {d.city}
                </span>
              )}
            </div>
            {d.seeking && (
              <span className="seeking">
                <HeartHandshake /> Open to {d.seeking.toLowerCase()}
              </span>
            )}
          </div>
        </article>
        {(d.about || own) && (
          <Card title="About">
            {d.about ? (
              <p className="preline">{d.about}</p>
            ) : (
              <button className="actionButton" onClick={edit}>
                Introduce yourself to your campus <ChevronRight />
              </button>
            )}
          </Card>
        )}
        {sections.map(([k, title]) =>
          d[k].length ? (
            <Card key={k} title={title}>
              {d[k].map((a, i) => (
                <div key={i} className="recordRow">
                  <span className="recordIcon">
                    {k === "education" ? (
                      <GraduationCap />
                    ) : k === "experience" ? (
                      <BriefcaseBusiness />
                    ) : (
                      <NotebookPen />
                    )}
                  </span>
                  <div className="grow">
                    <b>{a.title}</b>
                    {a.detail && <p className="preline">{a.detail}</p>}
                    {a.url && (
                      <a
                        className="actionButton"
                        href={a.url}
                        target="_blank"
                        rel="noreferrer noopener"
                      >
                        Visit link <ArrowUpRight />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </Card>
          ) : null,
        )}
        {own && !d.projects.length && (
          <Card title="Featured work">
            <p className="muted">
              Share a course project, a research finding or a club activity.
            </p>
            <button className="actionButton" onClick={edit}>
              <Plus /> Add your first project
            </button>
          </Card>
        )}
      </div>
      <div className="stack">
        {own && (
          <Card title="Profile progress">
            <h2 className="score">{score.percent}%</h2>
            <progress value={score.percent} max={100} />
            <p className="muted">{score.hint}</p>
            <button className="miniAction" onClick={edit}>
              <LockKeyhole />
              {p.listed
                ? "Visible on campus"
                : "Connections & pending requests"}
              <ChevronRight />
            </button>
          </Card>
        )}
        {own && (
          <button className="networkStat" onClick={() => go("network")}>
            <Users />
            <div className="grow">
              <b>
                {count} {count === 1 ? "connection" : "connections"}
              </b>
              <small>Find people on campus</small>
            </div>
            <ChevronRight />
          </button>
        )}
        {d.skills.length > 0 && (
          <Card title="Skills">
            <Chips values={d.skills} />
          </Card>
        )}
        {d.interests.length > 0 && (
          <Card title="Interests">
            <Chips values={d.interests} />
          </Card>
        )}
        {own && (
          <button className="miniAction" onClick={() => open("role")}>
            <LockKeyhole /> Account & sessions <ChevronRight />
          </button>
        )}
      </div>
    </div>
  );
}
function Conversation({
  peer,
  leave,
  notify,
}: {
  peer: Person;
  leave: () => void;
  notify: () => void;
}) {
  const { u } = useApp();
  const [thread, set] = useState<Thread>({ items: [], older: false }),
    [message, write] = useState(""),
    [busy, lock] = useState(false),
    [error, warn] = useState("");
  const [find, filterMessages] = useState("");
  const end = useRef<HTMLDivElement>(null),
    marker = useRef(0),
    old = useRef(false);
  const ack = useRef(notify);
  ack.current = notify;
  useEffect(() => {
    let active = true,
      reading = false;
    async function poll() {
      if (document.hidden || reading) return;
      reading = true;
      try {
        const data = await call<Thread>("network/messages/" + peer.id);
        if (!active) return;
        const newest = data.items.at(-1)?.id || 0;
        set((t) => {
          if ((t.items.at(-1)?.id || 0) > newest) return t;
          if (!data.items.length) return data;
          const merge = [
            ...t.items.filter((m) => m.id < data.items[0].id),
            ...data.items,
          ];
          return { items: merge, older: old.current ? t.older : data.older };
        });
        if (newest > marker.current) {
          if (
            data.items.some(
              (m) => m.sender === peer.id && m.id > marker.current,
            ) &&
            !document.hidden
          ) {
            await call("network/messages", {
              target: peer.id,
              read_through: newest,
            });
            if (active) ack.current();
          }
          marker.current = newest;
        }
        if (active) warn("");
      } catch (e) {
        if (active) {
          warn((e as Error).message);
          set({ items: [], older: false });
        }
      } finally {
        reading = false;
      }
    }
    poll();
    const socket = new WebSocket(
      (location.protocol === "https:" ? "wss://" : "ws://") +
        location.host +
        "/api/network/live/" +
        peer.id,
    );
    socket.onmessage = () => poll();
    const id = setInterval(poll, 5000);
    const visible = () => {
      if (!document.hidden) poll();
    };
    document.addEventListener("visibilitychange", visible);
    return () => {
      active = false;
      socket.close();
      document.removeEventListener("visibilitychange", visible);
      clearInterval(id);
    };
  }, [peer.id]);
  const last = thread.items.at(-1)?.id;
  useEffect(() => {
    if (last) end.current?.scrollIntoView({ block: "nearest" });
  }, [last]);
  async function earlier() {
    if (busy || !thread.items.length) return;
    lock(true);
    try {
      const data = await call<Thread>(
        "network/messages/" + peer.id + "?before=" + thread.items[0].id,
      );
      old.current = true;
      set((v) => ({ items: [...data.items, ...v.items], older: data.older }));
    } catch (e) {
      warn((e as Error).message);
    } finally {
      lock(false);
    }
  }
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim() || busy) return;
    lock(true);
    try {
      const data = await call<Thread>("network/messages", {
        target: peer.id,
        message,
      });
      set((t) => ({
        items: [
          ...t.items.filter((m) => m.id < data.items[0].id),
          ...data.items,
        ],
        older: old.current ? t.older : data.older,
      }));
      write("");
      filterMessages("");
      warn("");
      notify();
    } catch (e) {
      warn((e as Error).message);
    } finally {
      lock(false);
    }
  }
  return (
    <section className="convo">
      <div className="chatTitle">
        <button
          className="icon"
          onClick={leave}
          aria-label="Close conversation"
        >
          <ArrowLeft />
        </button>
        <Portrait p={peer} size={40} />
        <div className="grow">
          <b>{peer.name}</b>
          <small>Connected · {roleName[peer.role]}</small>
        </div>
      </div>
      <input
        type="search"
        aria-label="Search loaded messages"
        placeholder="Search loaded messages"
        value={find}
        onChange={(e) => filterMessages(e.target.value)}
      />
      <div className="messages" aria-live="polite">
        {thread.older && (
          <button className="actionButton" disabled={busy} onClick={earlier}>
            Load earlier messages
          </button>
        )}
        {!thread.items.length && !error && (
          <div className="noChat">
            <Mail />
            <h3>Start a conversation</h3>
            <small>
              Only you and {peer.name} can open this thread in CampusOne.
            </small>
          </div>
        )}
        {find &&
          !thread.items.some((m) =>
            m.body.toLowerCase().includes(find.toLowerCase()),
          ) && <small>No match in loaded messages.</small>}
        {thread.items
          .filter((m) => m.body.toLowerCase().includes(find.toLowerCase()))
          .map((m) => (
            <div
              key={m.id}
              className={"bubble " + (m.sender === u ? "outgoing" : "")}
            >
              <p>{m.body}</p>
              <small>
                {dateLabel(m.sent_at)}
                {m.sender === u ? (m.seen ? " · Seen" : " · Sent") : ""}
              </small>
            </div>
          ))}
        <div ref={end} />
      </div>
      {error && <div className="notice error">{error}</div>}
      <form onSubmit={send} className="compose">
        <textarea
          maxLength={1200}
          rows={2}
          value={message}
          onChange={(e) => write(e.target.value)}
          placeholder="Write a message…"
          aria-label="Message"
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <button
          className="primary"
          disabled={!message.trim() || busy}
          aria-label="Send message"
        >
          <Send />
        </button>
      </form>
    </section>
  );
}
function displayTime(p: Person) {
  return p.last_message ? Date.parse(p.last_message) : 0;
}
export function Community({
  view,
  initial = 0,
}: {
  view: View;
  initial?: number;
}) {
  const { u, campus, refresh, toast, go } = useApp();
  const [data, set] = useState<Results | null>(null),
    [error, warn] = useState(""),
    [busy, lock] = useState(false),
    [tab, choose] = useState("Discover"),
    [q, query] = useState(""),
    [role, filter] = useState(""),
    [edit, editing] = useState(false),
    [detail, see] = useState(initial),
    [target, writeTo] = useState(0),
    [note, noteText] = useState(""),
    [request, ask] = useState(0),
    [limit, more] = useState(16);
  const counter = useRef(0),
    initialTab = useRef(true);
  async function fetchPeople() {
    const n = ++counter.current;
    try {
      const r = await call<Results>("network");
      if (n === counter.current) {
        if (initialTab.current) {
          if (initial && !r.people.some((p) => p.id === initial))
            toast("This profile is no longer visible.");
          if (r.people.some((p) => p.state === "received")) choose("Requests");
          initialTab.current = false;
        }
        set(r);
        warn("");
      }
    } catch (e) {
      if (n === counter.current) warn((e as Error).message);
    }
  }
  useEffect(() => {
    fetchPeople();
    const id = setInterval(() => {
      if (view !== "profile" && !document.hidden && !edit && !busy && !request)
        fetchPeople();
    }, 9500);
    return () => {
      ++counter.current;
      clearInterval(id);
    };
  }, [edit, busy, request]);
  function sync() {
    fetchPeople();
    refresh().catch(() => {});
  }
  async function act(id: number, action: Action) {
    if (busy) return;
    if (
      (action === "disconnect" || action === "block") &&
      !window.confirm(
        (action === "block"
          ? "Block this person?"
          : "Disconnect from this person?") +
          " Any existing conversation will be removed for both people.",
      )
    )
      return;
    lock(true);
    warn("");
    try {
      const result = await call<Results>("network/connection", {
        target: id,
        action,
        note: action === "request" ? note : "",
      });
      set(result);
      ask(0);
      noteText("");
      if (action !== "accept") see(0);
      toast(
        {
          request: "Request sent",
          accept: "Connection accepted",
          decline: "Request declined",
          withdraw: "Request withdrawn",
          disconnect: "Connection removed",
          block: "Member blocked",
          unblock: "Member unblocked",
        }[action],
      );
      refresh().catch(() => {});
    } catch (e) {
      const text = (e as Error).message;
      toast(text);
      warn(text);
    } finally {
      lock(false);
    }
  }
  const me = data?.people.find((p) => p.id === u);
  if (!me || !data)
    return (
      <div className="notice">
        {error || "Loading your network…"}
        {error && (
          <button className="actionButton" onClick={fetchPeople}>
            Retry
          </button>
        )}
      </div>
    );
  const others = data.people.filter((p) => p.id !== u);
  const incoming = others.filter((p) => p.state === "received");
  const sent = others.filter((p) => p.state === "sent");
  const connected = others
    .filter((p) => p.state === "connected")
    .sort((a, b) => displayTime(b) - displayTime(a));
  const user = data.people.find((p) => p.id === detail);
  const peer = connected.find((p) => p.id === target);
  const contacts = connected.filter((p) =>
    p.name.toLowerCase().includes(q.toLowerCase().trim()),
  );
  const discovery = others
    .filter((p) => p.state === "discover")
    .sort(
      (a, b) =>
        b.mutual - a.mutual || common(me, b).length - common(me, a).length,
    );
  const items = (
    tab === "Connections"
      ? connected
      : tab === "Requests"
        ? [...incoming, ...sent]
        : discovery
  ).filter(
    (p) =>
      (!role || p.role === role) &&
      [
        p.name,
        p.details.headline,
        p.details.program,
        p.details.batch,
        p.details.city,
        p.details.seeking,
        ...tags(p),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  );
  function show(id: number) {
    see(id);
    ask(0);
    noteText("");
    window.scrollTo(0, 0);
  }
  function startChat(id: number) {
    writeTo(id);
    query("");
    window.scrollTo(0, 0);
  }
  function buttons(p: Person) {
    if (p.state === "received")
      return (
        <div className="flex">
          <button
            className="primary"
            disabled={busy}
            onClick={() => act(p.id, "accept")}
          >
            <Check /> Accept
          </button>
          <button
            className="outline"
            disabled={busy}
            onClick={() => act(p.id, "decline")}
          >
            Decline
          </button>
        </div>
      );
    if (p.state === "sent")
      return (
        <button
          className="outline"
          disabled={busy}
          onClick={() => act(p.id, "withdraw")}
        >
          Withdraw request
        </button>
      );
    if (p.state === "connected")
      return (
        <button className="primary" onClick={() => startChat(p.id)}>
          <MessageCircle /> Message
        </button>
      );
    return (
      <button
        className="primary"
        onClick={() => {
          ask(p.id);
          noteText("");
        }}
      >
        <UserPlus /> Connect
      </button>
    );
  }
  function invite(p: Person) {
    return request === p.id ? (
      <div className="invitation stack">
        <label>
          Note for {p.name} (optional)
          <textarea
            rows={2}
            maxLength={240}
            placeholder="What would you like to work on together?"
            value={note}
            onChange={(e) => noteText(e.target.value)}
          />
        </label>
        <small>This person will see your profile with the request.</small>
        <div className="flex">
          <button
            className="primary"
            disabled={busy}
            onClick={() => act(p.id, "request")}
          >
            Send request
          </button>
          <button className="actionButton" onClick={() => ask(0)}>
            Cancel
          </button>
        </div>
      </div>
    ) : null;
  }
  if (view === "inbox" || peer)
    return (
      <div className="stack">
        {view !== "inbox" && (
          <button className="actionButton" onClick={() => writeTo(0)}>
            <ArrowLeft /> Back to network
          </button>
        )}
        <div className={"chatFrame " + (peer ? "reading" : "")}>
          <div className="threadList">
            <div className="threadSearch">
              <input
                type="search"
                value={q}
                onChange={(e) => query(e.target.value)}
                placeholder="Find a connection"
              />
            </div>
            {contacts.map((p) => (
              <button
                key={p.id}
                className={"threadRow " + (p.id === target ? "selected" : "")}
                onClick={() => writeTo(p.id)}
              >
                <Portrait p={p} size={42} />
                <span className="grow">
                  <b>{p.name}</b>
                  <small>
                    {p.last_message
                      ? dateLabel(p.last_message)
                      : "New conversation"}
                  </small>
                </span>
                {p.unread > 0 && <span className="countTag">{p.unread}</span>}
              </button>
            ))}
            {!contacts.length && (
              <div className="noChat">
                <Users />
                <p>
                  {q
                    ? "No matching connections."
                    : "Make a connection to start messaging."}
                </p>
                <button className="actionButton" onClick={() => go("network")}>
                  My network
                </button>
              </div>
            )}
          </div>
          {peer ? (
            <Conversation
              key={peer.id}
              peer={peer}
              leave={() => writeTo(0)}
              notify={sync}
            />
          ) : (
            <div className="noChat conversationHint">
              <MessageCircle />
              <h2>Messages</h2>
              <p>Choose a connection to open a conversation.</p>
            </div>
          )}
        </div>
      </div>
    );
  if (view === "profile") {
    if (edit)
      return (
        <Editor
          p={me}
          cancel={() => editing(false)}
          done={(v) => {
            set({
              ...data,
              people: data.people.map((a) => (a.id === u ? v : a)),
            });
            editing(false);
            toast("Profile saved");
            sync();
            window.scrollTo(0, 0);
          }}
        />
      );
    return (
      <Bio
        own
        p={me}
        count={connected.length}
        actions={null}
        edit={() => editing(true)}
      />
    );
  }
  if (user && user.id !== u)
    return (
      <div className="stack">
        <button className="actionButton" onClick={() => show(0)}>
          <ArrowLeft /> Back to network
        </button>
        {user.note && <p className="notice preline">{user.note}</p>}
        {invite(user)}
        <Bio
          p={user}
          own={false}
          count={0}
          edit={() => {}}
          actions={buttons(user)}
        />
        <div className="flex">
          {user.state === "connected" && (
            <button
              disabled={busy}
              className="outline"
              onClick={() => act(user.id, "disconnect")}
            >
              Remove connection
            </button>
          )}
          <button
            className="actionButton"
            disabled={busy}
            onClick={() => act(user.id, "block")}
          >
            Block this member
          </button>
        </div>
      </div>
    );
  return (
    <div className="stack">
      <section className="networkWelcome">
        <div className="grow">
          <h2>{campus.name}</h2>
          <p>
            {me.listed
              ? "Your profile is visible to campus members in this network."
              : "You’re hidden from discovery. Turn it on in your profile to be found."}
          </p>
        </div>
        <button className="outline" onClick={() => go("profile")}>
          <Portrait p={me} size={28} /> My profile
        </button>
      </section>
      {error && (
        <div role="alert" className="notice error">
          {error}
        </div>
      )}
      <div className="tabs catalogTabs">
        {[
          ["Discover", discovery.length],
          ["Requests", incoming.length + sent.length],
          ["Connections", connected.length],
          ["Blocked", data.blocked.length],
        ].map(([t, n]) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              choose(String(t));
              query("");
              filter("");
              more(16);
              ask(0);
            }}
          >
            {t} · {n}
          </button>
        ))}
      </div>
      {tab === "Blocked" ? (
        <Card title="Blocked members">
          {data.blocked.map((p) => (
            <div key={p.id} className="listrow">
              <b className="grow">{p.name}</b>
              <button
                className="outline"
                disabled={busy}
                onClick={() => act(p.id, "unblock")}
              >
                Unblock
              </button>
            </div>
          ))}
          {!data.blocked.length && <p>No blocked members.</p>}
        </Card>
      ) : (
        <>
          <div className="networkSearch">
            <input
              type="search"
              value={q}
              onChange={(e) => query(e.target.value)}
              placeholder="Search by name, degree, skill or goal"
              aria-label="Search members"
            />
            <select
              aria-label="Member type"
              value={role}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">All members</option>
              {Object.entries(roleName).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <button className="outline" onClick={sync}>
              Refresh
            </button>
          </div>
          {!items.length && (
            <div className="noChat panel">
              <Users />
              <h3>
                {q || role
                  ? "No matches"
                  : tab === "Requests"
                    ? "No pending invitations"
                    : tab === "Discover"
                      ? "No new profiles to show"
                      : "Your network starts here"}
              </h3>
              <p>
                {q || role
                  ? "Try another name or skill."
                  : tab === "Discover"
                    ? "Students, mentors and alumni who turn on campus discovery will appear here."
                    : "Open Discover to find people on your campus."}
              </p>
            </div>
          )}
          <div className="memberGrid">
            {items.slice(0, limit).map((p) => (
              <article className="memberCard" key={p.id}>
                <div className="memberHead">
                  <button onClick={() => show(p.id)}>
                    <Portrait p={p} size={62} />
                  </button>
                  <span className="badge">{roleName[p.role]}</span>
                </div>
                <button className="memberName" onClick={() => show(p.id)}>
                  {p.name}
                </button>
                <p>{p.details.headline || p.details.program || campus.name}</p>
                <small>
                  {stateLabel[p.state] ||
                    [p.details.program, p.details.batch]
                      .filter(Boolean)
                      .join(" · ")}
                </small>
                {p.note && <p className="notice preline">{p.note}</p>}
                {p.details.seeking && (
                  <b className="openFor">
                    Open to {p.details.seeking.toLowerCase()}
                  </b>
                )}
                {p.mutual > 0 && (
                  <small>
                    {p.mutual} mutual connection{p.mutual === 1 ? "" : "s"}
                  </small>
                )}
                {!!common(me, p).length && (
                  <small>
                    {common(me, p).length} shared ·{" "}
                    {common(me, p).slice(0, 3).join(", ")}
                  </small>
                )}
                <Chips values={tags(p).slice(0, 4)} />
                {request === p.id ? (
                  invite(p)
                ) : (
                  <div className="memberActions">
                    {buttons(p)}
                    <button className="actionButton" onClick={() => show(p.id)}>
                      View profile
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
          {items.length > limit && (
            <button className="outline" onClick={() => more(limit + 16)}>
              Show more
            </button>
          )}
        </>
      )}
    </div>
  );
}
