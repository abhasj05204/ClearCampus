import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { read, mutate } from "../app/api/campus/service.ts";
import { progress } from "../app/academic.ts";
const sql = new DatabaseSync(":memory:");
for (const file of readdirSync("drizzle")
  .filter((f) => f.endsWith(".sql"))
  .sort())
  sql.exec(readFileSync("drizzle/" + file, "utf8"));
const db = {
  prepare(query) {
    const stmt = sql.prepare(query);
    let args = [];
    return {
      bind(...a) {
        args = a;
        return this;
      },
      run() {
        return stmt.run(...args);
      },
      first(field) {
        const row = stmt.get(...args);
        return field ? row?.[field] : row;
      },
      all() {
        return { results: stmt.all(...args) };
      },
    };
  },
  batch(stmts) {
    sql.exec("BEGIN");
    try {
      const data = stmts.map((q) => q.all());
      sql.exec("COMMIT");
      return data;
    } catch (e) {
      sql.exec("ROLLBACK");
      throw e;
    }
  },
};
const files = new Map();
const bucket = {
  put(k, v) {
    files.set(k, v);
  },
};
const actor = (name) => ({
  userId: name,
  email: name + "@example.edu",
  displayName: name,
});
const get = (name) => read(db, actor(name));
let ctx = {};
async function act(who, action, fields = {}) {
  const d = await get(who),
    form = new FormData();
  for (const [k, v] of Object.entries({
    ...ctx,
    revision: d.revision,
    action,
    ...fields,
  }))
    form.set(k, v);
  await mutate(db, bucket, d, form);
}
const deny = async (...args) => assert.rejects(act(...args));
await act("root", "Add college", { name: "Acro", groupName: "Group" });
ctx.college = (await get("root")).colleges[0].id;
await act("root", "Add college", { name: "Other", groupName: "Group" });
const classInfo = {
  department: "AI",
  program: "UG",
  course: "BTech",
  session: "2026",
  section: "A",
  cycle: "Semester",
  term: "7",
  start: "2026-11",
  end: "2026-12",
};
await act("root", "Create class", classInfo);
await act("root", "Create class", {
  ...classInfo,
  cycle: "Year",
  start: "2026-01",
  course: "BBA",
});
ctx.room = (await get("root")).classes.find((r) => r.course === "BTech").id;
for (const [name, role] of [
  ["faculty", "Faculty"],
  ["other", "Faculty"],
  ["coordinator", "Coordinator"],
  ["admin", "Admin"],
])
  await act("root", "Add account", {
    name,
    role,
    email: actor(name).email,
    code: name,
    Attendance: "on",
  });
await act("root", "Import students", {
  csv: "Ana,ana@example.edu,100\nBee,bee@example.edu,101",
});
await deny("root", "Import students", {
  csv: "Cat,cat@example.edu,102\nAna,test@example.edu,100",
});
await assert.rejects(get("cat"));
await act("root", "Add subject", { name: "ML" });
const snapshot = await get("root");
ctx.subject = snapshot.subjects[0].id;
const find = (email) =>
  snapshot.people.find((p) => p.email === actor(email).email).id;
const ana = find("ana"),
  bee = find("bee");
await act("root", "Assign faculty", { person: find("faculty") });
assert.equal((await get("ana")).colleges.length, 1);
assert.equal(
  (await get("ana")).people.some((x) => x.id === bee),
  false,
);
assert.equal((await get("other")).subjects.length, 0);
await deny("admin", "Add subject", { name: "Extra" });
await deny("ana", "Save attendance", { [ana]: 5, total: 5, month: "2026-11" });
await deny("other", "Clear subject", { person: ana });
await deny("root", "Close attendance");
await act("faculty", "Save attendance", {
  [ana]: 2,
  [bee]: 2,
  total: 4,
  month: "2026-11",
});
await act("admin", "Save attendance", {
  [ana]: 4,
  [bee]: 3,
  total: 4,
  month: "2026-12",
});
await act("root", "Close attendance");
await deny("faculty", "Save attendance", {
  [bee]: 4,
  total: 4,
  month: "2026-12",
});
await act("faculty", "Publish task", {
  name: "Lab",
  description: "Report",
  kind: "Assignment",
  deadline: "2099-01-01",
});
ctx.work = (await get("faculty")).work[0].id;
await deny("faculty", "Clear subject", { person: ana });
const file = new File(["%PDF-test"], "lab.pdf");
await deny("ana", "Submit", { person: bee, file });
await act("ana", "Submit", { person: ana, file });
assert.equal((await get("bee")).answers.length, 0);
await deny("ana", "Accept", { person: ana });
await act("faculty", "Return", { person: ana, note: "Add results" });
await act("ana", "Submit", { person: ana, file });
await act("bee", "Submit", { person: bee, file });
await deny("coordinator", "Approve", { person: ana });
for (const person of [ana, bee]) {
  await act("faculty", "Accept", { person });
  await act("faculty", "Clear subject", { person });
}
await deny("ana", "Approve", { person: ana });
await deny("coordinator", "Approve", { person: bee });
await act("coordinator", "Approve ready");
const final = await get("ana");
assert.equal(final.forms.length, 1);
assert.equal(progress(final, final.classes[0], ana).pct, 75);
assert.equal((await get("bee")).forms.length, 0);
await act("coordinator", "Mark forwarded", { person: ana });
assert.equal((await get("ana")).forms[0].forwarded, 1);
await deny("root", "Reopen attendance");
await act("root", "Toggle account", { person: ana });
await assert.rejects(get("ana"));
console.log("Passed campus workflow, isolation, attendance and form checks");
