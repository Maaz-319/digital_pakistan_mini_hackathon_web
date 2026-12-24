"use client";
import { Notices } from "./Office";
import React, { useEffect, useRef, useState } from "react";
import {
  UserRound,
  Newspaper,
  Network,
  MessagesSquare,
  LayoutDashboard,
  MapPin,
  LibraryBig,
  ShieldCheck,
  GraduationCap,
  BookOpen,
  Users,
  MessageCircle,
  HeartHandshake,
  Utensils,
  Backpack,
  CalendarDays,
  Building2,
  Search,
  Wrench,
  Moon,
  Sun,
  Bell,
  ChevronDown,
  Menu,
  X,
  Plus,
  QrCode,
  ClipboardCheck,
  HandHeart,
  Compass,
  Check,
  Settings2,
} from "lucide-react";
import { people, seed, Data } from "./data";
import { Ctx, Modal, Empty } from "./ui";
import { Reports, ReportFlow } from "./Reports";
import { Groups, Loans } from "./Clubs";
import { Food, Exchange, Events } from "./Life";
import { Support, Ask, Admin, Explore } from "./Guide";
import { Settings, campusArt, Info } from "./Campus";
import { Profile } from "./Access";
import { read, call, install, commit, Snapshot } from "./store";
import { Community, Portrait } from "./Community";
import { Feed, FeedAlerts } from "./Feed";
const routes = {
  feed: ["Campus feed", "کیمپس فیڈ", Newspaper],
  profile: ["My profile", "میرا تعارف", UserRound],
  network: ["My network", "میرے رابطے", Network],
  inbox: ["Messages", "پیغامات", MessagesSquare],
  home: ["Overview", "جائزہ", LayoutDashboard],
  reports: ["Report & Resolve", "رپورٹ اور حل", ClipboardCheck],
  food: ["Campus Food", "کیفے", Utensils],
  items: ["Lost & Found", "گمشدہ اشیا", Backpack],
  events: ["Events & Volunteering", "تقریبات", CalendarDays],
  groups: ["Societies & Study", "سوسائٹیز", Users],
  loans: ["Resource Exchange", "وسائل کا تبادلہ", BookOpen],
  help: ["HumRaah", "ہمراہ", HeartHandshake],
  explore: ["Explore", "جامعات", Compass],
  ask: ["Ask a Senior", "سینئر سے پوچھیں", MessageCircle],
  campus: ["Campus settings", "کیمپس کی ترتیبات", Building2],
  inactive: ["My campus", "میرا کیمپس", Building2],
  admin: ["Administration", "انتظامیہ", Settings2],
} as const;
type Page = keyof typeof routes;
const student: Page[] = [
  "home",
  "feed",
  "profile",
  "network",
  "inbox",
  "reports",
  "food",
  "items",
  "events",
  "groups",
  "loans",
  "help",
  "explore",
  "ask",
];
const panels: Record<string, Page[]> = {
  student,
  senior: student,
  applicant: ["explore", "ask", "help"],
  facilities: ["reports"],
  alumni: ["profile", "feed", "network", "inbox", "ask", "help", "explore"],
  cafe: ["food"],
  organizer: ["events", "groups"],
  admin: ["admin", "campus", "reports", "groups", "events"],
};
export default function Dashboard({
  initial,
  info,
}: {
  initial: Snapshot;
  info: Info;
}) {
  const [snap, setSnap] = useState(initial);
  const u = snap.account.id,
    role = snap.account.role,
    campus = snap.campus,
    views = panels[role].filter((k) => !campus.disabled.includes(k));
  if (!views.length) views.push("inactive");
  const currentCampus = useRef(campus);
  currentCampus.current = campus;
  const listing = info.directory.find((a) => a.code === campus.directory_code);
  const tone = useRef<AudioContext | null>(null);
  const [audible, setAudio] = useState(false);
  const lastNote = useRef(snap.data.notes.length);
  function chime() {
    const ctx = tone.current;
    if (!ctx) return;
    const osc = ctx.createOscillator(),
      amp = ctx.createGain();
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.frequency.value = 660;
    amp.gain.value = 0.065;
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.38);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  }
  async function refresh() {
    setSnap(await read());
  }
  const [page, nav] = useState<Page>(views[0]),
    [modal, show] = useState(""),
    [idx, index] = useState(-1),
    [drawer, menu] = useState(false),
    [msg, toast] = useState(""),
    [q, search] = useState(""),
    [dark, theme] = useState(false),
    [ur, lang] = useState(false),
    [ready, loaded] = useState(false),
    [err, error] = useState(false);
  const busy = useRef(false),
    visible = useRef("");
  visible.current = modal;
  const db = snap.data,
    t = (a: string, b: string) => (ur ? b : a);

  const notes = db.notes.filter((x) => x.who.includes(u));
  function open(m: string, i = -1) {
    toast("");
    index(i);
    show(m);
    menu(false);
    search("");
  }
  function close() {
    show("");
    if (!busy.current)
      read()
        .then((s) => setSnap((a) => (a.version < s.version ? s : a)))
        .catch(() => error(true));
  }
  const [destination, target] = useState(0);
  function visit(k: string, id: number) {
    go(k);
    target(id);
  }
  function go(k: string) {
    target(0);
    if (views.includes(k as Page)) nav(k as Page);
    else toast("You do not have access to this service.");
    menu(false);
    close();
    window.scrollTo(0, 0);
  }
  async function perform(
    op: string,
    fields: Record<string, unknown> = {},
    success = "Saved",
  ) {
    if (busy.current) return false;
    busy.current = true;
    try {
      const next = await call<Snapshot>("workspace", {
        ...(["groups", "events", "loans"].includes(op)
          ? { module: op, index: fields.index ?? -1, value: fields }
          : { module: "services", value: { ...fields, op } }),
        version: snap.version,
      });
      setSnap(install(next));
      show("");
      toast(success);
      return true;
    } catch (e) {
      toast((e as Error).message);
      try {
        setSnap(await read());
      } catch {
        error(true);
      }
      return false;
    } finally {
      busy.current = false;
    }
  }
  async function save(fn: (d: Data) => void, message = "Saved") {
    if (busy.current) return;
    busy.current = true;
    try {
      const data = structuredClone(db);
      fn(data);
      const newSnapshot = await commit(snap, data);
      setSnap(newSnapshot);
      close();
      toast(message);
    } catch (e) {
      toast((e as Error).message);
      try {
        setSnap(await read());
        close();
      } catch {
        error(true);
      }
    } finally {
      busy.current = false;
    }
  }
  useEffect(() => {
    let live = true;
    const studentRole = ["student", "senior"].includes(role);
    function room() {
      const m = location.hash.match(/^#(?:campus=(\d+)&)?room=(\d+)$/);
      if (m) {
        if (Number(m[1] || 1) !== currentCampus.current.id) {
          toast("This QR label belongs to another university.");
          return;
        }
        if (!views.includes("reports") || !currentCampus.current.rooms[+m[2]])
          return;
        nav("reports");
        open(studentRole ? "report" : "qr", Number(m[2]));
      }
    }
    async function update(initial = false) {
      if (busy.current || (!initial && visible.current)) return;
      try {
        const a = await read();
        if (!live || busy.current || (!initial && visible.current)) return;
        if (a.account.id !== u || a.account.role !== role) {
          location.reload();
          return;
        }
        const first = a.data.notes[0];
        if (
          !initial &&
          first &&
          !first.seen.includes(u) &&
          a.data.notes.length > lastNote.current
        ) {
          toast(first.text);
          chime();
        }
        lastNote.current = a.data.notes.length;
        setSnap(a);
        error(false);
        if (initial) {
          theme(localStorage.getItem("campus.dark") === "yes");
          lang(localStorage.getItem("campus.ur") === "yes");
          room();
          loaded(true);
        }
      } catch {
        error(true);
      }
    }
    update(true);
    const tick = () => update();
    const id = setInterval(tick, 7000);
    window.addEventListener("storage", tick);
    window.addEventListener("hashchange", room);
    return () => {
      live = false;
      tone.current?.close();
      tone.current = null;
      if (id) clearInterval(id);
      window.removeEventListener("storage", tick);
      window.removeEventListener("hashchange", room);
    };
  }, []);
  useEffect(() => {
    if (!views.includes(page)) {
      nav(views[0]);
      close();
    }
  }, [u, role, campus.revision]);
  useEffect(() => {
    if (msg) {
      const timer = setTimeout(() => toast(""), 2800);
      return () => clearTimeout(timer);
    }
  }, [msg]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") menu(false);
      if ((e.ctrlKey || e.metaKey) && e.key === "k" && !modal) {
        e.preventDefault();
        open("search");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [modal]);
  if (!ready)
    return (
      <div className="loading">
        {err
          ? "Unable to connect. Check the server and reload."
          : "Opening CampusOne…"}
      </div>
    );
  const title = (k: Page) => routes[k][ur ? 1 : 0];
  const match = views.filter((k) =>
    routes[k].join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  const found =
    views.includes("reports") && q
      ? db.issues.filter((i) =>
          (i.title + i.place + i.id).toLowerCase().includes(q.toLowerCase()),
        )
      : [];
  const group = (label: string, pages: Page[]) => {
    const selected = pages.filter((k) => views.includes(k));
    return selected.length ? (
      <div className="section">
        <div className="eyebrow">{label}</div>
        {selected.map((k) => {
          const Icon = routes[k][2];
          return (
            <button
              className={"nav " + (page === k ? "active" : "")}
              key={k}
              onClick={() => go(k)}
            >
              <Icon />
              {title(k)}
              {k === "help" && snap.support_unread > 0 && (
                <span className="countTag">{snap.support_unread}</span>
              )}
              {k === "network" && !!snap.network?.incoming && (
                <span className="countTag">{snap.network.incoming}</span>
              )}
              {k === "inbox" && !!snap.network?.unread && (
                <span className="countTag">{snap.network.unread}</span>
              )}
            </button>
          );
        })}
      </div>
    ) : null;
  };
  const act = (k: Page, sub: string, color: string) => {
    if (!views.includes(k)) return null;
    const I = routes[k][2];
    return (
      <button key={k} onClick={() => go(k)} className="shortcut">
        <span className={"tile " + color}>
          <I />
        </span>
        <div>
          <b>{title(k)}</b>
          <small>{sub}</small>
        </div>
      </button>
    );
  };
  const add = (
    <button className="primary" onClick={() => open("report")}>
      <Plus />
      {t("Report an issue", "مسئلہ درج کریں")}
    </button>
  );
  return (
    <Ctx.Provider
      value={{
        info,
        campus,
        staff: snap.staff,
        services: snap.services,
        perform,
        refresh,
        role,
        msg,
        db,
        u,
        go,
        open,
        modal,
        idx,
        close,
        save,
        toast,
        ur,
      }}
    >
      <div
        className={"app" + (dark ? " dark" : "")}
        data-theme={campus.theme}
        dir={ur ? "rtl" : "ltr"}
        lang={ur ? "ur" : "en"}
      >
        {drawer && (
          <button
            aria-label="Dismiss menu"
            className="scrim"
            onClick={() => menu(false)}
          />
        )}
        <aside className={drawer ? "shown" : ""}>
          <div className="brand">
            <span className="logo">
              <GraduationCap />
            </span>
            CampusOne
            <button className="icon mobile" onClick={() => menu(false)}>
              <X />
            </button>
          </div>
          <nav>
            {group(t("Workspace", "میرا کیمپس"), [
              "home",
              "admin",
              "campus",
              "inactive",
              "reports",
              "food",
              "items",
            ])}
            {group(t("Community", "برادری"), [
              "feed",
              "profile",
              "network",
              "inbox",
            ])}
            {group(t("Student life", "طلبہ"), [
              "events",
              "groups",
              "loans",
              "help",
            ])}
            {group(t("Admissions", "داخلے"), ["explore", "ask"])}
          </nav>
          <div className="foot">
            <button
              className="user"
              aria-label="My account"
              onClick={() => open("role")}
            >
              {snap.network?.avatar ? (
                <Portrait
                  p={{
                    id: u,
                    name: snap.account.name,
                    avatar: snap.network.avatar,
                  }}
                  size={36}
                />
              ) : (
                <span className="avatar">{people[u][2]}</span>
              )}
              <span className="grow">
                <b>{people[u][0]}</b>
                <small>{people[u][1]}</small>
              </span>
              <ChevronDown />
            </button>
          </div>
        </aside>
        <div className="workspace">
          <header>
            <button
              aria-label="Open navigation"
              className="icon mobile"
              onClick={() => menu(true)}
            >
              <Menu />
            </button>
            <div className="flex campus">
              <Building2 />
              <b>
                {listing?.short || campus.name}
                {!(listing?.short || campus.name).includes(campus.city) && (
                  <span className="desktop">, {campus.city}</span>
                )}
              </b>
            </div>
            <button
              className="search"
              aria-label="Search campus"
              onClick={() => open("search")}
            >
              <Search />
              <span>{t("Search campus", "تلاش کریں")}</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              className="icon"
              onClick={() => {
                lang(!ur);
                localStorage.setItem("campus.ur", ur ? "no" : "yes");
              }}
            >
              {ur ? "EN" : "اردو"}
            </button>
            <button
              className="icon desktop"
              aria-label="Change theme"
              onClick={() => {
                theme(!dark);
                localStorage.setItem("campus.dark", dark ? "no" : "yes");
              }}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              className="icon"
              aria-label="Notifications"
              onClick={() => open("notes")}
            >
              <Bell />
              {(snap.support_unread ||
                snap.feed_unread ||
                snap.network?.incoming ||
                snap.network?.unread ||
                notes.some((n) => !n.seen.includes(u))) && <i />}
            </button>
            <button
              className="role"
              aria-label="Account settings"
              onClick={() => open("role")}
            >
              {snap.network?.avatar ? (
                <Portrait
                  p={{
                    id: u,
                    name: snap.account.name,
                    avatar: snap.network.avatar,
                  }}
                  size={36}
                />
              ) : (
                <span className="avatar">{people[u][2]}</span>
              )}
              <span className="desktop">Account</span>
              <ChevronDown />
            </button>
          </header>
          <main>
            {err && (
              <div className="notice">
                Unable to sync. Reconnect before making changes.
              </div>
            )}
            {campus.notice && (
              <div className="announcement">
                <Bell />
                <div>
                  <strong>{campus.name} · Announcement</strong>
                  <p>{campus.notice}</p>
                </div>
              </div>
            )}
            {page === "home" ? (
              <>
                <div className="hero" style={campusArt(campus)}>
                  <div className="eyebrow">
                    {listing?.short || campus.name} ·{" "}
                    {new Date().toLocaleDateString(ur ? "ur-PK" : "en-GB", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })}
                  </div>
                  <h1>
                    {ur
                      ? "خوش آمدید، " + people[u][0]
                      : "Hello, " + people[u][0] + "!"}
                  </h1>
                  <p>
                    {campus.headline ||
                      t(
                        "What’s happening on campus today?",
                        "آج کیمپس میں کیا ہو رہا ہے؟",
                      )}
                  </p>
                  <div className="flex">
                    {add}
                    <button className="outline" onClick={() => open("qr")}>
                      <QrCode />
                      {t("Room QR", "کمرہ")}
                    </button>
                  </div>
                </div>
                {snap.network && (
                  <button
                    className="socialLaunch"
                    onClick={() =>
                      go(
                        snap.network?.unread
                          ? "inbox"
                          : snap.network?.incoming
                            ? "network"
                            : snap.network?.revision
                              ? "network"
                              : "profile",
                      )
                    }
                  >
                    <Portrait
                      p={{
                        id: u,
                        name: snap.account.name,
                        avatar: snap.network.avatar,
                      }}
                      size={44}
                    />
                    <span className="grow">
                      <b>
                        {snap.network.unread
                          ? "Read your messages"
                          : snap.network.incoming
                            ? "Review connection requests"
                            : snap.network.revision
                              ? "Explore your network"
                              : "Build your student profile"}
                      </b>
                      <small>
                        {snap.network.unread
                          ? snap.network.unread + " unread"
                          : snap.network.incoming
                            ? snap.network.incoming + " pending · Open Requests"
                            : snap.network.revision
                              ? snap.network.connected +
                                " connected · Find people who share your interests"
                              : "Showcase projects, list your skills and meet classmates."}
                      </small>
                    </span>
                    <Network />
                  </button>
                )}
                <div className="shortcuts">
                  {act("food", t("Compare menus", "مینیو دیکھیں"), "amber")}
                  {act(
                    "items",
                    t("Find belongings", "اشیا تلاش کریں"),
                    "lilac",
                  )}
                  {act("help", t("Meet a mentor", "رہنمائی لیں"), "mint")}
                  {act("groups", t("Join a group", "گروپ میں شامل ہوں"), "sky")}
                </div>
                <div className="pair">
                  <Reports home />
                  {views.includes("events") && <Events home />}
                </div>
              </>
            ) : (
              <>
                <div className="row pagehead">
                  <div>
                    <div className="eyebrow">
                      {people[u][0]} · {people[u][1]}
                    </div>
                    <h1>{title(page)}</h1>
                  </div>
                  {page === "reports" &&
                    ["student", "senior"].includes(role) &&
                    add}
                </div>
                {page === "feed" ? (
                  <Feed
                    key={"feed" + destination}
                    initial={destination}
                    listed={!!snap.network?.listed}
                    connected={snap.network?.connected || 0}
                    visit={(id) => visit("network", id)}
                  />
                ) : page === "profile" ||
                  page === "network" ||
                  page === "inbox" ? (
                  <Community
                    key={page + destination}
                    view={page}
                    initial={destination}
                  />
                ) : page === "campus" ? (
                  <Settings key={campus.revision} />
                ) : page === "inactive" ? (
                  <div className="notice">
                    The university has paused your services. Your account
                    remains active.
                  </div>
                ) : page === "reports" ? (
                  <Reports />
                ) : page === "food" ? (
                  <Food />
                ) : page === "items" || page === "loans" ? (
                  page === "loans" ? (
                    <Loans />
                  ) : (
                    <Exchange />
                  )
                ) : page === "events" ? (
                  <Events />
                ) : page === "groups" ? (
                  <Groups />
                ) : page === "explore" ? (
                  <Explore />
                ) : page === "ask" ? (
                  <Ask />
                ) : page === "help" ? (
                  <Support unread={snap.support_unread} />
                ) : (
                  <Admin />
                )}
              </>
            )}
          </main>
        </div>
        {["report", "qr", "issue"].includes(modal) && (
          <ReportFlow key={modal + idx} />
        )}
        {modal === "role" && (
          <Profile
            onProfile={snap.network ? () => go("profile") : undefined}
            account={snap.account}
            info={info}
          />
        )}
        {modal === "notes" && (
          <Modal title="Notifications">
            <button
              className="outline"
              onClick={() => {
                if (tone.current) {
                  tone.current.close();
                  tone.current = null;
                  setAudio(false);
                } else {
                  try {
                    tone.current = new AudioContext();
                    tone.current.resume();
                    chime();
                    setAudio(true);
                  } catch {
                    toast("Sound unavailable in this browser.");
                  }
                }
              }}
            >
              {audible ? "Mute this tab" : "Enable alert sound in this tab"}
            </button>
            {snap.support_unread > 0 && (
              <button className="outline" onClick={() => go("help")}>
                HumRaah activity · {snap.support_unread}
              </button>
            )}
            {!!snap.network?.incoming && (
              <button className="outline" onClick={() => go("network")}>
                Connection requests · {snap.network.incoming}
              </button>
            )}
            {!!snap.network?.unread && (
              <button className="outline" onClick={() => go("inbox")}>
                Unread messages · {snap.network.unread}
              </button>
            )}
            {snap.network && <FeedAlerts visit={(id) => visit("feed", id)} />}
            <Notices />
          </Modal>
        )}
        {modal === "search" && (
          <Modal title="Search campus">
            <input
              autoFocus
              placeholder="Find a service, room or case"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            <div>
              {match.map((k) => (
                <button className="listrow" key={k} onClick={() => go(k)}>
                  {title(k)}
                </button>
              ))}
              {found.map((i) => (
                <button
                  className="listrow"
                  key={i.id}
                  onClick={() => open("issue", i.id)}
                >
                  #{i.id} · {i.place} · {i.title}
                </button>
              ))}
              {!found.length && !match.length && <Empty>No results</Empty>}
            </div>
          </Modal>
        )}
        {msg && !modal && (
          <div className="toast" role="status">
            {msg}
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}
