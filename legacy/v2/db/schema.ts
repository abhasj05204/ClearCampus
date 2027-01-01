import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";
export const records = sqliteTable("clearance_records", {
  revision: integer("revision").primaryKey(),
  snapshot: text("snapshot").notNull(),
  action: text("action").notNull(),
  recorded: text("recorded").notNull(),
});
import { unique } from "drizzle-orm/sqlite-core";
export const owner = sqliteTable("owner", {
  uid: text("uid").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
});
export const colleges = sqliteTable(
  "colleges",
  {
    id: text("id").primaryKey(),
    groupName: text("groupName").notNull(),
    name: text("name").notNull(),
    contact: text("contact").notNull(),
    active: integer("active").notNull(),
  },
  (t) => [unique().on(t.groupName, t.name)],
);
export const classes = sqliteTable(
  "classes",
  {
    id: text("id").primaryKey(),
    college: text("college").notNull(),
    department: text("department").notNull(),
    program: text("program").notNull(),
    course: text("course").notNull(),
    cycle: text("cycle").notNull(),
    term: text("term").notNull(),
    section: text("section").notNull(),
    session: text("session").notNull(),
    start: text("start").notNull(),
    end: text("end").notNull(),
    closed: integer("closed").notNull(),
  },
  (t) => [
    unique().on(
      t.college,
      t.department,
      t.program,
      t.course,
      t.cycle,
      t.term,
      t.section,
      t.session,
    ),
  ],
);
export const people = sqliteTable(
  "people",
  {
    id: text("id").primaryKey(),
    college: text("college").notNull(),
    uid: text("uid").notNull(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    code: text("code").notNull(),
    role: text("role").notNull(),
    active: integer("active").notNull(),
    permissions: text("permissions").notNull(),
    phone: text("phone").notNull(),
  },
  (t) => [unique().on(t.college, t.code), unique().on(t.email)],
);
export const roster = sqliteTable(
  "roster",
  {
    id: text("id").primaryKey(),
    room: text("room").notNull(),
    person: text("person").notNull(),
  },
  (t) => [unique().on(t.room, t.person)],
);
export const subjects = sqliteTable(
  "subjects",
  {
    id: text("id").primaryKey(),
    room: text("room").notNull(),
    name: text("name").notNull(),
  },
  (t) => [unique().on(t.room, t.name)],
);
export const staff = sqliteTable(
  "staff",
  {
    id: text("id").primaryKey(),
    subject: text("subject").notNull(),
    person: text("person").notNull(),
  },
  (t) => [unique().on(t.subject, t.person)],
);
export const work = sqliteTable("work", {
  id: text("id").primaryKey(),
  subject: text("subject").notNull(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  deadline: text("deadline").notNull(),
  file: text("file").notNull(),
  kind: text("kind").notNull(),
});
export const answers = sqliteTable(
  "answers",
  {
    id: text("id").primaryKey(),
    work: text("work").notNull(),
    student: text("student").notNull(),
    file: text("file").notNull(),
    note: text("note").notNull(),
    status: text("status").notNull(),
    stamp: text("stamp").notNull(),
  },
  (t) => [unique().on(t.work, t.student)],
);
export const attendance = sqliteTable(
  "attendance",
  {
    id: text("id").primaryKey(),
    subject: text("subject").notNull(),
    student: text("student").notNull(),
    month: text("month").notNull(),
    attended: integer("attended").notNull(),
    total: integer("total").notNull(),
  },
  (t) => [unique().on(t.subject, t.student, t.month)],
);
export const signoffs = sqliteTable(
  "signoffs",
  {
    id: text("id").primaryKey(),
    subject: text("subject").notNull(),
    student: text("student").notNull(),
    teacher: text("teacher").notNull(),
    stamp: text("stamp").notNull(),
  },
  (t) => [unique().on(t.subject, t.student)],
);
export const forms = sqliteTable(
  "forms",
  {
    id: text("id").primaryKey(),
    room: text("room").notNull(),
    student: text("student").notNull(),
    approver: text("approver").notNull(),
    stamp: text("stamp").notNull(),
    forwarded: integer("forwarded").notNull(),
  },
  (t) => [unique().on(t.room, t.student)],
);
export const events = sqliteTable("events", {
  id: integer("id").primaryKey(),
  college: text("college").notNull(),
  room: text("room").notNull(),
  actor: text("actor").notNull(),
  action: text("action").notNull(),
  details: text("details").notNull(),
  stamp: text("stamp").notNull(),
});
