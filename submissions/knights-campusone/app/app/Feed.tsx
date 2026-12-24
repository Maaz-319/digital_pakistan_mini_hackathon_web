import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Check,
  Globe2,
  Lightbulb,
  MessageCircle,
  PartyPopper,
  RefreshCw,
  Send,
  ThumbsUp,
  Trash2,
  Users,
  UserPlus,
} from "lucide-react";
import { Portrait } from "./Community";
import { campusImage } from "./Campus";
import { call } from "./store";
import { useApp } from "./ui";

type Post = {
  id: number;
  author: number;
  name: string;
  avatar: number | null;
  connected: boolean;
  audience: string;
  topic: string;
  body: string;
  created_at: string;
  reactions: Record<string, number>;
  reaction: string;
  saved: boolean;
  interested: boolean;
  closed: boolean;
  comments: number;
  partners: { id: number; name: string }[];
};
type Reply = {
  id: number;
  actor: number;
  name: string;
  created_at: string;
  body: string;
};
type Page<T> = { items: T[]; more: boolean };
const stamp = (s: string) =>
  new Date(s).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const choices = [
  ["Like", ThumbsUp],
  ["Celebrate", PartyPopper],
  ["Helpful", Lightbulb],
] as const;
const filters = [
  ["all", "Latest"],
  ["network", "My circle"],
  ["projects", "Projects"],
  ["saved", "Saved"],
  ["mine", "My posts"],
];
type Alert = {
  id: number;
  post: number;
  name: string;
  kind: "interest" | "reaction" | "comment";
  seen: boolean;
  preview: string;
  created_at: string;
};

export function FeedAlerts({ visit }: { visit: (id: number) => void }) {
  const { refresh, toast } = useApp();
  const [rows, set] = useState<Alert[]>([]);
  useEffect(() => {
    call<Alert[]>("feed/alerts")
      .then(set)
      .catch((e) => toast(e.message));
  }, []);
  if (!rows.length) return null;
  async function read() {
    try {
      await call("feed/read", { through: rows[0].id });
      set(rows.map((a) => ({ ...a, seen: true })));
      await refresh();
    } catch (e) {
      toast((e as Error).message);
    }
  }
  return (
    <section className="feedAlerts">
      <div className="row">
        <h3>Feed activity</h3>
        {rows.some((a) => !a.seen) && (
          <button className="actionButton" onClick={read}>
            Mark feed read
          </button>
        )}
      </div>
      {rows.map((a) => (
        <button key={a.id} className="listrow" onClick={() => visit(a.post)}>
          <span className="grow">
            <b>{a.name}</b>{" "}
            {
              {
                interest: "wants to join your project",
                comment: "commented on your post",
                reaction: "reacted to your post",
              }[a.kind]
            }
            <small>
              {a.preview} · {stamp(a.created_at)}
            </small>
          </span>
          {!a.seen && <span className="badge">New</span>}
        </button>
      ))}
    </section>
  );
}

function Entry({
  p,
  visit,
  update,
  focus,
}: {
  p: Post;
  visit: (id: number) => void;
  update: (id: number) => Promise<void>;
  focus: boolean;
}) {
  const { u, toast, go } = useApp();
  const own = p.author === u;
  const [shown, show] = useState(focus),
    [busy, lock] = useState(false),
    [draft, write] = useState(""),
    [thread, set] = useState<Page<Reply>>({ items: [], more: false }),
    [error, warn] = useState("");
  const seq = useRef(0);
  async function replies(before = 0) {
    const id = ++seq.current;
    try {
      const data = await call<Page<Reply>>(
        "feed/comments/" + p.id + "?before=" + before,
      );
      if (seq.current === id) {
        set((t) =>
          before
            ? { items: [...data.items, ...t.items], more: data.more }
            : data,
        );
        warn("");
      }
    } catch (e) {
      if (seq.current === id) {
        warn((e as Error).message);
        set({ items: [], more: false });
      }
    }
  }
  useEffect(() => {
    if (shown) replies();
    return () => {
      seq.current++;
    };
  }, [shown, p.comments]);
  async function act(action: string, text = "", comment = 0) {
    if (busy) return;
    if (
      action === "delete" &&
      !confirm("Delete this post and all its comments?")
    )
      return;
    if (action === "remove_comment" && !confirm("Remove this comment?")) return;
    lock(true);
    warn("");
    try {
      await call("feed/action", { post: p.id, action, text, comment });
      if (action === "comment") write("");
      if (action === "interest" && text)
        toast("The author can now see your interest.");
      await update(p.id);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      lock(false);
    }
  }
  return (
    <article className="panel feedPost">
      <div className="feedLine">
        <button
          className="postAuthor"
          onClick={() => (own ? go("profile") : visit(p.author))}
        >
          <Portrait
            size={44}
            p={{ id: p.author, name: p.name, avatar: p.avatar }}
          />
          <span>
            <b>{p.name}</b>
            <small>
              {stamp(p.created_at)} ·{" "}
              {p.audience === "campus" ? "Campus" : "Connections only"}
            </small>
          </span>
        </button>
        <button
          aria-label={p.saved ? "Unsave post" : "Save post"}
          aria-pressed={p.saved}
          className="icon"
          disabled={busy}
          onClick={() => act("save", p.saved ? "" : "yes")}
        >
          <Bookmark fill={p.saved ? "currentColor" : "none"} />
        </button>
        {own && (
          <button
            className="icon"
            aria-label="Delete post"
            disabled={busy}
            onClick={() => act("delete")}
          >
            <Trash2 />
          </button>
        )}
      </div>
      {p.topic !== "Update" && (
        <span className="feedTag">
          {p.topic === "Question"
            ? "Question"
            : p.closed
              ? "Project · Closed"
              : "Project · Looking for teammates"}
        </span>
      )}
      <p className="feedCopy" dir="auto">
        {p.body}
      </p>
      {p.topic === "Project" && (
        <div className="projectBox">
          {own ? (
            <>
              <div className="row">
                <b>{p.partners.length} interested</b>
                <button
                  className="actionButton"
                  disabled={busy}
                  onClick={() => act(p.closed ? "reopen" : "close")}
                >
                  {p.closed ? "Reopen project" : "Close applications"}
                </button>
              </div>
              {p.partners.map((x) => (
                <button key={x.id} className="actionButton" onClick={() => visit(x.id)}>
                  {x.name} <ArrowUpRight />
                </button>
              ))}
            </>
          ) : (
            <>
              {(!p.closed || p.interested) && (
                <button
                  className="actionButton"
                  disabled={busy}
                  onClick={() => act("interest", p.interested ? "" : "yes")}
                >
                  {p.interested ? <Check /> : <UserPlus />}
                  {p.interested ? "Withdraw interest" : "I’m interested"}
                </button>
              )}
              <small>
                {p.interested
                  ? "The author can see your name."
                  : p.closed
                    ? "Applications are closed."
                    : "Only the author sees your interest. They can reach out through My network."}
              </small>
            </>
          )}
        </div>
      )}
      <div className="feedActions">
        {choices.map(([name, Icon]) => (
          <button
            key={name}
            aria-pressed={p.reaction === name}
            disabled={busy}
            onClick={() => act("reaction", p.reaction === name ? "" : name)}
          >
            <Icon />
            {name}
            {p.reactions[name] ? " " + p.reactions[name] : ""}
          </button>
        ))}
        <button aria-expanded={shown} onClick={() => show(!shown)}>
          <MessageCircle />
          Comments · {p.comments}
        </button>
      </div>
      {shown && (
        <div className="feedReplies">
          {thread.more && (
            <button
              className="actionButton"
              onClick={() => replies(thread.items[0].id)}
            >
              Earlier comments
            </button>
          )}
          {thread.items.map((x) => (
            <div key={x.id} className="feedReply">
              <div className="feedLine">
                <b>{x.name}</b>
                <small>{stamp(x.created_at)}</small>
                {(x.actor === u || own) && (
                  <button
                    className="actionButton"
                    disabled={busy}
                    onClick={() => act("remove_comment", "", x.id)}
                  >
                    Remove
                  </button>
                )}
              </div>
              <p dir="auto">{x.body}</p>
            </div>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              act("comment", draft);
            }}
            className="feedLine"
          >
            <input
              aria-label="Write a comment"
              placeholder="Write a comment…"
              required
              value={draft}
              maxLength={800}
              disabled={busy}
              onChange={(e) => write(e.target.value)}
            />
            <button
              aria-label="Send comment"
              className="primary"
              disabled={busy || !draft.trim()}
            >
              <Send />
            </button>
          </form>
          <small>
            Comments show your name to readers. Reactions share your name with
            the author.
          </small>
        </div>
      )}
      {error && (
        <div className="notice error" role="alert">
          {error}
        </div>
      )}
    </article>
  );
}

export function Feed({
  initial,
  visit,
  connected,
  listed,
}: {
  initial: number;
  visit: (id: number) => void;
  connected: number;
  listed: boolean;
}) {
  const { campus, go, toast } = useApp();
  const [tab, choose] = useState("all"),
    [focus, select] = useState(initial),
    [topic, kind] = useState("Update"),
    [audience, scope] = useState("connections"),
    [body, write] = useState(""),
    [posting, lock] = useState(false),
    [loading, wait] = useState(true),
    [error, warn] = useState(""),
    [issue, problem] = useState(""),
    [page, set] = useState<Page<Post>>({ items: [], more: false });
  const seq = useRef(0);
  async function load(before = 0) {
    const current = ++seq.current;
    wait(true);
    warn("");
    try {
      const result = await call<Page<Post>>(
        "feed?tab=" + tab + "&before=" + before + "&post=" + focus,
      );
      if (seq.current === current)
        set((old) =>
          before
            ? { items: [...old.items, ...result.items], more: result.more }
            : result,
        );
    } catch (e) {
      if (seq.current === current) warn((e as Error).message);
    } finally {
      if (seq.current === current) wait(false);
    }
  }
  useEffect(() => {
    set({ items: [], more: false });
    load();
    return () => {
      seq.current++;
    };
  }, [tab, focus]);
  async function update(id: number) {
    const current = seq.current;
    const result = await call<Page<Post>>("feed?tab=" + tab + "&post=" + id);
    if (current === seq.current)
      set((old) => ({
        ...old,
        items: old.items.flatMap((p) => (p.id === id ? result.items : [p])),
      }));
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (posting || !body.trim()) return;
    lock(true);
    problem("");
    try {
      await call("feed", { topic, audience, body });
      write("");
      kind("Update");
      scope("connections");
      toast("Post published");
      if (tab === "all") await load();
      else choose("all");
    } catch (e) {
      problem((e as Error).message);
    } finally {
      lock(false);
    }
  }
  return (
    <div className="feedLayout">
      <div className="stack">
        {focus ? (
          <button className="actionButton" onClick={() => select(0)}>
            <ArrowLeft /> All posts
          </button>
        ) : (
          <form className="panel feedComposer" onSubmit={submit}>
            <div className="feedLine">
              <h2>Share with your campus</h2>
              <select
                aria-label="Post type"
                value={topic}
                disabled={posting}
                onChange={(e) => kind(e.target.value)}
              >
                {["Update", "Question", "Project"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </div>
            <textarea
              required
              aria-label="Post text"
              rows={3}
              maxLength={2400}
              value={body}
              disabled={posting}
              dir="auto"
              onChange={(e) => write(e.target.value)}
              placeholder={
                topic === "Project"
                  ? "What are you building? Which skills do you need?"
                  : topic === "Question"
                    ? "What would you like to ask?"
                    : "Share an update, a useful resource or a small win…"
              }
            />
            <div className="feedLine">
              {audience === "campus" ? <Globe2 /> : <Users />}
              <select
                aria-label="Post audience"
                value={audience}
                disabled={posting}
                onChange={(e) => {
                  scope(e.target.value);
                  problem("");
                }}
              >
                <option value="connections">Connections only</option>
                <option value="campus">Whole campus</option>
              </select>
              <button
                className="primary"
                disabled={
                  posting || !body.trim() || (audience === "campus" && !listed)
                }
              >
                <Send />
                Post
              </button>
            </div>
            <small>
              {audience === "campus"
                ? listed
                  ? "Visible to students and alumni at this university."
                  : "Enable discovery in My profile to post to the whole campus."
                : connected
                  ? "Visible to your current and future connections."
                  : "Only you can see this until you connect with someone."}
            </small>
            {issue && (
              <div role="alert" className="notice error">
                {issue}
              </div>
            )}
          </form>
        )}
        <div className="feedTabs">
          {!focus &&
            filters.map(([key, name]) => (
              <button
                key={key}
                aria-pressed={key === tab}
                onClick={() => choose(key)}
              >
                {name}
              </button>
            ))}
          <button
            aria-label="Refresh feed"
            disabled={loading}
            onClick={() => load()}
          >
            <RefreshCw />
          </button>
        </div>
        {error && (
          <div className="notice error" role="alert">
            {error}
          </div>
        )}
        {page.items.map((p) => (
          <Entry
            key={p.id}
            p={p}
            visit={visit}
            update={update}
            focus={!!focus}
          />
        ))}
        {loading ? (
          <small role="status">Loading posts…</small>
        ) : page.more ? (
          <button
            className="outline"
            onClick={() => load(page.items.at(-1)?.id)}
          >
            Older posts
          </button>
        ) : (
          !page.items.length &&
          !error && (
            <div className="panel feedEmpty">
              <MessageCircle />
              <h3>
                {focus
                  ? "Post unavailable"
                  : tab === "saved"
                    ? "No saved posts yet"
                    : tab === "projects"
                      ? "No projects yet"
                      : "No posts here yet"}
              </h3>
              <small>
                {focus
                  ? "The author may have removed it or changed visibility."
                  : tab === "saved"
                    ? "Use the bookmark on any post to keep it here."
                    : tab === "projects"
                      ? "Choose Project above to invite teammates."
                      : "Share the first update or find people in My network."}
              </small>
            </div>
          )
        )}
      </div>
      <div className="feedSide">
        <section className="panel">
          <img alt="" src={campusImage(campus)} />
          <div>
            <small>Your community</small>
            <h2>{campus.name}</h2>
            <button className="actionButton" onClick={() => go("network")}>
              {connected} connection{connected === 1 ? "" : "s"}{" "}
              <ArrowUpRight />
            </button>
            <button className="actionButton" onClick={() => go("profile")}>
              My profile <ArrowUpRight />
            </button>
          </div>
        </section>
        <section className="panel">
          <h3>Looking for teammates?</h3>
          <p>
            Create a project post and describe the roles you need. Interested
            students appear on your post so you can connect with them.
          </p>
          <button
            className="actionButton"
            onClick={() => {
              kind("Project");
              select(0);
              window.scrollTo(0, 0);
            }}
          >
            Start a project <ArrowUpRight />
          </button>
        </section>
      </div>
    </div>
  );
}
