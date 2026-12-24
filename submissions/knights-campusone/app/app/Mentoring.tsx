import { Listeners } from "./Listeners";
import React, { useState } from "react";
import { Card, Empty, Field, Form, Modal, person, today, useApp } from "./ui";
import { Guide, Appointment, fit } from "./extensions";
import {
  ArrowUpRight,
  CalendarDays,
  GraduationCap,
  HeartHandshake,
} from "lucide-react";

const display = (slot: string) =>
  slot.includes("T") ? slot.replace("T", " ") + " PKT" : slot;
const lessons = [
  [
    "University basics",
    "Find your timetable, lab room and instructor’s office hours. Write down one question for your first lab.",
  ],
  [
    "Maths refresher",
    "Work out the percentage for 36 out of 45. Check that your expression gives 80.",
  ],
  ["Variables and input", "Read two marks and print their average."],
  ["Decisions", "Use a condition to check whether a mark is at least 50."],
  ["Loops", "Loop through five marks and find the highest."],
  [
    "Functions",
    "Move the average calculation into a function. Test it with zero and equal marks.",
  ],
  [
    "Arrays",
    "Store a week of practice times. Print the total and identify the busiest day.",
  ],
  [
    "Exam planning",
    "Revisit two difficult exercises, write a timed solution and review it with a classmate.",
  ],
];
function Pathway({ find }: { find: () => void }) {
  const { db, u, save } = useApp();
  const [track, set] = useState("Pre-medical to computing");
  // Keep the original three exercise IDs after expanding the learning path.
  const keys = [3, 4, 0, 1, 2, 5, 6, 7].map((i) => u + "learn" + i);
  const done = keys.filter((k) => db.lessons[k]).length;
  return (
    <Card title="Your eight-week transition plan">
      <label>
        Starting point
        <select value={track} onChange={(e) => set(e.target.value)}>
          <option>Pre-medical to computing</option>
          <option>Computing background</option>
          <option>New to university</option>
        </select>
      </label>
      <p>
        {track.startsWith("Pre")
          ? "Start with the maths refresher before trying your first program."
          : track.startsWith("Computing")
            ? "Try the functions and arrays exercises first. Use the early weeks for revision."
            : "Start by mapping out your classes and saving time for one practice task per day."}
      </p>
      <progress className="transitionBar" max={8} value={done} />
      <small>
        {done} of 8 activities complete · Saved privately to your account
      </small>
      {lessons.map(([name, task], i) => (
        <label className="task" key={i}>
          <input
            type="checkbox"
            checked={!!db.lessons[keys[i]]}
            onChange={() =>
              save((d) => {
                d.lessons[keys[i]] = !d.lessons[keys[i]];
              })
            }
          />
          <span>
            Week {i + 1} · {name}
            <small>{task}</small>
          </span>
        </label>
      ))}
      <button className="actionButton" onClick={find}>
        Find a programming mentor <ArrowUpRight />
      </button>
    </Card>
  );
}
function CheckIn({ choose }: { choose: (tab: string) => void }) {
  const { campus, ur } = useApp();
  const [pick, select] = useState(-1);
  const paths = [
    [
      "I’m stuck in class",
      "پڑھائی میں مشکل",
      "Choose one exercise from your study plan and note where you get stuck.",
      "اپنے منصوبے سے ایک مشق چنیں اور مشکل والا مرحلہ لکھیں۔",
      "Study plan",
    ],
    [
      "I’m adjusting to campus",
      "نئے ماحول میں مشکل",
      "A senior can explain classes, study routines and campus services.",
      "سینئر طالب علم سے کلاسوں اور کیمپس کی سہولتوں کے بارے میں پوچھیں۔",
      "Find mentors",
    ],
    [
      "I want career guidance",
      "کیریئر کی رہنمائی",
      "Browse opportunities or ask an alumni mentor about their first job.",
      "مواقع دیکھیں یا سابق طلبہ سے ان کی پہلی ملازمت کے بارے میں پوچھیں۔",
      "Alumni",
    ],
    [
      "I want personal support",
      "ذاتی مدد",
      "Choose a peer, senior, teacher or graduate to listen. You decide whether to send a request.",
      "کسی ساتھی، سینئر، استاد یا سابق طالب علم سے بات کرنے کی درخواست بھیجیں۔",
      "Talk to someone",
    ],
  ];
  return (
    <div className="stack">
      <Card
        title={ur ? "آپ کو کس قسم کی مدد چاہیے؟" : "What would help today?"}
      >
        <p>
          {ur
            ? "آپ کا انتخاب محفوظ یا شیئر نہیں کیا جائے گا۔"
            : "Optional. Your choice stays on this screen and clears when you leave. Nothing is sent to a mentor."}
        </p>
        <div className="serviceGrid">
          {paths.map((a, i) => (
            <button
              className="outline"
              aria-pressed={pick === i}
              key={i}
              onClick={() => select(i)}
            >
              {a[ur ? 1 : 0]}
            </button>
          ))}
        </div>
        {pick >= 0 && (
          <div className="notice stack">
            <p>{paths[pick][ur ? 3 : 2]}</p>
            <div className="flex">
              {paths[pick][4] && (
                <button
                  className="primary"
                  onClick={() => choose(paths[pick][4])}
                >
                  {paths[pick][4]}
                </button>
              )}
              <button className="actionButton" onClick={() => select(-1)}>
                Clear choice
              </button>
            </div>
          </div>
        )}
      </Card>
      <Card title={ur ? "پیشہ ورانہ مدد" : "Professional support"}>
        <p>
          Mentors offer academic and career guidance. CampusOne does not provide
          counselling or monitor emergencies.
        </p>
        {campus.id === 1 ? (
          <a
            className="actionButton"
            href="https://pu.edu.pk/scs/Contact.html"
            target="_blank"
            rel="noreferrer"
          >
            Punjab University counselling contacts ↗
          </a>
        ) : (
          <p>
            Contact your university’s student affairs office for the counselling
            directory and appointment instructions.
          </p>
        )}
        <small>
          Contact the provider directly for appointments. This app does not
          record counselling requests.
        </small>
      </Card>
    </div>
  );
}
function Profile({ g }: { g?: Guide }) {
  const { perform } = useApp();
  return (
    <div className="stack">
      {g?.status === "Approved" && (
        <Card title="Publish availability">
          <p>
            Each session lasts 30 minutes. Use Pakistan time and choose :00 or
            :30.
          </p>
          <Form submit="Add time" on={(f) => perform("help.slot", f)}>
            <label>
              Meeting date and time
              <input
                type="datetime-local"
                step={1800}
                name="slot"
                min={today() + "T00:00"}
                required
              />
            </label>
          </Form>
          {g.slots.map((slot) => (
            <div className="serviceRow" key={slot}>
              <span className="grow">{display(slot)}</span>
              <button
                className="actionButton"
                onClick={() => perform("help.slot", { slot })}
              >
                Remove
              </button>
            </div>
          ))}
          <small>
            {g.completed} completed sessions ·{" "}
            {g.rating ? g.rating + "/5" : "No feedback yet"}
          </small>
        </Card>
      )}
      <Card title={g ? "Mentor application · " + g.status : "Become a mentor"}>
        <p>
          Apply to offer academic or career guidance. Your approved details are
          visible to students and alumni on this campus. Edits require a fresh
          review.
        </p>
        <Form submit="Submit for approval" on={(f) => perform("help.guide", f)}>
          <div className="serviceGrid">
            <Field
              name="background"
              label="Academic background"
              hint="Pre-medical, ICS…"
              value={g?.background}
            />
            <Field
              name="expertise"
              label="Subjects or skills"
              hint="Programming, mathematics…"
              value={g?.expertise}
            />
            <Field
              name="languages"
              label="Languages"
              hint="Urdu, English"
              value={g?.languages}
            />
            <Field
              name="mode"
              label="Meeting format"
              options={["Online", "On campus", "Online or on campus"]}
              value={g?.mode}
            />
          </div>
          <label>
            Experience and what you can help with
            <textarea
              name="bio"
              defaultValue={g?.bio}
              maxLength={400}
              required
            />
          </label>
          <small>
            Keep phone numbers, private concerns and contact details out of your
            profile.
          </small>
        </Form>
      </Card>
    </div>
  );
}
function Listing({ g, request }: { g: Guide; request: boolean }) {
  const { open } = useApp();
  return (
    <div className="entry stack">
      <div>
        <h3>
          {g.name} · {g.role === "alumni" ? "Alumni" : "Mentor"}
        </h3>
        <p>{g.expertise}</p>
        <small>
          {g.background} · {g.languages} · {g.mode}
        </small>
      </div>
      <p>{g.bio}</p>
      <small>
        {g.completed} completed · {g.rating ? g.rating + "/5 · " : ""}
        {g.slots.length} open times
      </small>
      {request && g.slots.length > 0 && (
        <button className="primary" onClick={() => open("mentorRequest", g.id)}>
          Request a session
        </button>
      )}
    </div>
  );
}
function Alumni() {
  const { services, perform, u, role, go } = useApp();
  const [q, search] = useState("");
  const guides = services.guides.filter(
    (g) =>
      g.role === "alumni" &&
      g.id !== u &&
      g.status === "Approved" &&
      [g.name, g.expertise, g.bio]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <div className="stack">
      <Card
        title="Alumni mentors"
        extra={
          <button className="actionButton" onClick={() => go("network")}>
            My network
          </button>
        }
      >
        <input
          type="search"
          aria-label="Search alumni"
          placeholder="Search by career, name or skill"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        {guides.map((g) => (
          <Listing key={g.id} g={g} request={role !== "alumni"} />
        ))}
        {!guides.length && (
          <Empty>
            No matching alumni mentors. Explore graduate profiles in My network.
          </Empty>
        )}
      </Card>
      {role === "alumni" && (
        <Card title="Share an opportunity">
          <details>
            <summary>Submit a role or event for campus review</summary>
            <Form
              submit="Send to administration"
              on={(f) => perform("help.job", f)}
            >
              <Field name="title" label="Title and organisation" />
              <Field name="url" label="Official HTTPS link" type="url" />
              <Field name="due" label="Deadline" type="date" min={today()} />
              <label>
                Details
                <textarea name="body" required maxLength={400} />
              </label>
            </Form>
          </details>
        </Card>
      )}
      <Card title="Opportunities">
        {!services.jobs.length && (
          <Empty>No opportunities published yet.</Empty>
        )}
        {services.jobs.map((j) => (
          <div className="entry stack" key={j.id}>
            <h3>{j.title}</h3>
            <p>{j.body}</p>
            <small>
              {j.name} · {j.status} · Deadline {j.due}
            </small>
            <a
              className="actionButton"
              href={j.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              View opportunity ↗
            </a>
          </div>
        ))}
      </Card>
    </div>
  );
}
export function Support({ unread = 0 }: { unread?: number }) {
  const { u, role, services: s, db, open, modal, idx, perform, ur } = useApp();
  const [tab, choose] = useState(unread ? "Talk to someone" : "Support"),
    [subject, setSubject] = useState(""),
    [language, setLang] = useState(""),
    [mode, setMode] = useState(""),
    [background, setBackground] = useState("");
  const me = s.guides.find((g) => g.id === u),
    appointments = db.bookings as Appointment[],
    booking = appointments[idx];
  const active = s.guides.find(
    (g) => g.id === (modal === "move" ? booking?.to : idx),
  );
  const list = s.guides
    .filter((g) => g.id !== u && g.status === "Approved")
    .map((g) => ({ g, ...fit(g, subject, background, language, mode) }))
    .sort((a, b) => b.score - a.score || b.g.completed - a.g.completed);
  return (
    <div className="stack">
      <section className="serviceIntro">
        <div>
          <h2>HumRaah · ہمراہ</h2>
          <p>
            {ur
              ? "آپ اکیلے نہیں ہیں۔"
              : "You don’t have to figure everything out alone."}
          </p>
        </div>
        <HeartHandshake />
      </section>
      <details className="notice">
        <summary>{ur ? "فوری مدد" : "I need immediate help"}</summary>
        <p>
          {ur
            ? "فوری خطرے میں مقامی ایمرجنسی سروس یا کیمپس سکیورٹی سے رابطہ کریں۔ جواب کا انتظار نہ کریں۔"
            : "In immediate danger, contact local emergency services or campus security now. Don’t wait for an app reply."}
        </p>
      </details>
      <div className="tabs catalogTabs">
        {(role === "applicant"
          ? ["Talk to someone"]
          : [
              "Support",
              "Talk to someone",
              "Find mentors",
              "Sessions",
              "Study plan",
              "Alumni",
              "Mentor profile",
            ]
        ).map((x) => (
          <button key={x} aria-pressed={x === tab} onClick={() => choose(x)}>
            {x}
            {x === "Talk to someone" && unread > 0 ? " · " + unread : ""}
          </button>
        ))}
      </div>
      {role === "applicant" || tab === "Talk to someone" ? (
        <Listeners />
      ) : (
        tab === "Support" && <CheckIn choose={choose} />
      )}
      {tab === "Study plan" && (
        <Pathway
          find={() => {
            setSubject("Programming");
            choose("Find mentors");
          }}
        />
      )}
      {tab === "Alumni" && <Alumni />}
      {tab === "Mentor profile" && <Profile g={me} />}
      {tab === "Find mentors" && (
        <Card title="Match by preference">
          <div className="serviceGrid">
            <label>
              Subject
              <input
                placeholder="Programming"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </label>
            <label>
              Previous studies
              <input
                placeholder="Pre-medical"
                value={background}
                onChange={(e) => setBackground(e.target.value)}
              />
            </label>
            <label>
              Preferred language
              <input
                placeholder="Urdu"
                value={language}
                onChange={(e) => setLang(e.target.value)}
              />
            </label>
            <label>
              Meeting format
              <select value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="">Any format</option>
                <option>On campus</option>
                <option>Online</option>
              </select>
            </label>
          </div>
          <small>
            Matches use subject (30), background (25), availability (20),
            language (15) and format (10). Blank preferences are skipped.
          </small>
          {list.map(({ g, score, reasons }) => (
            <div className="serviceMentor" key={g.id}>
              <span className="badge">{score}% match</span>{" "}
              <small>{reasons.join(" · ")}</small>
              <Listing g={g} request={role !== "alumni"} />
            </div>
          ))}
          {!list.length && (
            <Empty>
              Approved mentors will appear here. Students and alumni can apply
              under Mentor profile.
            </Empty>
          )}
        </Card>
      )}
      {tab === "Sessions" && (
        <Card title="Your mentoring sessions">
          <small>
            Session details are shared with the other participant. Use My
            network to arrange the meeting location or link.
          </small>
          {!appointments.length && <Empty>No sessions yet.</Empty>}
          {appointments.map((b, index) => {
            const host = b.to === u,
              working = ["Requested", "Accepted"].includes(b.status);
            const change = (status: string) =>
              perform("help.session", { index, status });
            return (
              <section className="entry stack" key={index}>
                <div className="serviceRow">
                  <CalendarDays />
                  <div className="grow">
                    <b>
                      {person(host ? b.by : b.to)} · {display(b.slot)}
                    </b>
                    <small>{b.mode || "Student centre"}</small>
                  </div>
                  <span className="badge">{b.status}</span>
                </div>
                {b.goal && <p>{b.goal}</p>}
                <div className="flex">
                  {host && b.status === "Requested" && (
                    <button
                      className="primary"
                      onClick={() => change("Accepted")}
                    >
                      Accept
                    </button>
                  )}
                  {host && b.status === "Accepted" && (
                    <button
                      className="primary"
                      onClick={() => change("Completed")}
                    >
                      Complete
                    </button>
                  )}
                  {working &&
                  !host &&
                  s.guides.find((g) => g.id === b.to)?.slots.length ? (
                    <button
                      className="outline"
                      onClick={() => open("move", index)}
                    >
                      Reschedule
                    </button>
                  ) : null}
                  {working && (
                    <button
                      className="outline"
                      onClick={() =>
                        change(
                          host && b.status === "Requested"
                            ? "Declined"
                            : "Cancelled",
                        )
                      }
                    >
                      {host && b.status === "Requested" ? "Decline" : "Cancel"}
                    </button>
                  )}
                  {b.status === "Completed" && !host && (
                    <button
                      className="actionButton"
                      onClick={() => open("feedback", index)}
                    >
                      {b.stars
                        ? "Feedback · " + b.stars + "/5"
                        : "Rate session"}
                    </button>
                  )}
                  <button
                    className="actionButton"
                    onClick={() => open("mentorReport", index)}
                  >
                    Report concern
                  </button>
                </div>
              </section>
            );
          })}
        </Card>
      )}
      {(modal === "mentorRequest" || modal === "move") && active && (
        <Modal title={"Meet " + active.name}>
          <p>30 minutes · {active.mode} · Pakistan time</p>
          <Form
            submit={modal === "move" ? "Request new time" : "Confirm request"}
            on={(f) =>
              perform(
                modal === "move" ? "help.move" : "help.request",
                { ...f, id: active.id, index: idx },
                "Request sent",
              )
            }
          >
            <label>
              Choose a time
              <select required name="slot">
                {active.slots.map((x) => (
                  <option key={x} value={x}>
                    {display(x)}
                  </option>
                ))}
              </select>
            </label>
            {modal !== "move" && (
              <Field
                name="goal"
                label="Academic or career goal"
                hint="e.g. Review my loop exercise"
              />
            )}
            <small>
              Your name, goal and time are shared with this mentor. Leave out
              personal health information. Rescheduling releases your previous
              time and requires acceptance again.
            </small>
          </Form>
        </Modal>
      )}
      {modal === "feedback" && (
        <Modal title="Rate session">
          <Form
            submit="Save rating"
            on={(f) =>
              perform("help.feedback", { index: idx, stars: +f.stars })
            }
          >
            <Field
              name="stars"
              label="Stars"
              options={["5", "4", "3", "2", "1"]}
            />
          </Form>
        </Modal>
      )}
      {modal === "mentorReport" && (
        <Modal title="Report a session">
          <Form
            submit="Send report"
            on={(f) => perform("help.report", { index: idx, reason: f.reason })}
          >
            <Field
              name="reason"
              label="Concern"
              options={[
                "Missed session",
                "Inappropriate conduct",
                "Misleading guidance",
                "Other concern",
              ]}
            />
            <small>
              Campus administrators receive the category and participant IDs.
              Your private check-in and session goal are excluded.
            </small>
          </Form>
        </Modal>
      )}
    </div>
  );
}
export function GuidanceAdmin() {
  const { services: s, perform } = useApp();
  function actions(op: string, id: number, status: string) {
    return (
      <div className="flex">
        {status !== "Approved" && (
          <button
            className="primary"
            onClick={() => perform(op, { id, status: "Approved" })}
          >
            Approve
          </button>
        )}
        <button
          className="outline"
          onClick={() =>
            perform(op, {
              id,
              status: status === "Approved" ? "Paused" : "Declined",
            })
          }
        >
          {status === "Approved" ? "Pause" : "Decline"}
        </button>
      </div>
    );
  }
  return (
    <Card title="Mentoring and alumni">
      <p>
        Verify identity and qualifications independently before approval.
        Graduate approval changes the member’s role and ends existing sessions.
      </p>
      {s.graduates
        .filter((g) => g.status === "Pending")
        .map((g) => (
          <section className="entry stack" key={g.id}>
            <b>
              Graduate request · {g.name} #{g.id}
            </b>
            <p>
              {g.degree} · {g.year}
            </p>
            {actions("help.verify", g.id, g.status)}
          </section>
        ))}
      <details open={s.guides.some((g) => g.status === "Pending")}>
        <summary>Mentor profiles · {s.guides.length}</summary>
        {s.guides.map((g) => (
          <section className="entry stack" key={g.id}>
            <b>
              {g.name} #{g.id} · {g.status}
            </b>
            <small>
              {g.background} · {g.expertise} · {g.mode} · {g.languages}
            </small>
            <p>{g.bio}</p>
            {actions("help.approve", g.id, g.status)}
          </section>
        ))}
      </details>
      <details open={s.jobs.some((j) => j.status === "Pending")}>
        <summary>Opportunities · {s.jobs.length}</summary>
        {s.jobs.map((j) => (
          <section className="entry stack" key={j.id}>
            <b>
              {j.title} · {j.status}
            </b>
            <p>{j.body}</p>
            <small>
              {j.name} · {j.due}
            </small>
            <a
              className="actionButton"
              href={j.url}
              target="_blank"
              rel="noreferrer"
            >
              Review opportunity ↗
            </a>
            <small>{j.url}</small>
            {actions("help.publish", j.id, j.status)}
          </section>
        ))}
      </details>
      {s.reports.map(
        (x, index) =>
          !x.closed && (
            <div className="entry stack" key={index}>
              <b>
                {x.reason} · #{x.by} reported #{x.other}
              </b>
              <button
                className="outline"
                onClick={() => perform("help.resolve", { index })}
              >
                Mark reviewed
              </button>
            </div>
          ),
      )}
    </Card>
  );
}
