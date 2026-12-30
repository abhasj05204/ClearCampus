"use client";
import { useEffect, useState, type ReactNode, type FormEvent } from "react";
import {
  GraduationCap,
  Building2,
  BookOpen,
  Users,
  School,
  RefreshCw,
  Printer,
  CheckCircle2,
  CalendarDays,
  ClipboardCheck,
  Download,
  ShieldCheck,
  FileText,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";
import {
  access,
  enrolled,
  label,
  months,
  permits,
  progress,
  roles,
  type Portal,
  type Person,
} from "./academic";
import "./workspace.css";
const endpoint = "/api/campus";
const field = (
  name: string,
  title: string,
  value = "",
  type = "text",
  required = true,
) => (
  <label>
    {title}
    <input name={name} type={type} defaultValue={value} required={required} />
  </label>
);
const choice = (
  name: string,
  title: string,
  options: string[],
  value?: string,
) => (
  <label>
    {title}
    <select name={name} defaultValue={value}>
      {options.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  </label>
);
const attachment = (required: boolean) => (
  <label>
    PDF, DOC or DOCX · 10 MB max
    <input
      type="file"
      name="file"
      accept=".pdf,.doc,.docx"
      required={required}
    />
  </label>
);
const download = (path: string) =>
  path && (
    <a className="inline" href={endpoint + "?file=" + encodeURIComponent(path)}>
      <Download size={16} />
      {path.split("/").pop()}
    </a>
  );
const badge = (s: string) => (
  <em
    className={
      [
        "Accepted",
        "Cleared",
        "Approved",
        "Ready",
        "Forwarded",
        "Eligible",
        "Active",
      ].includes(s)
        ? "green"
        : ["Submitted", "Awaiting faculty"].includes(s)
          ? "blue"
          : "orange"
    }
  >
    {s}
  </em>
);
const time = (s: string) =>
  new Date(s).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
function exportCsv(rows: (string | number)[][], name: string) {
  const text = rows
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^([=+@-])/, "'$1")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\ufeff" + text], { type: "text/csv" }),
  );
  link.download = name + ".csv";
  link.click();
  URL.revokeObjectURL(link.href);
}
function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card box">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
function permissions(p?: Person) {
  return (
    <div className="tools">
      {permits.map((n) => (
        <label className="inline" key={n}>
          <input
            type="checkbox"
            name={n}
            defaultChecked={p?.permissions.split(",").includes(n)}
          />
          {n}
        </label>
      ))}
    </div>
  );
}
export default function Campus() {
  const [data, set] = useState<Portal>(),
    [page, go] = useState("Home"),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [message, tell] = useState("");
  const [college, pick] = useState(""),
    [room, select] = useState(""),
    [subject, choose] = useState(""),
    [month, period] = useState(""),
    [role, as] = useState("Student"),
    [query, search] = useState(""),
    [print, show] = useState<string[]>([]);
  async function refresh() {
    const res = await fetch(endpoint, { cache: "no-store" });
    if (!res.ok) throw Error(await res.text());
    const body = (await res.json()) as Portal;
    set(body);
    return body;
  }
  function load() {
    warn("");
    tell("");
    refresh().catch((e) => warn(e.message));
  }
  useEffect(() => {
    load();
  }, []);
  if (!data)
    return (
      <main className="wrap workspace">
        <section className="hero">
          <strong>
            <i>
              <GraduationCap />
            </i>
            ClearCampus
          </strong>
          <h1>College workspace</h1>
          <p>{error || "Opening your academic records…"}</p>
          {error && (
            <button className="primary" onClick={load}>
              Try again
            </button>
          )}
        </section>
      </main>
    );
  const d = data,
    c = d.colleges.find((x) => x.id === college) || d.colleges[0];
  const rooms = d.classes.filter((x) => x.college === c?.id),
    r = rooms.find((x) => x.id === room) || rooms[0];
  const subjects = d.subjects.filter((x) => x.room === r?.id),
    s = subjects.find((x) => x.id === subject) || subjects[0];
  const people = d.people.filter((x) => x.college === c?.id),
    me = d.people.find((x) => x.id === d.me);
  const { admin, student, manages, teaches, coordinator } = access(d, r);
  const students = r ? enrolled(d, r.id) : [],
    reports = students.map((p) => ({ p, ...progress(d, r, p.id) }));
  const active = me?.role || "Super Admin",
    canApprove = coordinator || manages("Forms");
  const teacher = s && teaches(s.id);
  const calendar = r ? months(r) : [],
    m = calendar.includes(month) ? month : calendar[0];
  const tasks = d.work.filter((t) => t.subject === s?.id);
  const scoped = !!r && (admin || student || coordinator);
  const roster = d.roster.filter((x) => x.room === r?.id);
  const academic = manages("Academics"),
    accounts = manages("People");
  const menu = [
    "Home",
    ...(academic || d.root ? ["Academics"] : []),
    ...(accounts || academic ? ["People"] : []),
    ...(!admin ||
    manages("Attendance") ||
    manages("Reports") ||
    manages("Forms")
      ? ["Attendance"]
      : []),
    ...(!admin || manages("Reports") ? ["Coursework"] : []),
    ...(scoped && (student || canApprove || manages("Reports"))
      ? ["Clearance"]
      : []),
    ...(manages("Reports") ? ["Activity"] : []),
  ];
  const tab = menu.includes(page) ? page : "Home";
  function open(n: string) {
    go(n);
    warn("");
    tell("");
    search("");
    window.scrollTo(0, 0);
  }
  async function send(
    action: string,
    form?: HTMLFormElement,
    params: Record<string, string> = {},
  ) {
    if (busy) return;
    const body = new FormData(form);
    for (const [k, v] of Object.entries({
      action,
      revision: d.revision,
      college: c?.id || "",
      room: r?.id || "",
      subject: s?.id || "",
      month: m || "",
      ...params,
    }))
      body.set(k, String(v));
    wait(true);
    warn("");
    tell("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "X-Campus": "workspace" },
        body,
      });
      if (!response.ok) throw Error(await response.text());
      const updated = await refresh();
      if (action === "Add college") {
        pick(
          updated.colleges.find((x) => !d.colleges.some((t) => t.id === x.id))
            ?.id || "",
        );
        select("");
        choose("");
      }
      if (action === "Create class") {
        select(
          updated.classes.find((x) => !d.classes.some((t) => t.id === x.id))
            ?.id || "",
        );
        choose("");
      }
      if (action === "Add subject")
        choose(
          updated.subjects.find((x) => !d.subjects.some((t) => t.id === x.id))
            ?.id || "",
        );
      form?.reset();
      tell(action + " · Saved");
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const submit =
    (action: string, params?: Record<string, string>) =>
    (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      send(action, e.currentTarget, params);
    };
  const btn = (
    action: string,
    params: Record<string, string> = {},
    text = action,
  ) => (
    <button
      type="button"
      className="muted"
      disabled={busy}
      onClick={() => send(action, undefined, params)}
    >
      {text}
    </button>
  );
  const save = (text: string) => (
    <button className="primary" disabled={busy}>
      {text}
    </button>
  );
  const printForms = (ids: string[]) => {
    show(ids);
    setTimeout(() => window.print(), 120);
  };
  const overview = reports[0];
  const flags = reports.filter((a) => a.ready && !a.form && a.p.active);
  const pending = d.answers.filter(
    (a) =>
      a.status === "Submitted" &&
      d.work.some(
        (t) => t.id === a.work && subjects.some((x) => x.id === t.subject),
      ),
  );
  const links = student
    ? ([
        ["Attendance", overview?.pct + "%", CalendarDays],
        [
          "Coursework",
          d.answers.filter(
            (a) =>
              a.status === "Accepted" &&
              d.work.some(
                (t) =>
                  t.id === a.work && subjects.some((x) => x.id === t.subject),
              ),
          ).length + " accepted",
          BookOpen,
        ],
        [
          "Clearance",
          (overview?.signed || 0) + " / " + subjects.length,
          ShieldCheck,
        ],
      ] as const)
    : admin
      ? ([
          ["Academics", d.colleges.length + " colleges", Building2],
          ["People", people.length + " accounts", Users],
          ["Coursework", subjects.length + " subjects", BookOpen],
        ] as const)
      : ([
          ["Attendance", students.length + " students", Users],
          ["Coursework", pending.length + " to review", ClipboardCheck],
          ["Coursework", subjects.length + " subjects", BookOpen],
        ] as const);
  const scopeSelect = (
    <div className="tools filters">
      {c && (
        <label>
          College
          <select
            value={c.id}
            onChange={(e) => {
              pick(e.target.value);
              select("");
              choose("");
              search("");
            }}
          >
            {d.colleges.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
                {x.active ? "" : " · Inactive"}
              </option>
            ))}
          </select>
        </label>
      )}
      {r && (
        <label>
          Class
          <select
            value={r.id}
            onChange={(e) => {
              select(e.target.value);
              choose("");
              search("");
            }}
          >
            {rooms.map((x) => (
              <option key={x.id} value={x.id}>
                {label(x)}
              </option>
            ))}
          </select>
        </label>
      )}
      {s && ["Coursework", "Attendance"].includes(tab) && (
        <label>
          Subject
          <select value={s.id} onChange={(e) => choose(e.target.value)}>
            {subjects.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
  const collegeFields = (edit = false) => (
    <form onSubmit={submit(edit ? "Edit college" : "Add college")}>
      {field("groupName", "College group", edit ? c.groupName : "")}
      {field("name", "College name", edit ? c.name : "")}
      {field(
        "contact",
        "Address & contact",
        edit ? c.contact : "",
        "text",
        false,
      )}
      {save(edit ? "Save college" : "Add college")}
    </form>
  );
  const filter = (
    <input
      type="search"
      placeholder="Search by name or ID"
      value={query}
      onChange={(e) => search(e.target.value)}
    />
  );
  const found = (p: Person) =>
    (p.name + " " + p.code).toLowerCase().includes(query.toLowerCase());
  const pair = (p: Person) => ({ person: p.id });
  return (
    <div className="workspace">
      <header>
        <div className="wrap bar">
          <strong>
            <i>
              <GraduationCap size={26} />
            </i>
            ClearCampus
          </strong>
          <div className="tools">
            <button onClick={load} aria-label="Refresh records">
              <RefreshCw size={18} />
            </button>
            {d.root && <a href="/demo">Student demo</a>}
            <div className="account">
              <i>{d.name.slice(0, 2).toUpperCase()}</i>
              <div>
                {d.name}
                <small>{active}</small>
              </div>
            </div>
          </div>
        </div>
        <nav className="wrap">
          {menu.map((n) => (
            <button
              key={n}
              onClick={() => open(n)}
              className={tab === n ? "active" : ""}
            >
              {n}
            </button>
          ))}
        </nav>
      </header>
      <main className="wrap">
        {(error || message || busy) && (
          <div
            role="status"
            className={"notice " + (error ? "orange" : "green")}
          >
            {error || message || "Saving…"}
            <button
              onClick={() => {
                warn("");
                tell("");
              }}
            >
              Dismiss
            </button>
          </div>
        )}
        {tab === "Home" ? (
          <>
            <section className="hero">
              <div className="eyebrow">
                <School size={18} />
                {c?.name || "College workspace"}
              </div>
              <h1>Welcome, {d.name.split(" ")[0]}!</h1>
              <p>
                {r
                  ? label(r)
                  : "Set up your academic session and manage exam clearance."}
              </p>
              {!r && !academic ? (
                <p>Waiting for a class assignment</p>
              ) : (
                <button
                  className="primary"
                  onClick={() =>
                    open(
                      !c || !r
                        ? "Academics"
                        : student || canApprove
                          ? "Clearance"
                          : "Coursework",
                    )
                  }
                >
                  <ShieldCheck size={18} />
                  {!c || !r
                    ? "Set up academics"
                    : student || canApprove
                      ? "Review clearance"
                      : "View coursework"}
                </button>
              )}
            </section>
            {c && scopeSelect}
            <div className="cards">
              {links.map(([title, value, Icon], i) => (
                <button
                  disabled={!menu.includes(title)}
                  key={i}
                  className="card metric"
                  onClick={() => open(menu.includes(title) ? title : "Home")}
                >
                  <div className="line">
                    <i className={["green", "purple", "blue"][i]}>
                      <Icon size={20} />
                    </i>
                    {title}
                    <ChevronRight size={18} />
                  </div>
                  <div className="value">{value}</div>
                </button>
              ))}
            </div>
            <div className="split">
              <Panel title={r ? "Subject progress" : "Get started"}>
                {!r ? (
                  <>
                    {d.root || academic ? (
                      <>
                        <p>
                          Start with your college and class. Then assign
                          students, a coordinator and subject faculty.
                        </p>
                        <button
                          className="primary"
                          onClick={() => open("Academics")}
                        >
                          Open academics
                        </button>
                      </>
                    ) : (
                      <p>
                        Your account is active. Ask the administrator to assign
                        your class or subject.
                      </p>
                    )}
                  </>
                ) : !subjects.length ? (
                  <p>No subjects assigned to this class.</p>
                ) : (
                  subjects.map((x) => {
                    const works = d.work.filter((t) => t.subject === x.id);
                    const signed = d.signoffs.filter((t) => t.subject === x.id);
                    const accepted = d.answers.filter(
                      (a) =>
                        works.some((t) => t.id === a.work) &&
                        a.status === "Accepted",
                    );
                    return (
                      <button
                        className="item"
                        key={x.id}
                        onClick={() => {
                          choose(x.id);
                          open("Coursework");
                        }}
                      >
                        <i className="purple">
                          <BookOpen size={18} />
                        </i>
                        <span>
                          {x.name}
                          <small>
                            {d.staff
                              .filter((t) => t.subject === x.id)
                              .map(
                                (t) =>
                                  people.find((p) => p.id === t.person)?.name,
                              )
                              .join(", ") || "Faculty unassigned"}
                          </small>
                        </span>
                        {student ? (
                          badge(
                            signed.length
                              ? "Cleared"
                              : accepted.length +
                                  " / " +
                                  works.length +
                                  " accepted",
                          )
                        ) : (
                          <small>
                            {signed.length} / {students.length} cleared
                          </small>
                        )}
                        <ChevronRight size={16} />
                      </button>
                    );
                  })
                )}
              </Panel>
              <Panel title="Action items">
                {!c && (
                  <p>
                    Add your first college to begin. Sample records are kept in
                    the separate student demo.
                  </p>
                )}
                {c && admin && (
                  <>
                    <p>
                      {rooms.length} classes ·{" "}
                      {people.filter((p) => p.role === "Student").length}{" "}
                      students ·{" "}
                      {
                        people.filter((p) =>
                          ["Faculty", "Coordinator"].includes(p.role),
                        ).length
                      }{" "}
                      teaching staff
                    </p>
                    {accounts && (
                      <button className="muted" onClick={() => open("People")}>
                        Manage accounts
                      </button>
                    )}
                  </>
                )}
                {r && (
                  <>
                    {student && overview && badge(overview.status)}
                    {canApprove && (
                      <p>
                        {flags.length} ready for approval ·{" "}
                        {
                          reports.filter((a) => a.form && !a.form.forwarded)
                            .length
                        }{" "}
                        awaiting forwarding
                      </p>
                    )}
                    <p>
                      {r.closed ? "Attendance closed" : "Attendance open"} ·{" "}
                      {calendar.length} months
                    </p>
                    {!student && (
                      <p>{pending.length} submissions awaiting review</p>
                    )}
                    {student &&
                      d.work
                        .filter(
                          (t) =>
                            subjects.some((x) => x.id === t.subject) &&
                            !d.answers.some(
                              (a) => a.work === t.id && a.status === "Accepted",
                            ),
                        )
                        .map((t) => (
                          <button
                            className="item"
                            key={t.id}
                            onClick={() => {
                              choose(t.subject);
                              open("Coursework");
                            }}
                          >
                            {t.name}
                            <small>
                              {d.answers.find((a) => a.work === t.id)?.status ||
                                "Due " + t.deadline}
                            </small>
                          </button>
                        ))}
                  </>
                )}
                {d.root && (
                  <a className="inline" href="/demo">
                    <FileText size={18} />
                    Explore the student demo
                  </a>
                )}
              </Panel>
            </div>
          </>
        ) : (
          <>
            <div className="title">
              <h1>{tab}</h1>
              {scopeSelect}
            </div>
            {!c && tab !== "Academics" && (
              <Panel title="No college yet">
                <button className="primary" onClick={() => open("Academics")}>
                  Add your college
                </button>
              </Panel>
            )}
            {tab === "Academics" && (
              <div className="split" key={c?.id + (r?.id || "")}>
                <div>
                  {d.root && (
                    <Panel title="New college">{collegeFields()}</Panel>
                  )}
                  {c && d.root && (
                    <Panel title="College details">
                      {collegeFields(true)}
                      {btn(
                        "Toggle college",
                        {},
                        c.active ? "Deactivate college" : "Reactivate college",
                      )}
                    </Panel>
                  )}
                  {c && (
                    <Panel title="New class">
                      <form onSubmit={submit("Create class")}>
                        <div className="dual">
                          {field("department", "Department")}
                          {field("program", "Program (UG / PG)")}
                          {field("course", "Course")}
                          {field("session", "Session (2026–27)")}
                          {choice("cycle", "Exam cycle", ["Semester", "Year"])}
                          {field("term", "Term number", "", "number")}
                          {field("section", "Section")}
                          {field("start", "First month", "", "month")}
                          {field("end", "Last month", "", "month")}
                        </div>
                        {save("Create class")}
                      </form>
                    </Panel>
                  )}
                </div>
                <div>
                  {r ? (
                    <Panel title={label(r)}>
                      <p>
                        {r.department} · {r.program} · {r.start} to {r.end}
                      </p>
                      {!d.forms.some((f) => f.room === r.id) && (
                        <details key={r.id}>
                          <summary>Edit class details</summary>
                          <form onSubmit={submit("Update class")}>
                            {field("department", "Department", r.department)}
                            {field("program", "Program", r.program)}
                            {field("course", "Course", r.course)}
                            {field("section", "Section", r.section)}
                            {field("session", "Session", r.session)}
                            {save("Save changes")}
                          </form>
                        </details>
                      )}
                      {subjects.map((x) => (
                        <div key={x.id} className="task">
                          <b>{x.name}</b>
                          <small>
                            {d.staff
                              .filter((a) => a.subject === x.id)
                              .map(
                                (a) =>
                                  people.find((p) => p.id === a.person)?.name,
                              )
                              .join(", ") || "No faculty assigned"}
                          </small>
                          <form
                            onSubmit={submit("Assign faculty", {
                              subject: x.id,
                            })}
                          >
                            <select required name="person" aria-label="Faculty">
                              <option value="">Choose faculty</option>
                              {people
                                .filter(
                                  (p) =>
                                    ["Faculty", "Coordinator"].includes(
                                      p.role,
                                    ) && p.active,
                                )
                                .map((p) => (
                                  <option value={p.id} key={p.id}>
                                    {p.name} · {p.code}
                                  </option>
                                ))}
                            </select>
                            {save("Assign faculty")}
                          </form>
                        </div>
                      ))}
                      {!r.closed && (
                        <form onSubmit={submit("Add subject")}>
                          {field("name", "Subject name")}
                          {save("Add subject")}
                        </form>
                      )}
                      <button className="muted" onClick={() => open("People")}>
                        Manage class roster
                      </button>
                    </Panel>
                  ) : (
                    <Panel title="Academic structure">
                      <p>
                        Each class belongs to a department, program, course and
                        session. Choose semester or yearly exams for each class.
                      </p>
                    </Panel>
                  )}
                </div>
              </div>
            )}
            {tab === "People" && c && (
              <div className="split" key={c.id + r?.id}>
                <Panel title="College directory">
                  {filter}
                  {people.filter(found).map((p) => (
                    <details key={p.id}>
                      <summary>
                        {p.name} · {p.code}
                        <small>
                          {p.role} · {p.active ? "Active" : "Inactive"}{" "}
                          {roster.some((x) => x.person === p.id)
                            ? " · In class"
                            : ""}
                        </small>
                      </summary>
                      <p>
                        {p.email} {p.phone}
                      </p>
                      {d.roster
                        .filter((x) => x.person === p.id)
                        .map((x) => (
                          <small key={x.id}>
                            {rooms.find((t) => t.id === x.room)?.course} ·{" "}
                            {rooms.find((t) => t.id === x.room)?.term} ·{" "}
                            {rooms.find((t) => t.id === x.room)?.session}
                          </small>
                        ))}
                      {academic &&
                        r &&
                        !r.closed &&
                        ["Student", "Coordinator"].includes(p.role) &&
                        !roster.some((x) => x.person === p.id) &&
                        btn(
                          "Assign class",
                          pair(p),
                          "Enroll in selected class",
                        )}
                      {accounts && (p.role !== "Admin" || d.root) && (
                        <>
                          <form onSubmit={submit("Edit account", pair(p))}>
                            {field("name", "Name", p.name)}
                            {field("phone", "Contact", p.phone, "text", false)}
                            {p.role === "Admin" && permissions(p)}
                            {save("Update account")}
                          </form>
                          {btn(
                            "Toggle account",
                            pair(p),
                            p.active ? "Deactivate" : "Reactivate",
                          )}
                        </>
                      )}
                    </details>
                  ))}
                  {!people.length && <p>No accounts yet.</p>}
                </Panel>
                {accounts && (
                  <div>
                    <Panel title="New account">
                      <p>
                        Use the person’s sign-in email. Site access is managed
                        separately.{" "}
                        {academic
                          ? "Students and coordinators join the selected open class."
                          : "An academic administrator assigns the class."}
                      </p>
                      <form onSubmit={submit("Add account")}>
                        <label>
                          Role
                          <select
                            name="role"
                            value={role}
                            onChange={(e) => as(e.target.value)}
                          >
                            {roles
                              .filter((x) => x !== "Admin" || d.root)
                              .map((x) => (
                                <option key={x}>{x}</option>
                              ))}
                          </select>
                        </label>
                        {field("name", "Full name")}
                        {field(
                          "code",
                          role === "Student"
                            ? "Enrollment number"
                            : "Employee ID",
                        )}
                        {field("email", "Email", "", "email")}
                        {field("phone", "Contact", "", "text", false)}
                        {role === "Admin" && permissions()}
                        {save("Add account")}
                      </form>
                    </Panel>
                    <Panel title="Import students">
                      <p>
                        Paste up to 40 comma-separated rows without a header.
                        Use name, email, enrollment number and optional phone.
                      </p>
                      <form onSubmit={submit("Import students")}>
                        <textarea
                          required
                          name="csv"
                          rows={5}
                          placeholder="Anu Shah, anu@example.edu, ST101"
                        />
                        {save("Import students")}
                      </form>
                    </Panel>
                  </div>
                )}
              </div>
            )}
            {["Attendance", "Coursework", "Clearance"].includes(tab) &&
              !s &&
              c && (
                <Panel title="No subjects yet">
                  <p>Create a class and assign its subjects to get started.</p>
                </Panel>
              )}
            {tab === "Attendance" && s && (
              <div className="split">
                <Panel title={s.name}>
                  <div className="table">
                    <table>
                      <thead>
                        <tr>
                          <th>Student</th>
                          {calendar.map((v) => (
                            <th key={v}>{v}</th>
                          ))}
                          <th>Overall</th>
                        </tr>
                      </thead>
                      <tbody>
                        {students.map((p) => {
                          const a = d.attendance.filter(
                            (x) => x.student === p.id && x.subject === s.id,
                          );
                          const total = a.reduce((n, v) => n + v.total, 0),
                            count = a.reduce((n, v) => n + v.attended, 0);
                          return (
                            <tr key={p.id}>
                              <td>
                                {p.name}
                                <small>{p.code}</small>
                              </td>
                              {calendar.map((v) => {
                                const x = a.find((t) => t.month === v);
                                return (
                                  <td key={v}>
                                    {x ? x.attended + "/" + x.total : "—"}
                                  </td>
                                );
                              })}
                              <td>
                                {total
                                  ? Math.floor((count * 10000) / total) / 100 +
                                    "%"
                                  : "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {manages("Attendance") && (
                    <>
                      <p>
                        Closing freezes monthly entries for the entire class.
                        Reopen to correct counts before the first exam form is
                        approved.
                      </p>
                      {btn(r.closed ? "Reopen attendance" : "Close attendance")}
                    </>
                  )}
                </Panel>
                <Panel
                  title={
                    r.closed
                      ? "Attendance closed"
                      : teacher || manages("Attendance")
                        ? "Monthly entry"
                        : "Attendance summary"
                  }
                >
                  {!r.closed &&
                  (teacher || manages("Attendance")) &&
                  students.length > 0 ? (
                    <>
                      <label>
                        Month
                        <select
                          value={m}
                          onChange={(e) => period(e.target.value)}
                        >
                          {calendar.map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                        </select>
                      </label>
                      <form
                        key={s.id + m + d.revision}
                        onSubmit={submit("Save attendance")}
                      >
                        {field(
                          "total",
                          "Classes held",
                          String(
                            d.attendance.find(
                              (a) => a.month === m && a.subject === s.id,
                            )?.total ?? "",
                          ),
                          "number",
                        )}
                        <small>
                          Enter classes attended. Blank counts keep their
                          existing values. Save up to 90 students at once.
                        </small>
                        {filter}
                        {students
                          .filter(found)
                          .slice(0, 90)
                          .map((p) => (
                            <div key={p.id}>
                              {field(
                                p.id,
                                p.name + " · " + p.code,
                                String(
                                  d.attendance.find(
                                    (a) =>
                                      a.student === p.id &&
                                      a.subject === s.id &&
                                      a.month === m,
                                  )?.attended ?? "",
                                ),
                                "number",
                                false,
                              )}
                            </div>
                          ))}
                        {save("Save attendance")}
                      </form>
                    </>
                  ) : (
                    <p>
                      {student && overview
                        ? overview.pct + "% across all subjects. "
                        : ""}
                      Minimum overall attendance is 75%. A dash means no entry
                      has been recorded.
                    </p>
                  )}
                </Panel>
              </div>
            )}
            {tab === "Coursework" && s && (
              <div className="split" key={s.id}>
                <div>
                  <Panel title={s.name}>
                    {!tasks.length && (
                      <p>No coursework published for this subject.</p>
                    )}
                    {tasks.map((t) => (
                      <article className="task" key={t.id}>
                        <h3>{t.name}</h3>
                        <small>
                          {t.kind} · Due {t.deadline} IST
                        </small>
                        <p>{t.description}</p>
                        {download(t.file)}
                        {students.map((p) => {
                          const a = d.answers.find(
                            (x) => x.work === t.id && x.student === p.id,
                          );
                          const context = { work: t.id, person: p.id };
                          return (
                            <div className="entry" key={p.id}>
                              <div className="tools">
                                <b>{p.name}</b>
                                {badge(
                                  a?.status ||
                                    (t.kind === "Physical"
                                      ? "In person"
                                      : "Pending"),
                                )}
                              </div>
                              {a && (
                                <>
                                  <small>{time(a.stamp)}</small>
                                  {download(a.file)}
                                  {a.note && <p>{a.note}</p>}
                                </>
                              )}
                              {student &&
                                t.kind !== "Physical" &&
                                (!a || a.status === "Returned") && (
                                  <form onSubmit={submit("Submit", context)}>
                                    {attachment(true)}
                                    {save("Submit")}
                                  </form>
                                )}
                              {teacher &&
                                t.kind === "Physical" &&
                                !a &&
                                btn(
                                  "Accept",
                                  context,
                                  "Verify physical submission",
                                )}
                              {teacher && a?.status === "Submitted" && (
                                <>
                                  {btn("Accept", context)}
                                  <form onSubmit={submit("Return", context)}>
                                    {field("note", "Feedback for correction")}
                                    {save("Return for changes")}
                                  </form>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </article>
                    ))}
                  </Panel>
                </div>
                <div>
                  {teacher && !d.signoffs.some((x) => x.subject === s.id) && (
                    <Panel title="New requirement">
                      <form onSubmit={submit("Publish task")}>
                        {field("name", "Title")}
                        {choice("kind", "Type", [
                          "Assignment",
                          "Practical",
                          "Document",
                          "Physical",
                        ])}
                        <label>
                          Instructions
                          <textarea name="description" required />
                        </label>
                        {field("deadline", "Deadline (IST)", "", "date")}
                        {attachment(false)}
                        {save("Publish task")}
                      </form>
                    </Panel>
                  )}
                  <Panel title="Faculty clearance">
                    {teacher && (
                      <p>
                        Publish every required task before the first clearance.
                        Approving a student locks their subject record.
                      </p>
                    )}
                    {students.map((p) => {
                      const signed = d.signoffs.find(
                        (x) => x.student === p.id && x.subject === s.id,
                      );
                      return (
                        <div className="entry" key={p.id}>
                          <b>{p.name}</b>
                          {signed ? (
                            <>
                              <small>
                                {signed.teacher} · {time(signed.stamp)}
                              </small>
                              {badge("Cleared")}
                            </>
                          ) : teacher ? (
                            btn("Clear subject", pair(p))
                          ) : (
                            badge("Pending")
                          )}
                        </div>
                      );
                    })}
                  </Panel>
                </div>
              </div>
            )}
            {tab === "Clearance" && s && (
              <>
                <Panel title={student ? "Exam eligibility" : "Class clearance"}>
                  <p>
                    Forms require complete attendance of at least 75%, every
                    faculty sign-off and a closed attendance period.
                  </p>
                  {!student && (
                    <div className="tools">
                      {filter}
                      <button
                        className="muted"
                        onClick={() =>
                          exportCsv(
                            [
                              [
                                "Name",
                                "ID",
                                "Attended",
                                "Held",
                                "Percent",
                                "Faculty approvals",
                                "Status",
                                "Form",
                              ],
                              ...reports.map((a) => [
                                a.p.name,
                                a.p.code,
                                a.attended,
                                a.total,
                                a.pct,
                                a.signed,
                                a.status,
                                a.form?.id || "",
                              ]),
                            ],
                            "Clearance",
                          )
                        }
                      >
                        <Download size={16} />
                        Export CSV
                      </button>
                      {canApprove &&
                        flags.length > 0 &&
                        flags.length <= 90 &&
                        btn(
                          "Approve ready",
                          {},
                          "Approve all ready (" + flags.length + ")",
                        )}
                      {reports.some((a) => a.form) && (
                        <button
                          className="muted"
                          onClick={() =>
                            printForms(
                              reports.filter((a) => a.form).map((a) => a.p.id),
                            )
                          }
                        >
                          <Printer size={16} />
                          Print approved
                        </button>
                      )}
                    </div>
                  )}
                  {reports
                    .filter((a) => found(a.p))
                    .map((a) => (
                      <article className="entry" key={a.p.id}>
                        <div className="tools">
                          <b>
                            {a.p.name} · {a.p.code}
                          </b>
                          {badge(a.status)}
                          <small>
                            {a.attended} / {a.total} classes · {a.pct}% ·{" "}
                            {a.signed}/{subjects.length} cleared
                          </small>
                        </div>
                        <details open={student}>
                          <summary>Subject approvals</summary>
                          {subjects.map((x) => {
                            const sign = d.signoffs.find(
                              (t) => t.subject === x.id && t.student === a.p.id,
                            );
                            return (
                              <div key={x.id} className="item">
                                {x.name}
                                <small>
                                  {sign
                                    ? sign.teacher + " · " + time(sign.stamp)
                                    : "Pending"}
                                </small>
                              </div>
                            );
                          })}
                        </details>
                        {a.form ? (
                          <>
                            <p>
                              Approved by {a.form.approver} ·{" "}
                              {time(a.form.stamp)}
                            </p>
                            <div className="tools">
                              <button
                                className="primary"
                                onClick={() => printForms([a.p.id])}
                              >
                                <Printer size={16} />
                                Print / Save PDF
                              </button>
                              {canApprove &&
                                !a.form.forwarded &&
                                btn("Mark forwarded", pair(a.p))}
                            </div>
                          </>
                        ) : (
                          canApprove &&
                          a.ready &&
                          a.p.active &&
                          btn("Approve", pair(a.p))
                        )}
                      </article>
                    ))}
                  <small>
                    Forwarding status is recorded manually after submission on
                    the university portal.
                  </small>
                </Panel>
              </>
            )}
            {tab === "Activity" && (
              <Panel title="Latest 200 changes">
                <button
                  className="muted"
                  onClick={() =>
                    exportCsv(
                      [
                        ["Time", "Actor", "Action", "Details"],
                        ...d.events.map((e) => [
                          e.stamp,
                          e.actor,
                          e.action,
                          e.details,
                        ]),
                      ],
                      "Activity",
                    )
                  }
                >
                  Export activity
                </button>
                {d.events.map((e) => (
                  <article className="entry" key={e.id}>
                    <b>{e.action}</b>
                    <small>
                      {time(e.stamp)} · {e.actor}
                    </small>
                    <p>{e.details}</p>
                  </article>
                ))}
              </Panel>
            )}
          </>
        )}
        <footer>
          <a href="/guide">Project guide</a> · {d.email} · {active} · Times in
          IST
        </footer>
      </main>
      <div className="print">
        {reports
          .filter((a) => a.form && print.includes(a.p.id))
          .map((a) => (
            <article key={a.p.id}>
              <h1>{c.name}</h1>
              <small>{c.contact}</small>
              <h2>Examination clearance form</h2>
              <p>
                Form {a.form?.id} · {time(a.form!.stamp)}
              </p>
              <p>
                {a.p.name} · {a.p.code}
              </p>
              <p>
                {r.department} · {r.program} · {label(r)}
              </p>
              {subjects.map((x) => (
                <p key={x.id}>
                  {x.name} ·{" "}
                  {
                    d.signoffs.find(
                      (t) => t.subject === x.id && t.student === a.p.id,
                    )?.teacher
                  }
                </p>
              ))}
              <p>
                Attendance {a.pct}% · Eligible · Approved by {a.form?.approver}
              </p>
              <small>
                College clearance only. University submission is a separate
                step.
              </small>
            </article>
          ))}
      </div>
    </div>
  );
}
