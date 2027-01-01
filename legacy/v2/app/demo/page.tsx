"use client";
import { useState, useEffect } from "react";
import {
  GraduationCap,
  LayoutDashboard,
  CalendarCheck,
  BookOpen,
  ShieldCheck,
  Bell,
  ChevronDown,
  ChevronRight,
  Brain,
  ScanEye,
  Network,
  Languages,
  Cloud,
  Folder,
  FileText,
  ClipboardCheck,
  CheckCircle2,
  Clock3,
  Upload,
  X,
  Building2,
  Printer,
} from "lucide-react";
import { initial, faculty, tasks, months, rate, ready } from "../model";
const nav = ["Overview", "Attendance", "Coursework", "Exam clearance"];
const icons = [LayoutDashboard, CalendarCheck, BookOpen, ShieldCheck];
const subjects = [Brain, ScanEye, Network, Languages, Cloud, Folder];
const colors = ["purple", "blue", "orange", "pink", "green", "blue"];
const roles = ["Student", "Faculty", "Coordinator"];
const profile = "B.Tech AIML  ·  Semester VII  ·  Section A";
const tone = (status: string) =>
  status === "Cleared" ? "green" : status === "In review" ? "blue" : "orange";
export default function Home() {
  const [s, set] = useState(initial),
    [page, go] = useState(0),
    [role, as] = useState(0),
    [id, open] = useState(-1),
    [month, select] = useState(4);
  const [history, log] = useState<{ action: string; recorded: string }[]>([]),
    [busy, wait] = useState(true),
    [error, warn] = useState("");
  async function load() {
    const r = await fetch("/api/record", { cache: "no-store" });
    if (!r.ok) throw Error("Could not load saved records.");
    const data = (await r.json()) as {
      state: typeof initial;
      history: typeof history;
    };
    set(data.state);
    log(data.history);
  }
  useEffect(() => {
    load()
      .catch((e) => warn(e.message))
      .finally(() => wait(false));
  }, []);
  async function save(action: string, form?: HTMLFormElement) {
    wait(true);
    warn("");
    try {
      const body = new FormData(form);
      Object.entries({
        action,
        index: id,
        revision: s.revision,
        month,
      }).forEach(([k, v]) => body.set(k, String(v)));
      const r = await fetch("/api/record", {
        method: "POST",
        body,
        headers: { "X-Campus": "demo" },
      });
      if (!r.ok)
        throw Error(
          r.status === 409
            ? await r.text()
            : "Could not save. Please try again.",
        );
      set(await r.json());
      open(-1);
      await load();
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const row = s.rows[id],
    pct = rate(s.rows),
    done = s.rows.filter((r) => r.status === "Cleared").length;
  const waiting = s.rows.filter((r) => r.status === "In review").length;
  const next = s.rows.findIndex((r) =>
    role === 1
      ? r.status === "In review"
      : ["Pending", "Returned"].includes(r.status),
  );
  const stage = s.forwarded
    ? "Forwarded"
    : s.approved
      ? "Approved"
      : pct < 75
        ? "Ineligible"
        : ready(s)
          ? "Awaiting approval"
          : "In progress";
  function view(i: number) {
    open(-1);
    go(i);
    window.scrollTo(0, 0);
  }
  function detail(i: number) {
    select(4);
    open(i);
  }
  const alert = error && (
    <p role="alert">
      {error} <button onClick={() => location.reload()}>Reload</button>
    </p>
  );
  const printForm = (
    <article className="print">
      <h1>Acropolis Institute of Technology and Research</h1>
      <h2>Sample examination form · 2026–27</h2>
      <p>CC-2026-001 · Abhas Jaiswal · DEMO001</p>
      <p>
        {profile} · {pct}% attendance
      </p>
      {s.rows.map((r) => (
        <p key={r.name}>
          {r.name} — {rate([r])}% · {r.status}
        </p>
      ))}
      <b>Coordinator approved · {stage}</b>
      <p>For demonstration only. No university submission.</p>
    </article>
  );
  return (
    <>
      <header>
        <div className="wrap bar">
          <strong>
            <i>
              <GraduationCap size={26} />
            </i>
            ClearCampus
          </strong>
          <nav>
            {nav.map((n, i) => {
              const Icon = icons[i];
              return (
                <button
                  className={page === i ? "active" : ""}
                  key={n}
                  onClick={() => view(i)}
                >
                  <Icon size={18} />
                  {n}
                </button>
              );
            })}
          </nav>
          <button
            aria-label="Activity"
            className="bell"
            onClick={() => open(10)}
          >
            <Bell size={21} />
          </button>
          <label className="account">
            <i>{["AJ", "SK", "RM"][role]}</i>
            <span>
              {roles[role]}
              <small>Demo view</small>
            </span>
            <ChevronDown size={16} />
            <select
              aria-label="Demo role"
              value={role}
              onChange={(e) => {
                const n = Number(e.target.value);
                as(n);
                view([0, 2, 3][n]);
              }}
            >
              {roles.map((n, i) => (
                <option key={n} value={i}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>
      <main className="wrap">
        {id < 0 && alert}
        {page === 0 ? (
          <section className="hero">
            <div className="eyebrow">
              <Building2 size={16} /> Acropolis Institute of Technology and
              Research
            </div>
            <h1>
              {
                [
                  "Welcome back, Abhas!",
                  "Faculty overview",
                  "Coordinator overview",
                ][role]
              }
            </h1>
            <p>{profile}</p>
            <button className="primary" onClick={() => view(3)}>
              <ShieldCheck size={18} />
              View exam clearance
            </button>
          </section>
        ) : (
          <div className="title">
            <h1>{nav[page]}</h1>
            <p>Abhas Jaiswal · {profile}</p>
          </div>
        )}
        {page === 0 && (
          <section className="cards">
            {[
              [
                "Overall attendance",
                pct + "%",
                pct >= 75 ? "Eligible" : "Shortage",
                "75% minimum",
              ],
              [
                "Coursework",
                done + waiting + " / 6",
                "",
                6 - done - waiting + " pending",
              ],
              ["Faculty clearance", done + " / 6", "", 6 - done + " remaining"],
            ].map(([label, value, badge, desc], k) => {
              const Icon = [CalendarCheck, BookOpen, ClipboardCheck][k];
              return (
                <button
                  className="card metric"
                  key={label}
                  onClick={() => view(k + 1)}
                >
                  <div className="line">
                    <i className={["green", "purple", "blue"][k]}>
                      <Icon size={21} />
                    </i>
                    {label}
                    <ChevronRight size={17} />
                  </div>
                  <div className="value">
                    {value}
                    {badge && (
                      <em className={pct >= 75 ? "green" : "orange"}>
                        {badge}
                      </em>
                    )}
                    <small>{desc}</small>
                  </div>
                  <div className="track">
                    {k === 0 ? (
                      <b style={{ width: pct + "%" }} />
                    ) : (
                      s.rows.map((r, i) => (
                        <b
                          key={i}
                          style={{
                            background:
                              i < (k === 1 ? done + waiting : done)
                                ? k === 1
                                  ? "#9274db"
                                  : "#528fed"
                                : "transparent",
                          }}
                        />
                      ))
                    )}
                  </div>
                </button>
              );
            })}
          </section>
        )}
        <div className="grid">
          <section className="card list">
            <div className="heading">
              <h2>
                {
                  [
                    "Subject clearance",
                    "Monthly attendance",
                    "Coursework",
                    "Faculty approvals",
                  ][page]
                }
              </h2>
              {page === 0 ? (
                <button className="link" onClick={() => view(3)}>
                  View all
                </button>
              ) : (
                <small>6 subjects</small>
              )}
            </div>
            <div className="table">
              <table>
                <thead>
                  <tr>
                    <th>Subject</th>
                    {page === 1 ? (
                      months.map((m) => <th key={m}>{m.slice(0, 3)}</th>)
                    ) : (
                      <th>{page === 2 ? "Requirement" : "Attendance"}</th>
                    )}
                    <th>{page === 1 ? "Overall" : "Status"}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {s.rows.map((r, i) => {
                    const Icon = subjects[i];
                    return (
                      <tr key={r.name} onClick={() => detail(i)}>
                        <td>
                          <button>
                            <i className={colors[i]}>
                              <Icon size={20} />
                            </i>
                            <span>
                              {r.name}
                              <small>{faculty[i]}</small>
                            </span>
                          </button>
                        </td>
                        {page === 1 ? (
                          r.attendance.map((a, j) => (
                            <td key={j}>{a.join("/")}</td>
                          ))
                        ) : (
                          <td>{page === 2 ? tasks[i] : rate([r]) + "%"}</td>
                        )}
                        <td>
                          {page === 1 ? (
                            rate([r]) + "%"
                          ) : (
                            <em className={tone(r.status)}>
                              {r.status === "Cleared" ? (
                                <CheckCircle2 size={14} />
                              ) : (
                                <Clock3 size={14} />
                              )}
                              {r.status}
                            </em>
                          )}
                        </td>
                        <td>
                          <ChevronRight size={16} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
          <aside>
            {page === 3 || page === 1 ? (
              <section className="card side">
                <h2>{page === 3 ? "Exam form" : "Attendance summary"}</h2>
                <h1>{pct}%</h1>
                <p>Overall attendance · 75% required</p>
                {page === 3 && (
                  <>
                    <em className={s.approved ? "green" : "orange"}>{stage}</em>
                    <p>{done} of 6 faculty approvals</p>
                    {role === 2 && ready(s) && !s.approved && (
                      <button
                        className="primary"
                        disabled={busy}
                        onClick={() => save("Approved")}
                      >
                        Approve clearance
                      </button>
                    )}
                    {ready(s) && !s.approved && role !== 2 && (
                      <p>Switch to Coordinator to approve.</p>
                    )}
                    {s.approved && (
                      <button
                        className="primary"
                        onClick={() => window.print()}
                      >
                        <Printer size={17} />
                        Print / Save PDF
                      </button>
                    )}
                    {role === 2 && s.approved && !s.forwarded && (
                      <>
                        <p>
                          Manual tracking only. This does not submit to the
                          university.
                        </p>
                        <button
                          disabled={busy}
                          className="link"
                          onClick={() => save("Forwarded")}
                        >
                          Mark as forwarded
                        </button>
                      </>
                    )}
                  </>
                )}
                {page === 1 && (
                  <p>
                    Attendance is weighted by classes held across all subjects.{" "}
                    {role === 1
                      ? "Select a subject to edit counts."
                      : "Select a subject for details."}
                  </p>
                )}
              </section>
            ) : null}
            <section className="card side">
              <div className="heading">
                <h2>Action items</h2>
                <em>{6 - done}</em>
              </div>
              {s.rows.map(
                (r, i) =>
                  r.status !== "Cleared" && (
                    <div className="task" key={i}>
                      <div className="line">
                        <i className={tone(r.status)}>
                          {r.status === "In review" ? (
                            <Clock3 size={20} />
                          ) : (
                            <FileText size={20} />
                          )}
                        </i>
                        <div>
                          <b>{tasks[i]}</b>
                          <small>{r.name}</small>
                        </div>
                      </div>
                      <button
                        className={
                          r.status === "In review" ? "muted" : "primary"
                        }
                        onClick={() => detail(i)}
                      >
                        {r.status === "In review" ? (
                          role === 1 ? (
                            "Review submission"
                          ) : (
                            "Awaiting faculty review"
                          )
                        ) : role === 0 ? (
                          <>
                            <Upload size={16} />
                            Submit work
                          </>
                        ) : (
                          "View details"
                        )}
                      </button>
                    </div>
                  ),
              )}
              {done === 6 && <p>All subjects cleared. {stage}</p>}
            </section>
            {next < 0 && waiting > 0 && role === 0 && (
              <p>
                Switch to Faculty from the profile menu to review submissions.
              </p>
            )}
          </aside>
        </div>
        <footer>
          <a href="/">College workspace</a> · Private demo with sample records · 2026–27
        </footer>
      </main>
      {id >= 0 && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) open(-1);
          }}
        >
          <dialog
            open
            onKeyDown={(e) => {
              if (e.key === "Escape") open(-1);
            }}
          >
            <button
              aria-label="Close"
              className="close"
              autoFocus
              onClick={() => open(-1)}
            >
              <X />
            </button>
            {row ? (
              <>
                <small>
                  {row.name} · {faculty[id]}
                </small>
                <h2>{tasks[id]}</h2>
                <em className={tone(row.status)}>{row.status}</em>
                <p>Abhas Jaiswal · {rate([row])}% attendance</p>
                {row.note && <p>Faculty feedback — {row.note}</p>}
                {row.file ? (
                  <a href={"/api/record?file=" + id}>Download {row.file}</a>
                ) : (
                  row.status === "In review" && (
                    <p>
                      Sample submission — Text processing uses tokenisation,
                      stop word removal and lemmatisation.
                    </p>
                  )
                )}
                {role === 0 && ["Pending", "Returned"].includes(row.status) && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      save("Submitted", e.currentTarget);
                    }}
                  >
                    Upload a sample PDF, DOC or DOCX up to 10 MB.{" "}
                    <input
                      required
                      type="file"
                      name="file"
                      accept=".pdf,.doc,.docx"
                    />
                    <button disabled={busy} className="primary">
                      Submit for review
                    </button>
                  </form>
                )}
                {role === 1 && row.status === "In review" && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      save(
                        (
                          (e.nativeEvent as SubmitEvent)
                            .submitter as HTMLButtonElement
                        ).value,
                        e.currentTarget,
                      );
                    }}
                  >
                    <textarea
                      name="note"
                      placeholder="Feedback for student"
                      maxLength={500}
                    />
                    <button value="Cleared" disabled={busy} className="primary">
                      Approve subject
                    </button>
                    <button value="Returned" disabled={busy}>
                      Return for changes
                    </button>
                  </form>
                )}
                {role === 1 && !s.approved && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      save("Attendance", e.currentTarget);
                    }}
                  >
                    <b>Monthly attendance</b>
                    <select
                      value={month}
                      onChange={(e) => select(Number(e.target.value))}
                    >
                      {months.map((m, i) => (
                        <option value={i} key={i}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <div key={month} className="line">
                      {["attended", "total"].map((n, i) => (
                        <label key={n}>
                          {n}
                          <input
                            required
                            type="number"
                            min={i}
                            max={500}
                            name={n}
                            defaultValue={row.attendance[month][i]}
                          />
                        </label>
                      ))}
                    </div>
                    <button className="primary" disabled={busy}>
                      Save attendance
                    </button>
                  </form>
                )}
              </>
            ) : (
              <>
                <h2>Recent activity</h2>
                {!history.length && (
                  <p>No changes yet. Open a subject to get started.</p>
                )}
                {history.map((h, i) => (
                  <p key={i}>
                    {h.action}
                    <small>{new Date(h.recorded).toLocaleString()}</small>
                  </p>
                ))}
              </>
            )}
            {alert}
          </dialog>
        </div>
      )}
      {s.approved && printForm}
    </>
  );
}
