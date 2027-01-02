import {
  access,
  blank,
  enrolled,
  months,
  permits,
  progress,
  roles,
  type Portal,
  type Tables,
} from "../../academic";
export type Actor = { userId: string; email: string; displayName: string };
export class Rejection extends Error {}
function check(
  value: unknown,
  message = "You do not have access to this action.",
): asserts value {
  if (!value) throw new Rejection(message);
}
const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const dateIndia = () =>
  new Date(Date.now() + 19800000).toISOString().slice(0, 10);
export async function isOwner(db: D1Database, user: Actor) {
  const first = await db
    .prepare("SELECT uid FROM owner LIMIT 1")
    .first<string>("uid");
  if (first) return first === user.userId;
  // The site is private to its sole owner at provisioning. Pin their site ID once.
  await db
    .prepare(
      "INSERT INTO owner SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM owner)",
    )
    .bind(user.userId, user.displayName, user.email)
    .run();
  return (
    (await db.prepare("SELECT uid FROM owner LIMIT 1").first<string>("uid")) ===
    user.userId
  );
}
export async function read(db: D1Database, user: Actor): Promise<Portal> {
  const root = await isOwner(db, user);
  if (!root)
    await db
      .prepare("UPDATE people SET uid=? WHERE uid='' AND email=? AND active=1")
      .bind(user.userId, user.email.toLowerCase())
      .run();
  const me = root
    ? null
    : await db
        .prepare("SELECT id,college FROM people WHERE uid=? AND active=1")
        .bind(user.userId)
        .first<{ id: string; college: string }>();
  check(root || me, "No active college account is linked to this sign-in.");
  const keys = Object.keys(blank) as (keyof Tables)[];
  const room = "SELECT id FROM classes WHERE college=?";
  const subject = "SELECT id FROM subjects WHERE room IN (" + room + ")";
  const filters: Record<keyof Tables, string> = {
    colleges: "id=?",
    people: "college=?",
    classes: "college=?",
    events: "college=?",
    roster: "room IN (" + room + ")",
    subjects: "room IN (" + room + ")",
    staff: "subject IN (" + subject + ")",
    work: "subject IN (" + subject + ")",
    answers: "work IN (SELECT id FROM work WHERE subject IN (" + subject + "))",
    attendance: "subject IN (" + subject + ")",
    signoffs: "subject IN (" + subject + ")",
    forms: "room IN (" + room + ")",
  };
  const result = await db.batch([
    ...keys.map((k) => {
      const sql =
        "SELECT * FROM " +
        k +
        (root ? "" : " WHERE " + filters[k]) +
        (k === "events" ? " ORDER BY id DESC LIMIT 200" : "");
      return root ? db.prepare(sql) : db.prepare(sql).bind(me!.college);
    }),
    db.prepare("SELECT coalesce(max(id),0) AS revision FROM events"),
  ]);
  const d = Object.fromEntries(
    keys.map((k, i) => [k, result[i].results]),
  ) as unknown as Portal;
  Object.assign(d, {
    root,
    me: me?.id || "",
    email: user.email,
    name: user.displayName,
    revision: (result[keys.length].results[0] as { revision: number }).revision,
  });
  if (root) return d;
  check(d.colleges[0]?.active, "Your college is inactive.");
  const profile = d.people.find((p) => p.id === d.me);
  check(profile?.active);
  d.name = profile.name;
  const { admin, student, manages, teaches } = access(d);
  if (!admin) {
    const membership = (id: string) =>
      d.roster.some((x) => x.room === id && x.person === d.me);
    d.subjects = d.subjects.filter((x) => membership(x.room) || teaches(x.id));
    d.classes = d.classes.filter(
      (r) => membership(r.id) || d.subjects.some((x) => x.room === r.id),
    );
    d.roster = d.roster.filter(
      (x) =>
        d.classes.some((r) => r.id === x.room) &&
        (!student || x.person === d.me),
    );
    const visible = (subject: string) =>
      d.subjects.some((x) => x.id === subject);
    d.staff = d.staff.filter((x) => visible(x.subject));
    d.people = d.people.filter(
      (p) =>
        p.id === d.me ||
        d.staff.some((x) => x.person === p.id) ||
        d.roster.some((x) => x.person === p.id),
    );
    d.work = d.work.filter((x) => visible(x.subject));
    d.answers = d.answers.filter(
      (a) =>
        (!student || a.student === d.me) && d.work.some((x) => x.id === a.work),
    );
    d.attendance = d.attendance.filter(
      (a) => (!student || a.student === d.me) && visible(a.subject),
    );
    d.signoffs = d.signoffs.filter(
      (a) => (!student || a.student === d.me) && visible(a.subject),
    );
    d.forms = d.forms.filter(
      (f) => membership(f.room) && (!student || f.student === d.me),
    );
    d.events = [];
  }
  if (!manages("Reports")) d.events = [];
  if (admin && !manages("Reports")) {
    d.answers = [];
    d.work = [];
    d.signoffs = manages("Forms") ? d.signoffs : [];
  }
  if (admin && !manages("Forms") && !manages("Reports"))
    d.forms = d.forms.map((f) => ({ ...f, approver: "", stamp: "" }));
  if (admin && !["Attendance", "Reports", "Forms"].some(manages)) {
    d.attendance = [];
    d.signoffs = [];
    d.forms = [];
    d.answers = [];
  }
  d.people = d.people.map((p) => ({
    ...p,
    uid: "",
    ...(!manages("People") && p.id !== d.me
      ? { phone: "", email: "", permissions: "" }
      : {}),
  }));
  return d;
}
export async function mutate(
  db: D1Database,
  bucket: R2Bucket,
  d: Portal,
  body: FormData,
) {
  const get = (k: string) => String(body.get(k) ?? "").trim();
  const field = (k: string, max = 120) => {
    const v = get(k);
    check(
      v && v.length <= max,
      "Check " + k + " (up to " + max + " characters).",
    );
    return v;
  };
  check(
    get("revision") === String(d.revision),
    "Records changed. Refresh and try again.",
  );
  const action = field("action");
  const college = d.colleges.find((x) => x.id === get("college"));
  const r = d.classes.find(
    (x) => x.id === get("room") && x.college === college?.id,
  );
  const subject = d.subjects.find(
    (x) => x.id === get("subject") && x.room === r?.id,
  );
  const work = d.work.find(
    (x) => x.id === get("work") && x.subject === subject?.id,
  );
  const person = d.people.find(
    (x) => x.id === get("person") && x.college === college?.id,
  );
  const student =
    person?.role === "Student" &&
    r &&
    enrolled(d, r.id).some((p) => p.id === person.id)
      ? person
      : null;
  const { manages, teaches, coordinator } = access(d, r);
  const queue: D1PreparedStatement[] = [];
  const add = (sql: string, ...values: (string | number)[]) =>
    queue.push(db.prepare(sql).bind(...values));
  const insert = (table: string, obj: Record<string, number | string>) =>
    add(
      "INSERT INTO " +
        table +
        " (" +
        Object.keys(obj).join(",") +
        ") VALUES (" +
        Object.keys(obj)
          .map(() => "?")
          .join(",") +
        ")",
      ...Object.values(obj),
    );
  const stamp = now();
  let details = [r?.course, r?.section, subject?.name, person?.code, work?.name]
    .filter(Boolean)
    .join(" · ");
  let collegeId = college?.id || "";
  const attachment = async (required: boolean) => {
    const f = body.get("file");
    if (!(f instanceof File) || !f.size) {
      check(!required, "Select a file.");
      return "";
    }
    check(
      f.size <= 10485760 && /\.(pdf|docx?)$/i.test(f.name),
      "Select a PDF, DOC or DOCX up to 10 MB.",
    );
    const key =
      "campus/" +
      uid() +
      "/" +
      f.name.replace(/[^a-zA-Z0-9._ -]/g, "_").slice(-100);
    await bucket.put(key, await f.arrayBuffer());
    return key;
  };
  const frozen = d.forms.some((x) => x.room === r?.id);
  if (action === "Add college") {
    check(d.root);
    collegeId = uid();
    details = field("name");
    insert("colleges", {
      id: collegeId,
      name: details,
      groupName: field("groupName"),
      contact: get("contact").slice(0, 250),
      active: 1,
    });
  } else {
    check(college, "Select a college.");
    if (action === "Toggle college") {
      check(d.root);
      add(
        "UPDATE colleges SET active=? WHERE id=?",
        1 - college.active,
        college.id,
      );
      details = college.name;
    } else if (action === "Edit college") {
      check(d.root);
      add(
        "UPDATE colleges SET name=?, groupName=?, contact=? WHERE id=?",
        field("name"),
        field("groupName"),
        get("contact").slice(0, 250),
        college.id,
      );
      details = field("name");
    } else if (action === "Create class") {
      check(manages("Academics"));
      const cycle = field("cycle"),
        start = field("start"),
        end = field("end");
      check(
        ["Semester", "Year"].includes(cycle) &&
          [start, end].every((v) => /^20\d\d-(0[1-9]|1[0-2])$/.test(v)) &&
          start <= end,
        "Use a valid academic period.",
      );
      check(/^[1-9]\d?$/.test(field("term")), "Term must be between 1 and 99.");
      const room = {
        id: uid(),
        college: college.id,
        department: field("department"),
        program: field("program"),
        course: field("course"),
        section: field("section"),
        term: field("term"),
        session: field("session"),
        cycle,
        start,
        end,
        closed: 0,
      };
      check(months(room).length <= 12, "A class can cover up to 12 months.");
      insert("classes", room);
      details = room.course + " " + room.term;
    } else if (action === "Add account" || action === "Import students") {
      check(manages("People"));
      const bulk = action === "Import students";
      const role = bulk ? "Student" : field("role");
      check(roles.includes(role) && (role !== "Admin" || d.root));
      const rows = bulk
        ? field("csv", 12000)
            .split(/\r?\n/)
            .map((l) => l.split(",").map((s) => s.trim()))
        : [[field("name"), field("email"), field("code"), get("phone")]];
      check(rows.length <= 40, "Import up to 40 rows at a time.");
      for (const [name, email, code, phone = ""] of rows) {
        check(
          name &&
            code &&
            name.length <= 120 &&
            code.length <= 60 &&
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || ""),
          "Each row needs name, email and ID.",
        );
        const id = uid();
        insert("people", {
          id,
          college: college.id,
          name,
          email: email.toLowerCase(),
          code: code.toUpperCase(),
          phone,
          uid: "",
          active: 1,
          role,
          permissions:
            role === "Admin"
              ? permits.filter((p) => body.has(p)).join(",")
              : "",
        });
        if (
          r &&
          manages("Academics") &&
          !r.closed &&
          ["Student", "Coordinator"].includes(role)
        )
          insert("roster", { id: uid(), room: r.id, person: id });
      }
      details = role + " · " + rows.length + " account(s)";
    } else if (action === "Toggle account" || action === "Edit account") {
      check(person && manages("People") && (person.role !== "Admin" || d.root));
      if (action === "Toggle account")
        add(
          "UPDATE people SET active=? WHERE id=?",
          1 - person.active,
          person.id,
        );
      else
        add(
          "UPDATE people SET name=?,phone=?,permissions=? WHERE id=?",
          field("name"),
          get("phone"),
          person.role === "Admin"
            ? permits.filter((p) => body.has(p)).join(",")
            : "",
          person.id,
        );
    } else {
      check(r, "Select a class.");
      if (action === "Update class") {
        check(manages("Academics") && !frozen);
        add(
          "UPDATE classes SET department=?, program=?, course=?, section=?, session=? WHERE id=?",
          field("department"),
          field("program"),
          field("course"),
          field("section"),
          field("session"),
          r.id,
        );
      } else if (action === "Assign class") {
        check(
          manages("Academics") &&
            person &&
            ["Student", "Coordinator"].includes(person.role) &&
            !r.closed,
        );
        insert("roster", { id: uid(), room: r.id, person: person.id });
      } else if (action === "Add subject") {
        check(manages("Academics") && !r.closed);
        insert("subjects", { id: uid(), room: r.id, name: field("name") });
        details += " · " + field("name");
      } else if (action === "Assign faculty") {
        check(
          manages("Academics") &&
            subject &&
            person &&
            person.active &&
            ["Faculty", "Coordinator"].includes(person.role),
        );
        insert("staff", { id: uid(), subject: subject.id, person: person.id });
      } else if (
        action === "Close attendance" ||
        action === "Reopen attendance"
      ) {
        check(manages("Attendance") && !frozen);
        if (action === "Close attendance")
          check(
            enrolled(d, r.id).length &&
              enrolled(d, r.id).every((p) => progress(d, r, p.id).complete),
            "Enter every month for every student and subject before closing.",
          );
        add(
          "UPDATE classes SET closed=? WHERE id=?",
          action === "Close attendance" ? 1 : 0,
          r.id,
        );
      } else if (action === "Approve" || action === "Approve ready") {
        check(coordinator || manages("Forms"));
        const targets =
          action === "Approve" ? (student ? [student] : []) : enrolled(d, r.id);
        const eligible = targets.filter((p) => {
          const a = progress(d, r, p.id);
          return p.active && a.ready && !a.form;
        });
        check(
          eligible.length && eligible.length <= 90,
          "Choose 1–90 ready students. Check attendance, closure and faculty approvals.",
        );
        for (const p of eligible)
          insert("forms", {
            id: uid(),
            room: r.id,
            student: p.id,
            approver: d.name,
            stamp,
            forwarded: 0,
          });
        details += " · " + eligible.map((p) => p.code).join(", ");
      } else if (action === "Mark forwarded") {
        check(
          (coordinator || manages("Forms")) &&
            student &&
            progress(d, r, student.id).form,
        );
        add(
          "UPDATE forms SET forwarded=1 WHERE room=? AND student=?",
          r.id,
          student.id,
        );
      } else {
        check(subject);
        const teacher = teaches(subject.id);
        const signed = d.signoffs.filter((x) => x.subject === subject.id);
        if (action === "Save attendance") {
          check((teacher || manages("Attendance")) && !r.closed);
          const month = field("month");
          check(months(r).includes(month));
          const total = Number(field("total"));
          check(
            Number.isInteger(total) && total >= 0 && total <= 500,
            "Invalid total.",
          );
          const students = enrolled(d, r.id).filter((p) => get(p.id) !== "");
          check(
            !d.attendance.some(
              (x) =>
                x.subject === subject.id &&
                x.month === month &&
                x.total !== total &&
                !get(x.student),
            ),
            "To change classes held, include all previously entered students.",
          );
          check(
            students.length && students.length <= 90,
            "Enter counts for 1–90 students.",
          );
          for (const p of students) {
            const attended = Number(get(p.id));
            check(
              Number.isInteger(attended) && attended >= 0 && attended <= total,
              "Invalid attendance for " + p.name,
            );
            const prev = d.attendance.find(
              (a) =>
                a.subject === subject.id &&
                a.student === p.id &&
                a.month === month,
            );
            details +=
              " · " +
              month +
              " " +
              p.code +
              " " +
              (prev ? prev.attended + "/" + prev.total : "new") +
              " → " +
              attended +
              "/" +
              total;
            add(
              "INSERT INTO attendance (id,subject,student,month,attended,total) VALUES (?,?,?,?,?,?) ON CONFLICT(subject,student,month) DO UPDATE SET attended=excluded.attended,total=excluded.total",
              uid(),
              subject.id,
              p.id,
              month,
              attended,
              total,
            );
          }
        } else if (action === "Publish task") {
          check(
            teacher && !signed.length && !frozen,
            "Tasks are locked after the first subject clearance.",
          );
          const deadline = field("deadline"),
            kind = field("kind");
          check(
            deadline >= dateIndia() &&
              /^\d{4}-\d\d-\d\d$/.test(deadline) &&
              ["Assignment", "Practical", "Document", "Physical"].includes(
                kind,
              ),
            "Check the deadline and task type.",
          );
          insert("work", {
            id: uid(),
            subject: subject.id,
            name: field("name"),
            kind,
            description: field("description", 2000),
            deadline,
            file: await attachment(false),
          });
          details += " · " + field("name");
        } else {
          check(
            student && !signed.some((x) => x.student === student.id),
            "Student is missing or already cleared.",
          );
          if (action === "Clear subject") {
            check(teacher);
            check(
              d.work
                .filter((x) => x.subject === subject.id)
                .every((t) =>
                  d.answers.some(
                    (a) =>
                      a.work === t.id &&
                      a.student === student.id &&
                      a.status === "Accepted",
                  ),
                ),
              "Review and accept all tasks first.",
            );
            insert("signoffs", {
              id: uid(),
              subject: subject.id,
              student: student.id,
              teacher: d.name,
              stamp,
            });
          } else {
            check(work);
            const previous = d.answers.find(
              (a) => a.work === work.id && a.student === student.id,
            );
            const submit = action === "Submit";
            if (submit) {
              check(
                student.id === d.me &&
                  work.kind !== "Physical" &&
                  (!previous || previous.status === "Returned"),
              );
              check(
                work.deadline >= dateIndia() || previous?.status === "Returned",
                "Deadline passed.",
              );
            } else {
              check(
                teacher &&
                  ["Accept", "Return"].includes(action) &&
                  (previous?.status === "Submitted" ||
                    (work.kind === "Physical" && action === "Accept")),
              );
              if (action === "Return") field("note", 500);
            }
            const file = submit ? await attachment(true) : previous?.file || "";
            const status = submit
              ? "Submitted"
              : action === "Accept"
                ? "Accepted"
                : "Returned";
            add(
              "INSERT INTO answers (id,work,student,file,note,status,stamp) VALUES (?,?,?,?,?,?,?) ON CONFLICT(work,student) DO UPDATE SET file=excluded.file,note=excluded.note,status=excluded.status,stamp=excluded.stamp",
              uid(),
              work.id,
              student.id,
              file,
              get("note").slice(0, 500),
              status,
              stamp,
            );
          }
        }
      }
    }
  }
  insert("events", {
    id: d.revision + 1,
    college: collegeId,
    room: r?.id || "",
    actor: d.name + " · " + d.email,
    action,
    details,
    stamp,
  });
  await db.batch(queue);
}
