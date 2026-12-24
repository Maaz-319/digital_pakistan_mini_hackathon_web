import { Appeals } from "./Office";
import React, { useState } from "react";
import { Card, Empty, Modal, Field, Form, useApp, person } from "./ui";
import { people, similar } from "./data";
import { merit, Topic } from "./extensions";
import { Bookmark, ThumbsUp, Check, Flag } from "lucide-react";

export function Calculator() {
  const { services, perform } = useApp();
  const [marks, score] = useState([95, 90, 80]),
    [weights, weight] = useState([20, 30, 50]),
    [target, aim] = useState(85),
    [label, title] = useState("");
  const result = merit(marks, weights, target);
  return (
    <Card title="Merit simulator">
      <p>
        Practice only. Replace the example weights with those published for your
        programme and year. Saved scenarios are private.
      </p>
      <div className="serviceGrid">
        <label>
          Programme and cycle
          <input
            maxLength={90}
            placeholder="e.g. BSCS · Fall 2027"
            value={label}
            onChange={(e) => title(e.target.value)}
          />
        </label>
        <label>
          Target aggregate %
          <input
            type="number"
            min={0}
            max={100}
            value={Number.isNaN(target) ? "" : target}
            onChange={(e) => aim(e.target.valueAsNumber)}
          />
        </label>
      </div>
      {["Matric", "Intermediate", "Entry test"].map((x, i) => (
        <div className="serviceGrid entry" key={x}>
          <label>
            {x} %
            <input
              type="number"
              min={0}
              max={100}
              step="any"
              value={Number.isNaN(marks[i]) ? "" : marks[i]}
              onChange={(e) =>
                score(
                  marks.map((n, j) => (i === j ? e.target.valueAsNumber : n)),
                )
              }
            />
          </label>
          <label>
            {x} weight %
            <input
              type="number"
              min={0}
              max={100}
              step="any"
              value={Number.isNaN(weights[i]) ? "" : weights[i]}
              onChange={(e) =>
                weight(
                  weights.map((n, j) => (i === j ? e.target.valueAsNumber : n)),
                )
              }
            />
          </label>
        </div>
      ))}
      {result ? (
        <div className="notice">
          <h2>{result.aggregate}% aggregate</h2>
          <small>
            {result.contributions.map((x) => x.toFixed(2)).join(" + ")}{" "}
            percentage points
          </small>
          <p>
            {result.required === null
              ? "The target is out of reach with these marks and weights."
              : "Entry test needed for your target · " + result.required + "%"}
          </p>
        </div>
      ) : (
        <p>
          Enter values from 0 to 100. Weights must total 100 with a positive
          test weight.
        </p>
      )}
      <button
        className="primary"
        disabled={!result || !label.trim() || !Number.isInteger(target)}
        onClick={() =>
          perform("explore.score", { marks, weights, target, label })
        }
      >
        Save scenario
      </button>
      {services.scores.map((s, index) => (
        <div className="serviceRow" key={index}>
          <button
            className="actionButton grow"
            onClick={() => {
              score(s.marks);
              weight(s.weights);
              aim(s.target);
              title(s.label);
            }}
          >
            {s.label} · {merit(s.marks, s.weights, s.target)?.aggregate}%
          </button>
          <button
            className="actionButton"
            onClick={() => perform("explore.score", { index, remove: true })}
          >
            Remove
          </button>
        </div>
      ))}
    </Card>
  );
}
export function Graduate() {
  const { campus, services, role, perform } = useApp();
  const g = services.graduates[0];
  if (campus.disabled.includes("help") || role === "alumni") return null;
  return (
    <Card title="Graduate membership">
      <details>
        <summary>
          {g?.status === "Pending"
            ? "Verification pending"
            : "Request alumni access"}
        </summary>
        <p>
          Staff verify your degree outside CampusOne. Approval replaces your
          current role with alumni access and signs you out. Your account and
          profile stay with you.
        </p>
        {g?.status !== "Pending" && (
          <Form
            submit="Request verification"
            on={(f) =>
              perform("help.graduate", { degree: f.degree, year: +f.year })
            }
          >
            <Field name="degree" label="Degree and department" />
            <Field
              name="year"
              label="Graduation year"
              type="number"
              min={1950}
              max={new Date().getFullYear()}
            />
          </Form>
        )}
      </details>
    </Card>
  );
}
export function Ask() {
  const { role, db, u, campus, open, modal, idx, perform, save } = useApp();
  const [query, search] = useState(""),
    [tab, select] = useState("All"),
    [draft, write] = useState("");
  const topics = db.topics as Topic[];
  const list = topics
    .map((a, i) => ({ a, i }))
    .filter(
      ({ a }) =>
        (tab === "All" ||
          (tab === "Saved" && a.saved) ||
          (tab === "Following" && a.following) ||
          (tab === "Unanswered" && !a.answers.length) ||
          (tab === "Mine" && a.by === u)) &&
        [a.q, a.program, ...a.answers.map((x) => x.text)]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
    );
  const suggestions = topics
    .filter((a) => draft.trim().length > 6 && similar(draft, a.q) > 0.22)
    .slice(0, 3);
  return (
    <>
      <Appeals />
      <Card
        title={campus.name + " · Ask a Senior"}
        extra={
          <button
            className="primary"
            onClick={() => {
              write("");
              open("question");
            }}
          >
            Ask question
          </button>
        }
      >
        <p>
          Answers reflect personal experience. Confirm current requirements on
          the university website before applying.
        </p>
        <input
          aria-label="Find questions"
          placeholder="Search by programme, question or answer"
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <div className="tabs catalogTabs">
          {["All", "Unanswered", "Following", "Saved", "Mine"].map((x) => (
            <button key={x} aria-pressed={tab === x} onClick={() => select(x)}>
              {x}
            </button>
          ))}
        </div>
        {!list.length && <Empty>No questions here yet.</Empty>}
        {list.map(({ a, i }) => (
          <article key={i} className="entry stack">
            <div>
              <small>
                {person(a.by)} · {a.program || "General"}
              </small>
              <h3>{a.q}</h3>
            </div>
            {a.answers.map((x, n) => (
              <div className="notice" key={n}>
                <b>
                  {person(x.by)} · {people[x.by]?.[1]}
                </b>
                <p>{x.text}</p>
                <div className="flex">
                  <button
                    className="actionButton"
                    disabled={u === x.by}
                    onClick={() => perform("ask.vote", { index: i, answer: n })}
                  >
                    <ThumbsUp fill={x.voted ? "currentColor" : "none"} />
                    Helpful · {x.total || 0}
                  </button>
                  {a.accepted === n && (
                    <span className="badge">
                      <Check />
                      Accepted
                    </span>
                  )}
                  {u === a.by && u !== x.by && (
                    <button
                      className="actionButton"
                      onClick={() =>
                        perform("ask.accept", { index: i, answer: n })
                      }
                    >
                      {a.accepted === n ? "Undo acceptance" : "Accept answer"}
                    </button>
                  )}
                </div>
              </div>
            ))}
            <div className="flex">
              {role !== "applicant" && (
                <button className="outline" onClick={() => open("reply", i)}>
                  Reply
                </button>
              )}
              <button
                className="actionButton"
                onClick={() => perform("ask.save", { index: i })}
              >
                <Bookmark fill={a.saved ? "currentColor" : "none"} />
                {a.saved ? "Saved" : "Save"}
              </button>
              <button
                className="actionButton"
                onClick={() => perform("ask.follow", { index: i })}
              >
                {a.following ? "Unfollow" : "Follow"}
              </button>
              <button
                className="actionButton"
                disabled={a.flag}
                onClick={() =>
                  save((d) => {
                    d.topics[i].flag = true;
                  })
                }
              >
                <Flag />
                {a.flag ? "Reported" : "Report"}
              </button>
            </div>
          </article>
        ))}
      </Card>
      {modal === "question" && (
        <Modal title="Ask your campus">
          <Form submit="Publish question" on={(f) => perform("ask.new", f)}>
            <Field name="program" label="Programme or topic" />
            <label>
              Question
              <textarea
                required
                maxLength={180}
                name="q"
                value={draft}
                onChange={(e) => write(e.target.value)}
              />
            </label>
            {suggestions.length > 0 && (
              <div className="notice">
                <h3>Similar questions</h3>
                {suggestions.map((a, i) => (
                  <p key={i}>
                    {a.q} · {a.answers.length}{" "}
                    {a.answers.length === 1 ? "answer" : "answers"}
                  </p>
                ))}
              </div>
            )}
            <small>
              Shared with the campus under your name. Leave out contact details.
            </small>
          </Form>
        </Modal>
      )}
      {modal === "reply" && (
        <Modal title="Share your experience">
          <p>{topics[idx]?.q}</p>
          <Form
            submit="Publish reply"
            on={(f) => perform("ask.reply", { index: idx, body: f.body })}
          >
            <label>
              Answer
              <textarea required name="body" maxLength={700} />
            </label>
          </Form>
        </Modal>
      )}
    </>
  );
}
