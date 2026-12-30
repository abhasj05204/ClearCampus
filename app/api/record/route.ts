import { getChatGPTUser } from "../../chatgpt-auth";
import { isOwner } from "../campus/service";
async function allowed() {
  const user = await getChatGPTUser();
  return user && (await isOwner(env.DB!, user));
}
import { env } from "cloudflare:workers";
import { initial, months, ready, type RecordData } from "../../model";
async function current(): Promise<RecordData> {
  const last = await env
    .DB!.prepare(
      "SELECT snapshot FROM clearance_records ORDER BY revision DESC LIMIT 1",
    )
    .first<string>("snapshot");
  return last ? JSON.parse(last) : structuredClone(initial);
}
const fail = (message: string) => new Response(message, { status: 409 });
export async function GET(req: Request) {
  if (!(await allowed())) return new Response("Private demo", { status: 403 });
  const state = await current();
  const q = new URL(req.url).searchParams;
  if (q.has("file")) {
    const row = state.rows[Number(q.get("file"))];
    if (!row?.key) return fail("No attachment");
    const object = await env.BUCKET!.get(row.key);
    if (!object) return fail("File unavailable");
    return new Response(object.body, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition":
          "attachment; filename*=UTF-8''" + encodeURIComponent(row.file),
      },
    });
  }
  const { results } = await env
    .DB!.prepare(
      "SELECT recorded, action FROM clearance_records ORDER BY revision DESC LIMIT 100",
    )
    .all();
  return Response.json(
    { state, history: results },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function POST(req: Request) {
  if (!(await allowed())) return new Response("Private demo", { status: 403 });
  if (req.headers.get("X-Campus") !== "demo") return fail("Invalid request");
  const s = await current(),
    data = await req.formData();
  const get = (k: string) => String(data.get(k) ?? "").trim();
  if (s.revision !== Number(get("revision")))
    return fail("Record changed. Refresh and try again.");
  const row = s.rows[Number(get("index"))],
    action = get("action");
  let log = action;
  if (action === "Forwarded" && s.approved && !s.forwarded) s.forwarded = true;
  else if (s.approved) return fail("This form is locked.");
  else if (action === "Approved" && ready(s)) s.approved = true;
  else if (row) {
    log = row.name + " · " + action;
    if (
      action === "Submitted" &&
      ["Pending", "Returned"].includes(row.status)
    ) {
      const f = data.get("file");
      if (
        !(f instanceof File) ||
        !f.size ||
        f.size > 10485760 ||
        !/[.](pdf|docx?)$/i.test(f.name)
      )
        return fail("Choose a PDF, DOC or DOCX up to 10 MB.");
      row.key = crypto.randomUUID();
      row.file = f.name;
      await env.BUCKET!.put(row.key, await f.arrayBuffer());
      row.status = "In review";
      row.note = "";
    } else if (action === "Attendance") {
      const m = Number(get("month")),
        a = Number(get("attended")),
        t = Number(get("total"));
      if (
        !row.attendance[m] ||
        ![a, t].every(Number.isInteger) ||
        a < 0 ||
        a > t ||
        t < 1 ||
        t > 500
      )
        return fail("Check class counts.");
      log +=
        " · " +
        months[m] +
        " · " +
        row.attendance[m].join("/") +
        " to " +
        a +
        "/" +
        t;
      row.attendance[m] = [a, t];
    } else if (
      row.status === "In review" &&
      (action === "Cleared" || action === "Returned")
    ) {
      row.note = get("note").slice(0, 500);
      if (action === "Returned" && !row.note)
        return fail("Include feedback for the student.");
      row.status = action;
    } else return fail("This action is unavailable.");
  } else return fail("Complete clearance first.");
  s.revision++;
  const result = await env
    .DB!.prepare("INSERT OR IGNORE INTO clearance_records VALUES (?,?,?,?)")
    .bind(s.revision, JSON.stringify(s), log, new Date().toISOString())
    .run();
  if (!result.meta.changes)
    return fail("Another edit was saved first. Refresh to continue.");
  return Response.json(s);
}
