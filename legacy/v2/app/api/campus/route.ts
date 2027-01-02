import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";
import { read, mutate, Rejection } from "./service";
export const dynamic = "force-dynamic";
async function respond(req: Request) {
  const actor = await getChatGPTUser();
  if (!actor)
    return new Response("Please sign in to access ClearCampus.", {
      status: 401,
    });
  try {
    const d = await read(env.DB!, actor);
    if (req.method === "POST") {
      if (req.headers.get("X-Campus") !== "workspace")
        return new Response("Invalid request", { status: 403 });
      await mutate(env.DB!, env.BUCKET!, d, await req.formData());
      return Response.json({ ok: true });
    }
    const path = new URL(req.url).searchParams.get("file");
    if (path) {
      if (![...d.work, ...d.answers].some((a) => a.file === path))
        throw new Rejection("File is not accessible.");
      const file = await env.BUCKET!.get(path);
      if (!file) throw new Rejection("Could not find that file.");
      return new Response(file.body, {
        headers: {
          "Cache-Control": "private, no-store",
          "Content-Disposition":
            'attachment; filename="' + path.split("/").pop() + '"',
          "Content-Type": "application/octet-stream",
        },
      });
    }
    return Response.json(d, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    const msg =
      e instanceof Rejection
        ? e.message
        : String(e).includes("UNIQUE")
          ? "Duplicate record or simultaneous update. Refresh and check the details."
          : "Could not complete this request. Please refresh and retry.";
    return new Response(msg, { status: e instanceof Rejection ? 403 : 409 });
  }
}
export async function GET(req: Request) {
  return respond(req);
}
export async function POST(req: Request) {
  return respond(req);
}
