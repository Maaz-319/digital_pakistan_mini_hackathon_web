import React, { useEffect, useState, useRef } from "react";
import { MessageCircle, HeartHandshake, Send, ShieldCheck } from "lucide-react";
import { call } from "./store";
import { Card, Empty, useApp } from "./ui";

type Volunteer = {
  id: number;
  kind: string;
  name: string;
  intro: string;
  languages: string;
  status: string;
  revision: number;
};
type Chat = {
  id: number;
  other: number;
  name: string;
  outgoing: boolean;
  accepted: boolean;
  unread: boolean;
  kind: string;
};
type Overview = {
  profiles: Volunteer[];
  chats: Chat[];
  mine?: Volunteer;
  kind: string;
};
type Message = { id: number; mine: boolean; body: string; sent: string };
function Profile({ person: p }: { person: Volunteer }) {
  return (
    <>
      <div className="flex">
        <span className="listenerIcon">
          <HeartHandshake />
        </span>
        <div className="grow">
          <h3>{p.name}</h3>
          <small>
            {p.kind} · {p.languages}
          </small>
        </div>
      </div>
      <p>{p.intro}</p>
    </>
  );
}

export function Listeners({ admin = false }: { admin?: boolean }) {
  const { refresh, role, ur } = useApp();
  const [data, set] = useState<Overview>(),
    [err, warn] = useState(""),
    [busy, lock] = useState(false),
    [selected, open] = useState(0),
    [filter, choose] = useState("All"),
    [messages, show] = useState<Message[]>([]),
    [draft, write] = useState(""),
    [notice, say] = useState("");
  const generation = useRef(0);
  const chat = data?.chats?.find((c) => c.id === selected && c.accepted);
  const last = messages.at(-1)?.id || 0;
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [last, selected]);
  async function load(id: number) {
    const request = ++generation.current;
    try {
      const next = await call<Overview>("humraah");
      if (request !== generation.current) return;
      set(next);
      const selectedChat = next.chats?.find((c) => c.id === id && c.accepted);
      if (selectedChat) {
        const rows = await call<Message[]>("humraah/" + id);
        if (request !== generation.current) return;
        show(rows);
        if (selectedChat.unread) {
          await call("humraah", {
            op: "seen",
            id,
            revision: rows.at(-1)?.id || 0,
          });
          await refresh();
        }
      } else if (id) {
        open(0);
        show([]);
        write("");
      }
    } catch (e) {
      if (request === generation.current) {
        warn((e as Error).message);
        set(undefined);
        show([]);
      }
    }
  }
  useEffect(() => {
    load(selected);
    const timer = window.setInterval(
      () => {
        if (!document.hidden) load(selected);
      },
      selected ? 4500 : 12000,
    );
    return () => {
      generation.current++;
      clearInterval(timer);
    };
  }, [selected]);
  function enter(id: number) {
    show([]);
    write("");
    open(id);
    say("");
    warn("");
  }
  async function act(op: string, id = 0, extra: Record<string, unknown> = {}) {
    if (busy) return;
    if (
      op === "pause" &&
      !confirm(
        "Remove this listing and clear all of its requests and conversations for both sides?",
      )
    )
      return;
    if (
      op === "close" &&
      !confirm(
        "End this request or chat? Any messages will be deleted for both people.",
      )
    )
      return;
    if (
      op === "block" &&
      !confirm(
        "End this chat, delete its messages and block future HumRaah contact with this person?",
      )
    )
      return;
    warn("");
    say("");
    lock(true);
    try {
      await call("humraah", { op, id, ...extra });
      let next = selected;
      if (op === "send") write("");
      if (op === "accept") {
        next = id;
        enter(id);
      }
      if (op === "close" || op === "block" || op === "pause") {
        next = 0;
        enter(0);
      }
      if (op === "request")
        say("Request sent. You can start chatting once they accept.");
      if (op === "apply") say("Your profile is waiting for campus approval.");
      await load(next);
      await refresh();
    } catch (e) {
      warn((e as Error).message);
      await load(selected);
    } finally {
      lock(false);
    }
  }
  const retry = (
    <button
      className="actionButton"
      disabled={busy}
      onClick={() => {
        warn("");
        load(selected);
      }}
    >
      Refresh
    </button>
  );
  const alert = err ? (
    <div className="notice error" role="alert">
      {err}
    </div>
  ) : notice ? (
    <div className="notice" role="status">
      {notice}
    </div>
  ) : null;
  if (!data)
    return (
      <Card
        title={admin ? "Listener approvals" : "Talk to someone"}
        extra={retry}
      >
        {alert || "Loading…"}
      </Card>
    );
  if (admin)
    return (
      <Card title="Listener approvals" extra={retry}>
        <p>
          Confirm the person’s identity and suitability before approval. Verify
          a teacher’s current appointment with the department. Messages stay out
          of this panel.
        </p>
        {alert}
        {!data.profiles.length && <Empty>No listener profiles yet.</Empty>}
        {data.profiles.map((p) => (
          <section className="entry stack" key={p.id}>
            <Profile person={p} />
            <small>
              Member #{p.id} · {p.status}
            </small>
            <div className="flex">
              {p.status === "Pending" && (
                <>
                  <button
                    disabled={busy}
                    className="primary"
                    onClick={() =>
                      act("approve", p.id, { revision: p.revision })
                    }
                  >
                    Approve listener
                  </button>
                  <button
                    disabled={busy}
                    className="outline"
                    onClick={() =>
                      act("decline", p.id, { revision: p.revision })
                    }
                  >
                    Decline
                  </button>
                </>
              )}
              {p.status === "Approved" && (
                <button
                  disabled={busy}
                  className="outline"
                  onClick={() => act("pause", p.id, { revision: p.revision })}
                >
                  Pause listener
                </button>
              )}
            </div>
          </section>
        ))}
      </Card>
    );
  const people = data.profiles.filter(
    (p) => filter === "All" || p.kind === filter,
  );
  const current = data.mine;
  if (chat)
    return (
      <Card
        title={chat.name}
        extra={
          <button
            className="actionButton"
            disabled={busy}
            onClick={() => enter(0)}
          >
            All conversations
          </button>
        }
      >
        <small>
          HumRaah · {chat.outgoing ? chat.kind : "Listening"} · Latest 100
          messages
        </small>
        <p>
          Only the two participants can open this chat in CampusOne. Messages
          are stored on the server until either person ends the chat. Keep
          sensitive details out.
        </p>
        {alert}
        <div
          className="listenerLog"
          ref={list}
          role="log"
          aria-label="Chat messages"
        >
          {!messages.length && (
            <Empty>Request accepted. Say hello when you’re ready.</Empty>
          )}
          {messages.map((m) => (
            <div
              key={m.id}
              className={"listenerLine" + (m.mine ? " mine" : "")}
            >
              <small>
                {m.mine ? "You" : chat.name} ·{" "}
                {new Date(m.sent).toLocaleString()}
              </small>
              <span>{m.body}</span>
            </div>
          ))}
        </div>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            act("send", chat.id, { text: draft });
          }}
        >
          <label>
            Message
            <textarea
              required
              maxLength={1000}
              value={draft}
              disabled={busy}
              onChange={(e) => write(e.target.value)}
              placeholder="Hi, could we talk for a few minutes?"
            />
          </label>
          <div className="flex">
            <button className="primary" disabled={busy || !draft.trim()}>
              <Send />
              Send message
            </button>
            <button
              type="button"
              className="outline"
              disabled={busy}
              onClick={() => act("close", chat.id)}
            >
              End chat
            </button>
            <button
              type="button"
              className="outline"
              disabled={busy}
              onClick={() => act("block", chat.id)}
            >
              Block contact
            </button>
          </div>
        </form>
      </Card>
    );
  return (
    <div className="stack">
      <Card title={ur ? "کسی سے بات کریں" : "Talk to someone"} extra={retry}>
        <p>
          {role === "applicant"
            ? "Teacher volunteers can apply here. After campus approval, requests appear in this inbox. Students can verify enrolment in My account to find a listener."
            : ur
              ? "درخواست میں صرف آپ کا نام بتایا جائے گا۔ قبول ہونے کے بعد آپ پیغام بھیج سکتے ہیں۔"
              : "Choose someone from your campus. A request shares your name only. You can send messages after they accept."}
        </p>
        <small>
          Volunteers may reply later. This inbox is for informal support and is
          not monitored for emergencies.
        </small>
        {alert}
        {data.chats.map((c) => (
          <section key={c.id} className="entry stack">
            <div>
              <b>{c.name}</b>
              <small>
                {c.accepted
                  ? c.unread
                    ? "New activity"
                    : "Chat open"
                  : c.outgoing
                    ? "Awaiting reply"
                    : "Would like to talk"}
              </small>
            </div>
            <div className="flex">
              {c.accepted ? (
                <button
                  disabled={busy}
                  className="primary"
                  onClick={() => enter(c.id)}
                >
                  <MessageCircle />
                  Open chat
                </button>
              ) : (
                <>
                  {!c.outgoing && (
                    <button
                      disabled={busy}
                      className="primary"
                      onClick={() => act("accept", c.id)}
                    >
                      Accept request
                    </button>
                  )}
                  <button
                    disabled={busy}
                    className="outline"
                    onClick={() => act("close", c.id)}
                  >
                    {c.outgoing ? "Cancel request" : "Decline"}
                  </button>
                </>
              )}
              <button
                disabled={busy}
                className="outline"
                onClick={() => act("block", c.id)}
              >
                Block contact
              </button>
            </div>
          </section>
        ))}
        {role !== "applicant" && (
          <>
            <div className="tabs">
              {["All", "Peer", "Senior", "Teacher", "Alumni"].map((k) => (
                <button
                  key={k}
                  aria-pressed={filter === k}
                  onClick={() => choose(k)}
                >
                  {k}
                </button>
              ))}
            </div>
            <div className="listenerGrid">
              {people.map((p) => {
                const c = data.chats.find((x) => x.other === p.id);
                return (
                  <article className="listenerCard" key={p.id}>
                    <Profile person={p} />
                    <button
                      className="actionButton"
                      disabled={busy || (!!c && !c.accepted)}
                      onClick={() => (c ? enter(c.id) : act("request", p.id))}
                    >
                      <MessageCircle />
                      {c?.accepted
                        ? "Open chat"
                        : c
                          ? "Request pending"
                          : "Request a chat"}
                    </button>
                  </article>
                );
              })}
            </div>
            {!people.length && (
              <Empty>
                No approved listeners in this category yet. Try another group or
                see Professional support under Support.
              </Empty>
            )}
          </>
        )}
      </Card>
      <Card title={current ? "Your listener profile" : "Volunteer to listen"}>
        <p>
          <ShieldCheck /> {data.kind} · The campus office reviews applications.
          Your name, languages and introduction appear in the directory after
          approval.
        </p>
        {current && (
          <small>
            {current.status} · {current.intro}
          </small>
        )}
        {current && ["Approved", "Pending"].includes(current.status) ? (
          <button
            className="outline"
            disabled={busy}
            onClick={() => act("pause")}
          >
            {current.status === "Pending"
              ? "Withdraw application"
              : "Stop volunteering"}
          </button>
        ) : (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              act(
                "apply",
                0,
                Object.fromEntries(new FormData(e.currentTarget)),
              );
            }}
          >
            {data.kind === "Teacher" && (
              <small>
                Only current teachers should apply. Your campus must verify your
                appointment before you can receive requests.
              </small>
            )}
            <label>
              Languages
              <input
                name="languages"
                defaultValue={current?.languages}
                maxLength={65}
                required
                placeholder="Urdu, English"
              />
            </label>
            <label>
              How you can help
              <textarea
                name="intro"
                defaultValue={current?.intro}
                maxLength={180}
                required
                placeholder="I can listen and share how I settled into my first semester."
              />
            </label>
            <small>
              Leave out phone numbers, email addresses and private experiences.
            </small>
            <button className="primary" disabled={busy}>
              Submit listener profile
            </button>
          </form>
        )}
      </Card>
    </div>
  );
}
