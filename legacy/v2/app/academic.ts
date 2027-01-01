import type * as schema from "../db/schema";
export type Tables = {
  colleges: (typeof schema.colleges.$inferSelect)[];
  classes: (typeof schema.classes.$inferSelect)[];
  people: (typeof schema.people.$inferSelect)[];
  roster: (typeof schema.roster.$inferSelect)[];
  subjects: (typeof schema.subjects.$inferSelect)[];
  staff: (typeof schema.staff.$inferSelect)[];
  work: (typeof schema.work.$inferSelect)[];
  answers: (typeof schema.answers.$inferSelect)[];
  attendance: (typeof schema.attendance.$inferSelect)[];
  signoffs: (typeof schema.signoffs.$inferSelect)[];
  forms: (typeof schema.forms.$inferSelect)[];
  events: (typeof schema.events.$inferSelect)[];
};
export type Portal = Tables & {
  name: string;
  email: string;
  root: boolean;
  me: string;
  revision: number;
};
export type Person = Tables["people"][number];
export type Room = Tables["classes"][number];
export const blank: Tables = {
  colleges: [],
  classes: [],
  people: [],
  roster: [],
  subjects: [],
  staff: [],
  work: [],
  answers: [],
  attendance: [],
  signoffs: [],
  forms: [],
  events: [],
};
export const roles = ["Student", "Faculty", "Coordinator", "Admin"];
export const permits = [
  "People",
  "Academics",
  "Attendance",
  "Reports",
  "Forms",
];
export const label = (r: Room) =>
  [r.course, r.cycle + " " + r.term, r.section, r.session].join(" · ");
export function months(r: Room) {
  const out: string[] = [];
  for (let m = r.start; m <= r.end && out.length < 14;) {
    out.push(m);
    const [y, n] = m.split("-").map(Number);
    m = new Date(Date.UTC(y, n, 1)).toISOString().slice(0, 7);
  }
  return out;
}
export function access(d: Portal, room?: Room) {
  const me = d.people.find((x) => x.id === d.me);
  const admin = d.root || me?.role === "Admin";
  const manages = (p: string) =>
    d.root || !!(admin && me?.permissions.split(",").includes(p));
  const member =
    !!room && d.roster.some((x) => x.person === d.me && x.room === room.id);
  return {
    admin,
    manages,
    student: me?.role === "Student",
    coordinator: member && me?.role === "Coordinator",
    teaches: (id: string) =>
      d.staff.some((x) => x.subject === id && x.person === d.me),
  };
}
export function enrolled(d: Tables, room: string) {
  const ids = new Set(
    d.roster.filter((x) => x.room === room).map((x) => x.person),
  );
  return d.people.filter((x) => ids.has(x.id) && x.role === "Student");
}
export function progress(d: Tables, r: Room, student: string) {
  const subjects = d.subjects.filter((x) => x.room === r.id);
  const entries = d.attendance.filter(
    (a) => a.student === student && subjects.some((x) => x.id === a.subject),
  );
  const total = entries.reduce((n, a) => n + a.total, 0),
    attended = entries.reduce((n, a) => n + a.attended, 0);
  const pct = total ? Math.floor((10000 * attended) / total) / 100 : 0;
  const complete =
    !!total && entries.length === subjects.length * months(r).length;
  const signed = subjects.filter((x) =>
    d.signoffs.some((s) => s.subject === x.id && s.student === student),
  ).length;
  const form = d.forms.find((f) => f.student === student && f.room === r.id);
  const eligible = complete && attended * 4 >= total * 3;
  const ready = eligible && !!r.closed && signed === subjects.length;
  const status = form
    ? form.forwarded
      ? "Forwarded"
      : "Approved"
    : !complete
      ? "Missing attendance"
      : !eligible
        ? "Below 75%"
        : signed < subjects.length
          ? "Awaiting faculty"
          : !r.closed
            ? "Attendance open"
            : "Ready";
  return {
    total,
    attended,
    pct,
    eligible,
    complete,
    signed,
    form,
    ready,
    status,
    subjects,
  };
}
